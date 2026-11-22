// Shared utilities for BLOK. Vercel Functions
import crypto from 'node:crypto';
import { kv } from '@vercel/kv';

// ── Auth ────────────────────────────────────────────────────────

const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

export function getSecret() {
  return process.env.TOKEN_SECRET || 'dev-secret-change-me';
}

export function getAdminCreds() {
  return {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin',
  };
}

export function createToken(username) {
  const secret = getSecret();
  const payload = JSON.stringify({
    user: username,
    exp: Date.now() + TOKEN_EXPIRY_MS,
  });
  const encoded = Buffer.from(payload).toString('base64url');
  const hmac = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('hex');
  return `${encoded}.${hmac}`;
}

export function verifyToken(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encoded, providedHmac] = parts;
    const secret = getSecret();

    const expectedHmac = crypto
      .createHmac('sha256', secret)
      .update(encoded)
      .digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(providedHmac), Buffer.from(expectedHmac))) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
    if (Date.now() > payload.exp) return null;

    return { user: payload.user, exp: payload.exp };
  } catch {
    return null;
  }
}

export function authenticateRequest(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return verifyToken(token);
}

// ── Response helpers ────────────────────────────────────────────

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function corsResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: CORS_HEADERS,
  });
}

export function handleOptions(request) {
  if (request.method === 'OPTIONS') {
    return corsResponse({ ok: true });
  }
  return null;
}

export function ok(data, status = 200) {
  return corsResponse({ ok: true, ...data }, status);
}

export function fail(message, status = 400) {
  return corsResponse({ ok: false, error: message }, status);
}

// ── KV helpers ──────────────────────────────────────────────────

function hasKV() {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

export async function safeKVGet(key) {
  if (!hasKV()) return [];
  try {
    const data = await kv.get(key);
    if (Array.isArray(data)) return data;
    if (typeof data === 'string') return JSON.parse(data);
    return [];
  } catch (err) {
    console.warn(`[kv] get ${key} failed:`, err.message);
    return [];
  }
}

export async function safeKVSet(key, data) {
  if (!hasKV()) return false;
  try {
    await kv.set(key, data);
    return true;
  } catch (err) {
    console.warn(`[kv] set ${key} failed:`, err.message);
    return false;
  }
}
