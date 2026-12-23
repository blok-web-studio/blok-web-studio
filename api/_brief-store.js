// ── BLOK. Brief store ────────────────────────────────────────
// Minimal client for the Upstash Redis REST API, the store behind
// KV_REST_API_URL and KV_REST_API_TOKEN. It sends one command per request as
// a JSON array, so the project needs no Redis SDK.
// Only the four commands the brief endpoint uses are exposed.

export function createRestStore({ url, token, fetchImpl = fetch }) {
  async function command(...args) {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.error !== undefined) {
      const reason = (data && data.error) || `HTTP ${res.status}`;
      throw new Error(`${args[0]} failed: ${reason}`);
    }
    return data.result;
  }

  return {
    incr: (key) => command('INCR', key),
    expire: (key, seconds) => command('EXPIRE', key, seconds),
    set: (key, value) => command('SET', key, value),
    zadd: (key, score, member) => command('ZADD', key, score, member),
  };
}
