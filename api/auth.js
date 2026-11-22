// ── BLOK. Auth API ───────────────────────────────────────────
// POST   /api/auth   { username, password }  → Login
// GET    /api/auth                          → Verify session

import {
  getAdminCreds,
  createToken,
  authenticateRequest,
  handleOptions,
  ok,
  fail,
} from './_shared.js';

export default async function handler(request) {
  const preflight = handleOptions(request);
  if (preflight) return preflight;

  const method = request.method;

  if (method === 'POST') {
    try {
      const body = await request.json();
      const { username, password } = body || {};

      if (!username || !password) {
        return fail('Username and password are required.');
      }

      const admin = getAdminCreds();
      if (username !== admin.username || password !== admin.password) {
        return fail('Invalid credentials.', 401);
      }

      return ok({
        token: createToken(username),
        user: username,
        expiresIn: '24h',
      });
    } catch {
      return fail('Invalid request body.', 400);
    }
  }

  if (method === 'GET') {
    const session = authenticateRequest(request);
    if (!session) {
      return fail('Unauthorized — invalid or expired token.', 401);
    }

    return ok({
      valid: true,
      user: session.user,
    });
  }

  return fail('Method not allowed.', 405);
}
