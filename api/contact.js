// ── BLOK. Contact Form API ───────────────────────────────────
// POST /api/contact

import {
  handleOptions,
  ok,
  fail,
  safeKVGet,
  safeKVSet,
} from './_shared.js';

const STORE_KEY = 'blok-leads';
const RATE_LIMIT_WINDOW = 60 * 1000;
const MAX_PER_IP = 3;
const ipHits = new Map();

export default async function handler(request) {
  const preflight = handleOptions(request);
  if (preflight) return preflight;

  if (request.method !== 'POST') {
    return fail('Method not allowed.', 405);
  }

  try {
    const body = await request.json();
    const { name, email, company, phone, budget, timeline, services, message } = body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return fail('Please provide your name (at least 2 characters).');
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return fail('Please provide a valid email address.');
    }
    if (!message || typeof message !== 'string' || message.trim().length < 10) {
      return fail('Please tell us more about your project (at least 10 characters).');
    }
    if (message.length > 5000) {
      return fail('Message is too long. Please keep it under 5000 characters.');
    }
    if (name.length > 200 || email.length > 320) {
      return fail('Name or email too long.');
    }

    const validServices = ['web-design', 'web-dev', 'ecommerce', 'branding', 'redesign', 'consulting', 'other'];
    const selectedServices = Array.isArray(services)
      ? services.filter((s) => validServices.includes(s))
      : [];

    const validBudgets = ['under-1k', '1k-3k', '3k-5k', '5k-10k', '10k-25k', '25k+', 'not-sure', 'not-selected'];
    const safeBudget = validBudgets.includes(budget) ? budget : 'not-selected';

    const validTimelines = ['asap', '1-month', '2-3-months', '3plus', 'flexible', ''];
    const safeTimeline = validTimelines.includes(timeline) ? timeline : '';

    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const now = Date.now();
    const hits = ipHits.get(ip) || [];
    const recent = hits.filter((t) => now - t < RATE_LIMIT_WINDOW);
    if (recent.length >= MAX_PER_IP) {
      return fail('Too many submissions. Please try again later.', 429);
    }
    recent.push(now);
    ipHits.set(ip, recent);

    const leads = await safeKVGet(STORE_KEY);
    const lead = {
      id: 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name: name.trim(),
      email: email.trim(),
      company: (company || '').trim(),
      phone: (phone || '').trim(),
      budget: safeBudget,
      timeline: safeTimeline,
      services: selectedServices,
      message: message.trim(),
      notes: '',
      status: 'new',
      createdAt: new Date().toISOString(),
      source: 'web',
      userAgent: (request.headers.get('user-agent') || '').slice(0, 300),
      referrer: request.headers.get('referer') || request.headers.get('referrer') || '',
    };

    leads.unshift(lead);
    await safeKVSet(STORE_KEY, leads);

    return ok({
      lead: {
        id: lead.id,
        name: lead.name,
        email: lead.email,
        createdAt: lead.createdAt,
        message: "Your brief has been received. We'll be in touch within 1–4 hours.",
      },
    }, 201);
  } catch (err) {
    console.error('Contact function error:', err);
    return fail('Something went wrong. Please try again.', 500);
  }
}
