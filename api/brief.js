// ── BLOK. Brief API ──────────────────────────────────────────
// POST /api/brief   → Save a project brief (public, rate limited)
// Request and response shapes: api/CONTRACT.md
// Environment and setup:       api/README.md

import { createBriefHandler, createWebhookNotifier } from './_brief-core.js';
import { createRestStore } from './_brief-store.js';

const kvUrl = process.env.KV_REST_API_URL;
const kvToken = process.env.KV_REST_API_TOKEN;

const store = kvUrl && kvToken ? createRestStore({ url: kvUrl, token: kvToken }) : null;

// Off unless BRIEF_NOTIFY_WEBHOOK_URL is set to an https URL.
const notify = createWebhookNotifier(process.env.BRIEF_NOTIFY_WEBHOOK_URL);

const handleBrief = createBriefHandler({
  store,
  ipSalt: process.env.BRIEF_IP_SALT || '',
  notify,
});

// Vercel passes a web Request only to named method exports. A default export
// would be called with Node's (req, res) instead.
export const POST = handleBrief;
export const OPTIONS = handleBrief;
export const GET = handleBrief;
export const PUT = handleBrief;
export const PATCH = handleBrief;
export const DELETE = handleBrief;
