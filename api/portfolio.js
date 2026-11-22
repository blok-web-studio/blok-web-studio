// ── BLOK. Portfolio API ──────────────────────────────────────
// GET    /api/portfolio          → List all items (auth required)
// POST   /api/portfolio          → Add item (auth required)
// PATCH  /api/portfolio          → Update item (auth required)
// DELETE /api/portfolio?id=<id>  → Remove item (auth required)

import {
  authenticateRequest,
  handleOptions,
  ok,
  fail,
  safeKVGet,
  safeKVSet,
} from './_shared.js';

const STORE_KEY = 'blok-portfolio';

const DEFAULT_PORTFOLIO = [
  { title: 'KOVA', tag: 'Demo', desc: 'Cafe floor management admin. Tables, orders, menu, history, real-time state.', url: 'https://blok-web-studio.github.io/blok-demos/kova/', featured: true },
  { title: 'LUMEN', tag: 'Demo', desc: 'Release intelligence SaaS landing. Editorial dark tech, pinned workflow, pricing.', url: 'https://blok-web-studio.github.io/blok-demos/lumen/', featured: true },
  { title: 'LOOP', tag: 'Demo', desc: 'Social platform demo. Feed, stories, comments, saves, post creation, notifications.', url: 'https://blok-web-studio.github.io/blok-demos/loop/', featured: true },
  { title: 'PULSE', tag: 'Demo', desc: 'Music streaming demo. Player, queue, playlists, search, liked songs, persistence.', url: 'https://blok-web-studio.github.io/blok-demos/pulse/', featured: true },
];

function withIds(items) {
  return items.map((item, i) => ({
    ...item,
    id: item.id || 'port_' + Date.now() + '_' + i,
    createdAt: item.createdAt || new Date().toISOString(),
  }));
}

export default async function handler(request) {
  const preflight = handleOptions(request);
  if (preflight) return preflight;

  const session = authenticateRequest(request);
  if (!session) {
    return fail('Unauthorized.', 401);
  }

  const method = request.method;
  const url = new URL(request.url);

  if (method === 'GET') {
    let items = await safeKVGet(STORE_KEY);
    if (items.length === 0) {
      items = withIds(DEFAULT_PORTFOLIO);
      await safeKVSet(STORE_KEY, items);
    }
    return ok({ portfolio: items });
  }

  if (method === 'POST') {
    try {
      const body = await request.json();
      const { title, tag, url: itemUrl, desc } = body || {};

      if (!title) {
        return fail('Title is required.');
      }

      const items = await safeKVGet(STORE_KEY);
      const item = {
        id: 'port_' + Date.now(),
        title: title.trim(),
        tag: tag || 'Custom',
        url: itemUrl || '',
        desc: desc || '',
        createdAt: new Date().toISOString(),
      };

      items.push(item);
      await safeKVSet(STORE_KEY, items);
      return ok({ item }, 201);
    } catch {
      return fail('Invalid request body.', 400);
    }
  }

  if (method === 'PATCH') {
    try {
      const body = await request.json();
      const { id, title, tag, url: itemUrl, desc } = body || {};

      if (!id) {
        return fail('Item id is required.');
      }

      const items = await safeKVGet(STORE_KEY);
      const idx = items.findIndex((item) => item.id === id);
      if (idx === -1) {
        return fail('Item not found.', 404);
      }

      if (title !== undefined) items[idx].title = title.trim();
      if (tag !== undefined) items[idx].tag = tag;
      if (itemUrl !== undefined) items[idx].url = itemUrl;
      if (desc !== undefined) items[idx].desc = desc;
      items[idx].updatedAt = new Date().toISOString();

      await safeKVSet(STORE_KEY, items);
      return ok({ item: items[idx] });
    } catch {
      return fail('Invalid request body.', 400);
    }
  }

  if (method === 'DELETE') {
    const id = url.searchParams.get('id');
    if (!id) {
      return fail('id query parameter is required.');
    }

    let items = await safeKVGet(STORE_KEY);
    const before = items.length;
    items = items.filter((item) => item.id !== id);

    if (items.length === before) {
      return fail('Item not found.', 404);
    }

    await safeKVSet(STORE_KEY, items);
    return ok({ deleted: true });
  }

  return fail('Method not allowed.', 405);
}
