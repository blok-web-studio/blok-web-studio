// Response helpers shared by every route.

import crypto from 'node:crypto';

export const MAX_BODY_BYTES = 16 * 1024;

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

export class HttpError extends Error {
  constructor(status, code, message, { headers = {}, ...extra } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
    this.extra = extra;
  }
}

export const ok = (body = {}, status = 200, headers = {}) =>
  new Response(JSON.stringify({ ok: true, ...body }), { status, headers: { ...HEADERS, ...headers } });

export const errorResponse = (err) =>
  new Response(JSON.stringify({ ok: false, error: err.code, message: err.message, ...err.extra }), {
    status: err.status,
    headers: { ...HEADERS, ...err.headers },
  });

export const invalid = (fields) =>
  new HttpError(400, 'validation_failed', 'Some fields need attention.', { fields });

export async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'Send the request as application/json.');
  }
  if (Number(request.headers.get('content-length') || 0) > maxBytes) {
    throw new HttpError(413, 'payload_too_large', 'The request is too large.');
  }
  const raw = await request.text();
  if (Buffer.byteLength(raw) > maxBytes) throw new HttpError(413, 'payload_too_large', 'The request is too large.');
  let body = null;
  try {
    body = JSON.parse(raw);
  } catch {
    // handled below with the other shapes that are not an object
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'invalid_json', 'Send a JSON object.');
  }
  return body;
}

/** True when a browser says the request came from a page on this same site. */
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return request.headers.get('sec-fetch-site') === 'same-origin';
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const hmac = (secret, value) => crypto.createHmac('sha256', secret).update(value).digest('hex');
export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

export function sameText(a, b) {
  const key = crypto.randomBytes(32);
  const digest = (v) => crypto.createHmac('sha256', key).update(String(v)).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
}
