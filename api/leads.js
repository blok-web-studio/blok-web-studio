// ── BLOK. Leads API ──────────────────────────────────────────
// GET    /api/leads          → List all leads (auth required)
// POST   /api/leads          → Create a lead (auth required)
// PATCH  /api/leads          → Update lead status (auth required)
// DELETE /api/leads?id=<id>  → Delete a lead (auth required)

import {
  authenticateRequest,
  handleOptions,
  ok,
  fail,
  safeKVGet,
  safeKVSet,
} from './_shared.js';

const STORE_KEY = 'blok-leads';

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
    const leads = await safeKVGet(STORE_KEY);
    return ok({ leads });
  }

  if (method === 'POST') {
    try {
      const body = await request.json();
      const { name, email, budget, message } = body || {};

      if (!name || !email || !message) {
        return fail('Name, email, and message are required.');
      }

      const leads = await safeKVGet(STORE_KEY);
      const lead = {
        id: 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name,
        email,
        budget: budget || 'not-sure',
        message,
        status: 'new',
        createdAt: new Date().toISOString(),
      };

      leads.unshift(lead);
      await safeKVSet(STORE_KEY, leads);

      return ok({ lead }, 201);
    } catch {
      return fail('Invalid request body.', 400);
    }
  }

  if (method === 'PATCH') {
    try {
      const body = await request.json();
      const { id, status, notes } = body || {};

      if (!id) {
        return fail('id is required.');
      }

      if (status && !['new', 'read', 'contacted', 'qualified', 'won', 'lost', 'archived'].includes(status)) {
        return fail('Invalid status. Must be: new, read, contacted, qualified, won, lost, or archived.');
      }

      const leads = await safeKVGet(STORE_KEY);
      const lead = leads.find((l) => l.id === id);
      if (!lead) {
        return fail('Lead not found.', 404);
      }

      if (status) {
        lead.status = status;
        lead.statusUpdatedAt = new Date().toISOString();
      }
      if (notes !== undefined) {
        lead.notes = notes;
        lead.notesUpdatedAt = new Date().toISOString();
      }

      await safeKVSet(STORE_KEY, leads);
      return ok({ lead });
    } catch {
      return fail('Invalid request body.', 400);
    }
  }

  if (method === 'DELETE') {
    const id = url.searchParams.get('id');
    if (!id) {
      return fail('id query parameter is required.');
    }

    const leads = await safeKVGet(STORE_KEY);
    const idx = leads.findIndex((l) => l.id === id);
    if (idx === -1) {
      return fail('Lead not found.', 404);
    }

    leads.splice(idx, 1);
    await safeKVSet(STORE_KEY, leads);

    return ok({ deleted: true });
  }

  return fail('Method not allowed.', 405);
}
