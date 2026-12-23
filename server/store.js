// Client for the Upstash Redis REST API, the store behind KV_REST_API_URL and
// KV_REST_API_TOKEN. Commands go out as JSON arrays, so no Redis SDK is needed.

// Replaces a value only if it still holds what the caller read, and counts the change (see changes.js).
// 1 on success, 0 if it changed.
export const SWAP_SCRIPT =
  "if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('SET', KEYS[1], ARGV[2]) redis.call('INCR', KEYS[2]) return 1 end return 0";

// Deletes a brief and leaves a marker, only if the brief still holds what the caller read.
export const WITHDRAW_SCRIPT =
  "if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('DEL', KEYS[1]) redis.call('ZREM', KEYS[2], ARGV[2]) redis.call('SET', KEYS[3], ARGV[3], 'EX', ARGV[4]) redis.call('INCR', KEYS[4]) return 1 end return 0";

const TIMEOUT_MS = 8000;

export function createRestStore({ url, token, fetchImpl = fetch }) {
  const base = url.replace(/\/+$/, '');

  async function post(path, body) {
    const res = await fetchImpl(base + path, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = await res.json().catch(() => null);
    return { res, data };
  }

  async function cmd(...args) {
    const { res, data } = await post('', args);
    if (!res.ok || !data || data.error !== undefined) {
      throw new Error(`${args[0]} failed: ${(data && data.error) || `HTTP ${res.status}`}`);
    }
    return data.result;
  }

  async function many(path, commands) {
    if (commands.length === 0) return [];
    const { res, data } = await post(path, commands);
    if (!res.ok || !Array.isArray(data)) {
      throw new Error(`${path.slice(1)} failed: ${(data && data.error) || `HTTP ${res.status}`}`);
    }
    return data.map((entry, i) => {
      if (entry.error !== undefined) throw new Error(`${commands[i][0]} failed: ${entry.error}`);
      return entry.result;
    });
  }

  return {
    cmd,
    /** Several commands in one request. Not atomic. */
    pipe: (commands) => many('/pipeline', commands),
    /** Several commands in one transaction. */
    multi: (commands) => many('/multi-exec', commands),
    swap: async (key, rev, before, after) => (await cmd('EVAL', SWAP_SCRIPT, 2, key, rev, before, after)) === 1,
    withdraw: async ({ key, index, marker, rev, before, id, hash, seconds }) =>
      (await cmd('EVAL', WITHDRAW_SCRIPT, 4, key, index, marker, rev, before, id, hash, seconds)) === 1,
  };
}
