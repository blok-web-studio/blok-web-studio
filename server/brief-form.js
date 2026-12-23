// POST /api/brief, the public form: validation, honeypot, rate limit and saving.
// Shapes: api/CONTRACT.md. The routing and settings are in app.js.

import crypto from 'node:crypto';
import { bump } from './changes.js';
import { SOCIAL_MAX } from './offers.js';

export const LIMITS = Object.freeze({
  bodyMaxBytes: 8 * 1024,
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  companyMax: 120,
  phoneMax: 30,
  messageMin: 10,
  messageMax: 2000,
  rateMax: 5,
  rateWindowSeconds: 10 * 60,
  notifyTimeoutMs: 4000,
});

export const PROJECT_TYPES = Object.freeze([
  'one-page',
  'business',
  'interactive',
  'custom',
  'redesign',
  'other',
]);

export const BUDGETS = Object.freeze([
  'under-500',
  '500-1k',
  '1k-2k',
  '2k-5k',
  '5k+',
  'not-sure',
]);

export const LANGS = Object.freeze(['en', 'tr']);

export const TIMELINES = Object.freeze(['asap', '1-month', '2-3-months', '3plus', 'flexible']);

export const HONEYPOT_FIELD = 'website';
export const INDEX_KEY = 'briefs:index';
/** The marker left when a sender takes a brief back. See unsend.js. */
export const withdrawnKey = (id) => `withdrawn:${id}`;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^\+?[0-9 ()\-.]{6,30}$/;
// Single-line fields reject every control character.
const LINE_CONTROL_RE = /[\u0000-\u001f\u007f]/;
// The message keeps tab, newline and carriage return.
const TEXT_CONTROL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, ...extraHeaders },
  });
}

function fail(error, message, extra = {}) {
  return { ok: false, error, message, ...extra };
}

const trimmed = (value) => (typeof value === 'string' ? value.trim() : '');

// ── Validation ───────────────────────────────────────────────

// Returns { ok: true, value } with trimmed fields, or { ok: false, errors }
// keyed by field name. Messages state the rule; they do not apologise.
export function validateBrief(input) {
  const errors = {};

  const name = trimmed(input.name);
  if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax || LINE_CONTROL_RE.test(name)) {
    errors.name = `Name must be ${LIMITS.nameMin} to ${LIMITS.nameMax} characters.`;
  }

  const email = trimmed(input.email);
  if (email.length > LIMITS.emailMax || !EMAIL_RE.test(email)) {
    errors.email = 'Enter an email address, such as name@example.com.';
  }

  const company = trimmed(input.company);
  if (company.length > LIMITS.companyMax || LINE_CONTROL_RE.test(company)) {
    errors.company = `Company must be ${LIMITS.companyMax} characters or fewer.`;
  }

  const social = trimmed(input.social);
  if (social.length > SOCIAL_MAX || LINE_CONTROL_RE.test(social)) {
    errors.social = `The link must be ${SOCIAL_MAX} characters or fewer.`;
  }

  const phone = trimmed(input.phone);
  if (phone && (phone.length > LIMITS.phoneMax || !PHONE_RE.test(phone))) {
    errors.phone = 'Phone may contain digits, spaces, +, (, ), -, and . only.';
  }

  const projectType = trimmed(input.projectType);
  if (!PROJECT_TYPES.includes(projectType)) {
    errors.projectType = 'Choose a project type.';
  }

  const budget = trimmed(input.budget);
  if (!BUDGETS.includes(budget)) {
    errors.budget = 'Choose a budget range.';
  }

  const timeline = trimmed(input.timeline);
  if (timeline && !TIMELINES.includes(timeline)) {
    errors.timeline = 'Choose a timeline from the list.';
  }

  const message = trimmed(input.message);
  if (
    message.length < LIMITS.messageMin ||
    message.length > LIMITS.messageMax ||
    TEXT_CONTROL_RE.test(message)
  ) {
    errors.message = `Message must be ${LIMITS.messageMin} to ${LIMITS.messageMax} characters.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      name,
      email,
      company,
      social,
      phone,
      projectType,
      budget,
      timeline: timeline || null,
      message,
      // Language to reply in. Anything unknown falls back to English.
      lang: LANGS.includes(input.lang) ? input.lang : 'en',
    },
  };
}

// ── Request helpers ──────────────────────────────────────────

// Keyed HMAC, so a stored value cannot be reversed to an address by
// brute-forcing the IPv4 space without the salt.
export function hashIp(ip, salt) {
  return crypto.createHmac('sha256', salt).update(ip).digest('hex');
}

export function newBriefId(nowMs) {
  return `brief_${nowMs.toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
}

export function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('notify timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// The record handed to notifications. The two hashes never leave storage.
function publicRecord(record) {
  const { ipHash: _ip, unsendHash: _token, ...rest } = record;
  return rest;
}

// ── Handler ──────────────────────────────────────────────────

// deps.store:   the client from store.js, or null
// deps.ipSalt:  secret used to hash client IPs. Required.
// deps.notify:  optional async (record) => void. Off unless provided.
// deps.offers:  optional, from offers.js. Checks the code and records which discount the brief gets.
// deps.visitOf: optional async (request, info) => visit summary or null. Also counts the brief in the funnel.
// deps.unsend:  optional { seconds, newToken, hash }. Gives the sender a token to take the brief back with.
// info.ip:      the client address, supplied by the host adapter.
export function createBriefHandler({
  store = null,
  ipSalt = '',
  notify = null,
  visitOf = null,
  offers = null,
  unsend = null,
  now = () => Date.now(),
  newId = newBriefId,
  log = console,
  limits = LIMITS,
} = {}) {
  return async function handleBrief(request, { ip = 'unknown', ...info } = {}) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: BASE_HEADERS });
    }

    if (request.method !== 'POST') {
      return json(405, fail('method_not_allowed', 'Send a POST request.'), { Allow: 'POST, OPTIONS' });
    }

    const contentType = (request.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return json(415, fail('unsupported_media_type', 'Send the brief as application/json.'));
    }

    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > limits.bodyMaxBytes) {
      return json(413, fail('payload_too_large', 'The brief is too large to send.'));
    }

    let raw;
    try {
      raw = await request.text();
    } catch {
      return json(400, fail('invalid_body', 'The request body could not be read.'));
    }
    if (Buffer.byteLength(raw) > limits.bodyMaxBytes) {
      return json(413, fail('payload_too_large', 'The brief is too large to send.'));
    }

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json(400, fail('invalid_json', 'The request body is not valid JSON.'));
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json(400, fail('invalid_json', 'Send a JSON object with the brief fields.'));
    }

    // Honeypot: a filled hidden field means a bot. Report success, store nothing.
    const trap = body[HONEYPOT_FIELD];
    if (typeof trap === 'string' && trap.trim() !== '') {
      return json(201, { ok: true, id: null });
    }

    if (!ipSalt) {
      log.error('[brief] BRIEF_IP_SALT is not set; refusing to take briefs');
      return json(503, fail('unavailable', 'Briefs cannot be received right now. Try again later.'));
    }
    if (!store) {
      log.error('[brief] KV_REST_API_URL or KV_REST_API_TOKEN is not set');
      return json(503, fail('unavailable', 'Briefs cannot be received right now. Try again later.'));
    }

    const nowMs = now();
    const ipHash = hashIp(ip, ipSalt);
    const windowSec = limits.rateWindowSeconds;
    const rateKey = `brief:rl:${ipHash}:${Math.floor(nowMs / (windowSec * 1000))}`;

    let hits;
    try {
      [hits] = await store.pipe([['INCR', rateKey], ['EXPIRE', rateKey, windowSec * 2]]);
    } catch (err) {
      log.error('[brief] rate limit store failed:', err.message);
      return json(503, fail('unavailable', 'Briefs cannot be received right now. Try again later.'));
    }
    if (hits > limits.rateMax) {
      const retryAfter = windowSec - (Math.floor(nowMs / 1000) % windowSec);
      return json(
        429,
        fail('rate_limited', 'Too many briefs from this network. Try again in a few minutes.', {
          retry_after_seconds: retryAfter,
        }),
        { 'Retry-After': String(retryAfter) },
      );
    }

    const checked = validateBrief(body);
    if (!checked.ok) {
      return json(400, fail('validation_failed', 'Some fields need attention.', { fields: checked.errors }));
    }

    // The answer says only whether the code is good. Which discounts exist stays private.
    let discount = {};
    if (offers) {
      try {
        const { error, ...found } = await offers.forBrief({ code: body.code, social: checked.value.social });
        if (error) return json(400, fail('validation_failed', 'Some fields need attention.', { fields: { code: error } }));
        discount = found;
      } catch (err) {
        log.error('[brief] offers failed:', err.message);
        return json(503, fail('unavailable', 'Briefs cannot be received right now. Try again later.'));
      }
    }

    const id = newId(nowMs);
    const createdAt = new Date(nowMs).toISOString();
    let visit = null;
    if (visitOf) {
      try {
        visit = await visitOf(request, { ip, ...info });
      } catch (err) {
        log.error('[brief] visit lookup failed for', id, err.message);
      }
    }
    const token = unsend ? unsend.newToken() : null;
    const record = { id, createdAt, status: 'new', source: 'web', ...checked.value, ...discount, visit, ipHash, ...(token && { unsendHash: unsend.hash(token) }) };

    try {
      await store.multi([['SET', `brief:${id}`, JSON.stringify(record)], ['ZADD', INDEX_KEY, nowMs, id], bump('briefs')]);
    } catch (err) {
      log.error('[brief] save failed:', err.message);
      return json(503, fail('unavailable', 'Briefs cannot be received right now. Try again later.'));
    }

    if (discount.code) {
      try {
        await offers.used(discount.code);
      } catch (err) {
        log.error('[brief] code count failed for', id, err.message);
      }
    }

    if (notify) {
      try {
        await withTimeout(notify(publicRecord(record)), limits.notifyTimeoutMs);
      } catch (err) {
        log.error('[brief] notification failed for', id, err.message);
      }
    }

    return json(201, { ok: true, id, createdAt, message: 'Brief received.', ...(token && { unsend: { token, seconds: unsend.seconds } }) });
  };
}

// Optional notifier. Posts the brief as JSON to a URL the owner configures,
// for example a relay in front of an email provider. Returns null unless the
// URL is https, so a typo disables it rather than sending data in the clear.
export function createWebhookNotifier(url, fetchImpl = fetch) {
  if (!url || !/^https:\/\//.test(url)) return null;
  return async function notifyWebhook(record, event = 'brief.created') {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, brief: record }),
    });
    if (!res.ok) throw new Error(`webhook responded ${res.status}`);
  };
}
