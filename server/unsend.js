// POST /api/brief/unsend: the sender takes a brief back, for an hour after sending it.
// The brief is deleted. What stays for a week is a marker with no personal details, so an old
// notification can say what happened and a repeated request still gets a yes.

import crypto from 'node:crypto';
import { INDEX_KEY, LIMITS, hashIp, withTimeout, withdrawnKey } from './brief-form.js';
import { ID_RE } from './briefs.js';
import { REV } from './changes.js';
import { HttpError, ok, readJson, sameText, sha256 } from './http.js';

export const UNSEND_SECONDS = 60 * 60;
const RATE_MAX = 10;
const MARKER_SECONDS = 7 * 24 * 3600;

export const newToken = () => crypto.randomBytes(32).toString('base64url');

/** Once someone at BLOK. has worked on a brief, taking it back would delete that work too. */
const untouched = (b) => (b.status || 'new') === 'new' && !b.notes?.length && !b.order && !b.referral;

const gone = () => new HttpError(404, 'not_found', 'This brief cannot be unsent.');

export function createUnsend({ store, config, now, log, offers, notify }) {
  return async function unsend(request, { ip }) {
    if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Send a POST request.', { headers: { Allow: 'POST' } });
    if (!store || !config.secret) throw new HttpError(503, 'unavailable', 'Briefs cannot be unsent right now. Try again later.');

    const windowSec = LIMITS.rateWindowSeconds;
    const rateKey = `unsend:rl:${hashIp(ip, config.secret)}:${Math.floor(now() / (windowSec * 1000))}`;
    const [hits] = await store.pipe([['INCR', rateKey], ['EXPIRE', rateKey, windowSec * 2]]);
    if (hits > RATE_MAX) {
      const wait = windowSec - (Math.floor(now() / 1000) % windowSec);
      throw new HttpError(429, 'rate_limited', 'Too many tries from this network. Try again in a few minutes.', { retry_after_seconds: wait, headers: { 'Retry-After': String(wait) } });
    }

    const { id, token } = await readJson(request);
    if (typeof id !== 'string' || !ID_RE.test(id) || typeof token !== 'string' || !token) throw gone();
    const hash = sha256(token);

    for (let attempt = 0; attempt < 5; attempt++) {
      const [raw, marker] = await store.pipe([['GET', `brief:${id}`], ['GET', withdrawnKey(id)]]);
      // The first answer may have been lost on the way, so asking again is not an error.
      if (!raw && marker && sameText(marker, hash)) return ok();
      const brief = raw && JSON.parse(raw);
      // A wrong token gets the same answer as a brief that does not exist.
      if (!brief?.unsendHash || !sameText(brief.unsendHash, hash)) throw gone();
      if (now() >= Date.parse(brief.createdAt) + UNSEND_SECONDS * 1000) throw new HttpError(410, 'too_late', 'The hour to unsend this brief has passed.');
      if (!untouched(brief)) throw new HttpError(409, 'in_progress', 'BLOK. has started on this brief, so it cannot be unsent.');
      if (!(await store.withdraw({ key: `brief:${id}`, index: INDEX_KEY, marker: withdrawnKey(id), rev: REV.briefs, before: raw, id, hash, seconds: MARKER_SECONDS }))) continue;

      if (brief.code) {
        try { await offers.used(brief.code, -1); } catch (err) { log.error('[unsend] code count failed for', id, err.message); }
      }
      try { await withTimeout(notify(brief), LIMITS.notifyTimeoutMs); } catch (err) { log.error('[unsend] notification failed for', id, err.message); }
      return ok();
    }
    throw new HttpError(503, 'unavailable', 'This brief is being changed right now. Try again.');
  };
}
