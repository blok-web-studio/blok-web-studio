// Sign-in for the dashboard and the phone app. A session is a random token. Redis holds only
// its hash, so reading the database does not give a working token.

import crypto from 'node:crypto';
import { bump } from './changes.js';
import { HttpError, hmac, ok, readJson, sameOrigin, sameText, sha256 } from './http.js';

const DAY = 86400;
export const LIFETIME = { web: 14 * DAY, app: 180 * DAY };
const RENEW_AFTER_MS = 3600 * 1000;
const COOKIE = 'blok_session';
const ALL = 'sessions';
const FAILS_MAX = 10;
const FAILS_WINDOW = 15 * 60;

const keyOf = (hash) => `session:${hash}`;
const idOf = (hash) => hash.slice(0, 16);

function cookieHeader(request, token, maxAge) {
  const url = new URL(request.url);
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return `${COOKIE}=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${local ? '' : '; Secure'}`;
}

function readCookie(request) {
  const match = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`));
  return match ? match[1] : '';
}

export function createAuth({ store, config, now }) {
  // Ties sessions to the current username and password, so changing either signs everyone out.
  const stamp = hmac(config.secret || 'unset', `${config.username}\n${config.password}`);

  function needConfig() {
    if (!config.canSignIn) {
      throw new HttpError(503, 'not_configured', 'Sign-in is off until the server settings are complete.', { problems: config.problems });
    }
  }

  const unauthorized = () => new HttpError(401, 'unauthorized', 'Sign in to continue.');

  async function login(request, { ip }) {
    needConfig();
    const body = await readJson(request);
    const windowNo = Math.floor(now() / 1000 / FAILS_WINDOW);
    const failKey = `login:fail:${hmac(config.secret, ip)}:${windowNo}`;
    // Counted before the password is checked, so parallel guesses cannot slip past the limit.
    const [tries] = await store.pipe([['INCR', failKey], ['EXPIRE', failKey, FAILS_WINDOW]]);
    if (tries > FAILS_MAX) {
      const wait = FAILS_WINDOW - (Math.floor(now() / 1000) % FAILS_WINDOW);
      throw new HttpError(429, 'rate_limited', `Too many attempts. Try again in ${Math.ceil(wait / 60)} minutes.`, {
        retry_after_seconds: wait,
        headers: { 'Retry-After': String(wait) },
      });
    }
    const userOk = sameText(body.username ?? '', config.username);
    const passOk = sameText(body.password ?? '', config.password);
    if (!userOk || !passOk) throw new HttpError(401, 'bad_credentials', 'That username and password do not match.');

    const client = body.client === 'app' ? 'app' : 'web';
    const token = crypto.randomBytes(32).toString('base64url');
    const hash = sha256(token);
    const at = new Date(now()).toISOString();
    const device = String(body.device || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
    const session = { client, device, createdAt: at, lastSeenAt: at, stamp };
    await store.multi([
      ['SET', keyOf(hash), JSON.stringify(session), 'EX', LIFETIME[client]],
      ['SADD', ALL, hash],
      ['DEL', failKey],
      bump('devices'),
    ]);
    const expiresAt = new Date(now() + LIFETIME[client] * 1000).toISOString();
    if (client === 'app') return ok({ token, expiresAt });
    return ok({ expiresAt }, 200, { 'Set-Cookie': cookieHeader(request, token, LIFETIME.web) });
  }

  /**
   * Returns the session, or throws 401. `setCookie` is present when a web session was renewed.
   * The values of `alsoRead` come back as `extra`, read in the same command.
   */
  async function require(request, alsoRead = []) {
    needConfig();
    const bearer = (request.headers.get('authorization') || '').match(/^Bearer ([\w-]{20,100})$/i);
    const token = bearer ? bearer[1] : readCookie(request);
    if (!token) throw unauthorized();
    if (!bearer && !['GET', 'HEAD'].includes(request.method) && !sameOrigin(request)) {
      throw new HttpError(403, 'wrong_origin', 'This request did not come from the dashboard.');
    }
    const hash = sha256(token);
    const [raw, ...extra] = await store.cmd('MGET', keyOf(hash), ...alsoRead);
    const session = raw ? JSON.parse(raw) : null;
    if (!session || !sameText(session.stamp, stamp)) throw unauthorized();

    const life = LIFETIME[session.client];
    let setCookie = null;
    if (now() - Date.parse(session.lastSeenAt) > RENEW_AFTER_MS) {
      session.lastSeenAt = new Date(now()).toISOString();
      // XX: a session revoked in the meantime must stay revoked.
      await store.cmd('SET', keyOf(hash), JSON.stringify(session), 'EX', life, 'XX');
      if (!bearer) setCookie = cookieHeader(request, token, life);
    }
    return { ...session, hash, extra, setCookie, expiresAt: new Date(Date.parse(session.lastSeenAt) + life * 1000).toISOString() };
  }

  async function revoke(hash) {
    await store.multi([['DEL', keyOf(hash)], ['SREM', ALL, hash], bump('devices')]);
  }

  return {
    login,
    require,
    show: (session, changes) => ok({ user: config.username, expiresAt: session.expiresAt, testData: config.testData, changes }),
    async logout(request, session) {
      await revoke(session.hash);
      return ok({}, 200, { 'Set-Cookie': cookieHeader(request, '', 0) });
    },
    async list(session) {
      const hashes = await store.cmd('SMEMBERS', ALL);
      const rows = hashes.length ? await store.cmd('MGET', ...hashes.map(keyOf)) : [];
      const gone = hashes.filter((_, i) => !rows[i]);
      if (gone.length) await store.cmd('SREM', ALL, ...gone);
      const sessions = hashes
        .map((hash, i) => ({ hash, row: rows[i] && JSON.parse(rows[i]) }))
        .filter(({ row }) => row && row.stamp === stamp)
        .map(({ hash, row }) => ({
          id: idOf(hash), client: row.client, device: row.device, createdAt: row.createdAt,
          lastSeenAt: row.lastSeenAt, current: hash === session.hash,
        }))
        .sort((a, b) => (a.lastSeenAt < b.lastSeenAt ? 1 : -1));
      return ok({ sessions });
    },
    async remove(id) {
      const hash = (await store.cmd('SMEMBERS', ALL)).find((h) => idOf(h) === id);
      if (!hash) throw new HttpError(404, 'not_found', 'That sign-in no longer exists.');
      await revoke(hash);
      return ok();
    },
  };
}
