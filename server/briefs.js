// Briefs as the dashboard and the phone app see them. An order is a brief whose status
// is `ordered` or `live`.

import { BUDGETS, EMAIL_RE, INDEX_KEY, LANGS, LIMITS, PHONE_RE, PROJECT_TYPES, TIMELINES, newBriefId } from './brief-form.js';
import { HttpError, invalid, ok, readJson } from './http.js';

export const STATUSES = Object.freeze(['new', 'replied', 'demo', 'ordered', 'live', 'closed']);
export const SOURCES = Object.freeze(['web', 'whatsapp', 'instagram', 'fiverr', 'email', 'other']);
export const ID_RE = /^brief_[a-z0-9_]{4,60}$/;
const NOTES_MAX = 200;
const MONEY_MAX = 1_000_000;
const CHUNK = 200;

const keyOf = (id) => `brief:${id}`;
const missing = () => new HttpError(404, 'not_found', 'That brief no longer exists.');
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/** Fills in fields that older records lack and drops the IP hash. */
export function present(record) {
  const { ipHash: _omit, ...r } = record;
  return {
    company: '', phone: '', timeline: null, lang: 'en', source: 'web', status: 'new',
    updatedAt: r.createdAt, readAt: null, notes: [], history: [], order: null, visit: null, ...r,
  };
}

const realDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

function mergeOrder(current, change) {
  if (change === null) return null;
  if (typeof change !== 'object' || Array.isArray(change)) throw invalid({ order: 'Order must be an object.' });
  const order = { price: null, paid: null, due: null, ...current };
  const errors = {};
  for (const key of ['price', 'paid']) {
    if (!(key in change)) continue;
    const v = change[key];
    if (v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MONEY_MAX)) {
      errors[key] = 'Enter an amount of 0 or more.';
    } else order[key] = v === null ? null : Math.round(v * 100) / 100;
  }
  if ('due' in change) {
    if (change.due !== null && !realDate(String(change.due))) errors.due = 'Enter a date as YYYY-MM-DD.';
    else order.due = change.due;
  }
  if (Object.keys(errors).length) throw invalid(errors);
  return order;
}

export function createBriefs({ store, now }) {
  const stampNow = () => new Date(now()).toISOString();

  async function all() {
    const ids = await store.cmd('ZREVRANGE', INDEX_KEY, 0, -1);
    const chunks = [];
    for (let i = 0; i < ids.length; i += CHUNK) chunks.push(['MGET', ...ids.slice(i, i + CHUNK).map(keyOf)]);
    return (await store.pipe(chunks)).flat().filter(Boolean).map((raw) => present(JSON.parse(raw)));
  }

  async function change(id, edit) {
    if (!ID_RE.test(id)) throw missing();
    for (let attempt = 0; attempt < 5; attempt++) {
      const raw = await store.cmd('GET', keyOf(id));
      if (!raw) throw missing();
      const record = JSON.parse(raw);
      const next = { ...record, ...edit(present(record)), updatedAt: stampNow() };
      if (await store.swap(keyOf(id), raw, JSON.stringify(next))) return ok({ brief: present(next) });
    }
    throw new HttpError(409, 'conflict', 'This brief is being changed somewhere else. Try again.');
  }

  return {
    all,

    async list(params) {
      const errors = {};
      const statuses = (params.get('status') || '').split(',').filter(Boolean);
      if (statuses.some((s) => !STATUSES.includes(s))) errors.status = `Use ${STATUSES.join(', ')}.`;
      const limit = params.has('limit') ? Number(params.get('limit')) : 50;
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) errors.limit = 'Use a number from 1 to 100.';
      const since = params.get('since');
      if (since && Number.isNaN(Date.parse(since))) errors.since = 'Use an ISO 8601 time.';
      const cursor = params.get('cursor');
      if (cursor && !ID_RE.test(cursor.split('~')[1] || '')) errors.cursor = 'Use nextCursor from the last page.';
      if (Object.keys(errors).length) throw invalid(errors);

      const everything = await all();
      const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
      let unread = 0;
      for (const b of everything) {
        counts[b.status] += 1;
        if (!b.readAt) unread += 1;
      }
      const q = (params.get('q') || '').trim().toLocaleLowerCase();
      let rows = everything.filter((b) =>
        (!statuses.length || statuses.includes(b.status)) &&
        (params.get('unread') !== '1' || !b.readAt) &&
        (!since || Date.parse(b.createdAt) > Date.parse(since)) &&
        (!q || [b.name, b.email, b.company, b.phone, b.message, ...b.notes.map((n) => n.text)].join('\n').toLocaleLowerCase().includes(q)));
      if (cursor) {
        // Position by time and id, so a brief arriving between pages does not shift them.
        const [at, id] = cursor.split('~');
        rows = rows.filter((b) => b.createdAt < at || (b.createdAt === at && b.id < id));
      }
      const page = rows.slice(0, limit);
      const last = page.at(-1);
      return ok({ briefs: page, nextCursor: rows.length > limit ? `${last.createdAt}~${last.id}` : null, counts, unread });
    },

    async get(id) {
      const raw = ID_RE.test(id) ? await store.cmd('GET', keyOf(id)) : null;
      if (!raw) throw missing();
      return ok({ brief: present(JSON.parse(raw)) });
    },

    async patch(id, request) {
      const body = await readJson(request);
      if ('status' in body && !STATUSES.includes(body.status)) throw invalid({ status: `Use ${STATUSES.join(', ')}.` });
      if ('read' in body && typeof body.read !== 'boolean') throw invalid({ read: 'Use true or false.' });
      if (!['status', 'read', 'order'].some((k) => k in body)) throw invalid({ status: 'Send status, read or order.' });
      return change(id, (b) => {
        const out = {};
        if ('read' in body) out.readAt = body.read ? b.readAt || stampNow() : null;
        if ('order' in body) out.order = mergeOrder(b.order, body.order);
        if ('status' in body && body.status !== b.status) {
          out.status = body.status;
          out.history = [...b.history, { at: stampNow(), from: b.status, to: body.status }];
          if (!b.readAt && !('read' in body)) out.readAt = stampNow();
        }
        return out;
      });
    },

    async addNote(id, request) {
      const note = text((await readJson(request)).text);
      if (!note || note.length > 2000) throw invalid({ text: 'Write 1 to 2000 characters.' });
      return change(id, (b) => {
        if (b.notes.length >= NOTES_MAX) throw invalid({ text: `A brief can hold ${NOTES_MAX} notes. Delete one first.` });
        const at = stampNow();
        return { notes: [...b.notes, { id: `n_${now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, at, text: note }] };
      });
    },

    removeNote: (id, noteId) => change(id, (b) => {
      if (!b.notes.some((n) => n.id === noteId)) throw new HttpError(404, 'not_found', 'That note no longer exists.');
      return { notes: b.notes.filter((n) => n.id !== noteId) };
    }),

    async add(request) {
      const body = await readJson(request);
      const v = {
        name: text(body.name), email: text(body.email), company: text(body.company), phone: text(body.phone), message: text(body.message),
        source: text(body.source), projectType: text(body.projectType) || 'other', budget: text(body.budget) || 'not-sure', timeline: text(body.timeline) || null,
      };
      const errors = {};
      if (!v.name || v.name.length > LIMITS.nameMax) errors.name = 'Enter a name of up to 100 characters.';
      if (v.email && (v.email.length > LIMITS.emailMax || !EMAIL_RE.test(v.email))) errors.email = 'Enter an email address, such as name@example.com.';
      if (v.company.length > LIMITS.companyMax) errors.company = 'Use 120 characters or fewer.';
      if (v.phone && !PHONE_RE.test(v.phone)) errors.phone = 'Use digits, spaces and + ( ) - . only.';
      if (!v.message || v.message.length > LIMITS.messageMax) errors.message = 'Write 1 to 2000 characters.';
      if (v.source === 'web' || !SOURCES.includes(v.source)) errors.source = 'Choose where it came from.';
      if (!PROJECT_TYPES.includes(v.projectType)) errors.projectType = 'Choose a project type.';
      if (!BUDGETS.includes(v.budget)) errors.budget = 'Choose a budget.';
      if (v.timeline && !TIMELINES.includes(v.timeline)) errors.timeline = 'Choose a timeline.';
      if (Object.keys(errors).length) throw invalid(errors);
      const at = stampNow();
      const id = newBriefId(now());
      const record = { id, createdAt: at, updatedAt: at, readAt: at, status: 'new', ...v, lang: LANGS.includes(body.lang) ? body.lang : 'en' };
      await store.multi([['SET', keyOf(id), JSON.stringify(record)], ['ZADD', INDEX_KEY, now(), id]]);
      return ok({ brief: present(record) }, 201);
    },

    async remove(id) {
      if (!ID_RE.test(id)) throw missing();
      const [deleted] = await store.multi([['DEL', keyOf(id)], ['ZREM', INDEX_KEY, id]]);
      if (!deleted) throw missing();
      return ok();
    },
  };
}
