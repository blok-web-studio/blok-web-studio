// Briefs as the dashboard and the phone app see them. An order is a brief whose status
// is `ordered` or `live`.

import { BUDGETS, EMAIL_RE, INDEX_KEY, LANGS, LIMITS, PHONE_RE, PROJECT_TYPES, TIMELINES, newBriefId, withdrawnKey } from './brief-form.js';
import { REV, bump } from './changes.js';
import { HttpError, invalid, ok, readJson } from './http.js';
import { SOCIAL_MAX, best } from './offers.js';

export const STATUSES = Object.freeze(['new', 'replied', 'demo', 'ordered', 'live', 'closed']);
export const SOURCES = Object.freeze(['web', 'whatsapp', 'instagram', 'fiverr', 'email', 'other']);
export const ID_RE = /^brief_[a-z0-9_]{4,60}$/;
const NOTES_MAX = 200;
const MONEY_MAX = 1_000_000;
const CHUNK = 200;

export const REWARDS = Object.freeze(['care', 'discount']);
const CLIENT = ['ordered', 'live'];
/** How long a brief stays after the last work on it when nobody became a client. The privacy page promises this. */
export const KEEP_DAYS = 365;
const DAY = 24 * 3600e3;

const keyOf = (id) => `brief:${id}`;
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/** Fills in fields that older records lack and drops the two hashes. */
export function present(record) {
  const { ipHash: _ip, unsendHash: _token, ...r } = record;
  return {
    company: '', phone: '', timeline: null, lang: 'en', source: 'web', status: 'new',
    updatedAt: r.createdAt, readAt: null, notes: [], history: [], order: null, visit: null,
    social: '', code: '', eligible: [], offer: null, referral: null, ...r,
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

const paidInFull = (b) => Boolean(b.order?.price) && (b.order.paid || 0) >= b.order.price;

/** The new client's reward is their one discount, so choosing it replaces any other. */
function referralOffer(referral) {
  if (referral?.reward === 'discount') return { key: 'referral', name: 'Referral', percent: referral.percent };
  if (referral?.reward === 'care') return { key: 'referral', name: 'Referral, 1 free year of Care Basic', percent: 0 };
  return null;
}

export function createBriefs({ store, now, offers }) {
  const stampNow = () => new Date(now()).toISOString();

  /** The error for a brief that is not there. Says so when its sender took it back. */
  async function missing(id) {
    const withdrawn = ID_RE.test(id) && Boolean(await store.cmd('GET', withdrawnKey(id)));
    return new HttpError(404, 'not_found', withdrawn ? 'The sender took this brief back. If they send it again, it arrives as a new one.' : 'That brief no longer exists.', { withdrawn });
  }

  async function all() {
    const ids = await store.cmd('ZREVRANGE', INDEX_KEY, 0, -1);
    const chunks = [];
    for (let i = 0; i < ids.length; i += CHUNK) chunks.push(['MGET', ...ids.slice(i, i + CHUNK).map(keyOf)]);
    return (await store.pipe(chunks)).flat().filter(Boolean).map((raw) => present(JSON.parse(raw)));
  }

  const read = async (id) => {
    const raw = ID_RE.test(id) ? await store.cmd('GET', keyOf(id)) : null;
    return raw ? present(JSON.parse(raw)) : null;
  };

  /** Checks a change to who referred this client. Returns a function that applies it to the brief. */
  async function referralEdit(id, sent) {
    if (sent === null) return () => null;
    if (typeof sent !== 'object' || Array.isArray(sent)) throw invalid({ referral: 'Send an object or null.' });
    const brief = await read(id);
    if (!brief) throw await missing(id);
    const by = sent.by ?? brief.referral?.by;
    if (!by) throw invalid({ by: 'Choose who referred them.' });
    const referrer = by === id ? null : await read(String(by));
    if ('by' in sent && (!referrer || !CLIENT.includes(referrer.status))) throw invalid({ by: 'Choose a client whose brief is Ordered or Live.' });
    const errors = {};
    for (const key of ['reward', 'referrerReward']) {
      if (sent[key] != null && !REWARDS.includes(sent[key])) errors[key] = `Use ${REWARDS.join(' or ')}.`;
    }
    if (sent.reward === 'discount' && paidInFull(brief)) errors.reward = 'This site is paid already. Choose Care Basic.';
    if (sent.referrerReward === 'discount' && referrer && paidInFull(referrer)) errors.referrerReward = 'Their site is paid already. Choose Care Basic.';
    if (Object.keys(errors).length) throw invalid(errors);
    const { percent } = (await offers.load()).referral;
    return (b) => {
      const same = b.referral?.by === by ? b.referral : null;
      return {
        by, name: referrer ? referrer.company || referrer.name : same?.name || '',
        percent: same?.percent ?? percent, reward: same?.reward ?? null, referrerReward: same?.referrerReward ?? null,
        ...('reward' in sent && { reward: sent.reward }), ...('referrerReward' in sent && { referrerReward: sent.referrerReward }),
      };
    };
  }

  /** Finds a discount by its key: one the brief qualified for when it arrived, or one running now. */
  async function offerEdit(id, key) {
    if (key === null) return () => null;
    if (key === 'referral') throw invalid({ offer: 'Choose the referral reward instead.' });
    const running = offers.available(await offers.load());
    return (b) => {
      const found = b.eligible.find((o) => o.key === key) || running.find((o) => o.key === key);
      if (!found) throw invalid({ offer: 'That offer is not running.' });
      return found;
    };
  }

  async function change(id, edit) {
    if (!ID_RE.test(id)) throw await missing(id);
    for (let attempt = 0; attempt < 5; attempt++) {
      const raw = await store.cmd('GET', keyOf(id));
      if (!raw) throw await missing(id);
      const record = JSON.parse(raw);
      const next = { ...record, ...edit(present(record)), updatedAt: stampNow() };
      if (await store.swap(keyOf(id), REV.briefs, raw, JSON.stringify(next))) return ok({ brief: present(next) });
    }
    throw new HttpError(409, 'conflict', 'This brief is being changed somewhere else. Try again.');
  }

  let tidied = null;
  return {
    all,

    /** Deletes briefs that are past their year. Clients and anyone who has paid stay. Runs once a day, whichever server gets there first. */
    async tidy() {
      const day = stampNow().slice(0, 10), key = `tidy:${day}`;
      if (tidied === day) return 0;
      const [first] = await store.pipe([['INCR', key], ['EXPIRE', key, 2 * 24 * 3600]]);
      tidied = day;
      if (first !== 1) return 0;
      const old = (await all()).filter((b) => !CLIENT.includes(b.status) && !b.order?.paid && now() - Date.parse(b.updatedAt || b.createdAt) > KEEP_DAYS * DAY);
      if (old.length) await store.multi([...old.flatMap((b) => [['DEL', keyOf(b.id)], ['ZREM', INDEX_KEY, b.id]]), bump('briefs')]);
      return old.length;
    },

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
        (!q || [b.name, b.email, b.company, b.phone, b.message, b.code, b.social, ...b.notes.map((n) => n.text)].join('\n').toLocaleLowerCase().includes(q)));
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
      const brief = await read(id);
      if (!brief) throw await missing(id);
      // Only a client can have referred someone, so other briefs skip the search.
      const brought = CLIENT.includes(brief.status) ? (await all()).filter((b) => b.referral?.by === id) : [];
      return ok({ brief, brought: brought.map((b) => ({ id: b.id, name: b.company || b.name, reward: b.referral.referrerReward, percent: b.referral.percent })) });
    },

    async patch(id, request) {
      const body = await readJson(request);
      if ('status' in body && !STATUSES.includes(body.status)) throw invalid({ status: `Use ${STATUSES.join(', ')}.` });
      if ('read' in body && typeof body.read !== 'boolean') throw invalid({ read: 'Use true or false.' });
      if (!['status', 'read', 'order', 'offer', 'referral'].some((k) => k in body)) throw invalid({ status: 'Send status, read, order, offer or referral.' });
      const pickOffer = 'offer' in body && await offerEdit(id, body.offer);
      const pickReferral = 'referral' in body && await referralEdit(id, body.referral);
      let count = 0;
      const res = await change(id, (b) => {
        const out = {};
        count = 0;
        if (pickOffer) {
          out.offer = pickOffer(b);
          if (b.referral?.reward) out.referral = { ...b.referral, reward: null };
        }
        if (pickReferral) {
          out.referral = pickReferral(b);
          const reward = referralOffer(out.referral);
          if (reward) out.offer = reward;
          else if (b.offer?.key === 'referral') out.offer = best(b.eligible);
        }
        if ('read' in body) out.readAt = body.read ? b.readAt || stampNow() : null;
        if ('order' in body) out.order = mergeOrder(b.order, body.order);
        if ('status' in body && body.status !== b.status) {
          out.status = body.status;
          out.history = [...b.history, { at: stampNow(), from: b.status, to: body.status }];
          if (!b.readAt && !('read' in body)) out.readAt = stampNow();
          // Only a client counted here is taken off again, never one from before the count began.
          if (CLIENT.includes(body.status) && !CLIENT.includes(b.status) && !b.counted) { out.counted = true; count = 1; }
          if (!CLIENT.includes(body.status) && b.counted) { out.counted = false; count = -1; }
        }
        return out;
      });
      if (count) await offers.countClient(count);
      return res;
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
        social: text(body.social), source: text(body.source), projectType: text(body.projectType) || 'other', budget: text(body.budget) || 'not-sure', timeline: text(body.timeline) || null,
      };
      const errors = {};
      if (!v.name || v.name.length > LIMITS.nameMax) errors.name = 'Enter a name of up to 100 characters.';
      if (v.email && (v.email.length > LIMITS.emailMax || !EMAIL_RE.test(v.email))) errors.email = 'Enter an email address, such as name@example.com.';
      if (v.company.length > LIMITS.companyMax) errors.company = 'Use 120 characters or fewer.';
      if (v.social.length > SOCIAL_MAX) errors.social = `Use ${SOCIAL_MAX} characters or fewer.`;
      if (v.phone && !PHONE_RE.test(v.phone)) errors.phone = 'Use digits, spaces and + ( ) - . only.';
      if (!v.message || v.message.length > LIMITS.messageMax) errors.message = 'Write 1 to 2000 characters.';
      if (v.source === 'web' || !SOURCES.includes(v.source)) errors.source = 'Choose where it came from.';
      if (!PROJECT_TYPES.includes(v.projectType)) errors.projectType = 'Choose a project type.';
      if (!BUDGETS.includes(v.budget)) errors.budget = 'Choose a budget.';
      if (v.timeline && !TIMELINES.includes(v.timeline)) errors.timeline = 'Choose a timeline.';
      const { error, ...discount } = await offers.forBrief({ code: body.code, social: v.social });
      if (error) errors.code = error;
      if (Object.keys(errors).length) throw invalid(errors);
      const at = stampNow();
      const id = newBriefId(now());
      const record = { id, createdAt: at, updatedAt: at, readAt: at, status: 'new', ...v, ...discount, lang: LANGS.includes(body.lang) ? body.lang : 'en' };
      await store.multi([['SET', keyOf(id), JSON.stringify(record)], ['ZADD', INDEX_KEY, now(), id], bump('briefs')]);
      if (discount.code) await offers.used(discount.code);
      return ok({ brief: present(record) }, 201);
    },

    async remove(id) {
      if (!ID_RE.test(id)) throw await missing(id);
      const [deleted] = await store.multi([['DEL', keyOf(id)], ['ZREM', INDEX_KEY, id], bump('briefs')]);
      if (!deleted) throw await missing(id);
      return ok();
    },
  };
}
