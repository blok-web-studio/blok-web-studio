// Vercel entry. vercel.json sends every /api path here. The routes are in server/app.js.

import { createApp } from '../server/app.js';

const handle = createApp();

export default {
  fetch(request) {
    const forwarded = request.headers.get('x-forwarded-for') || '';
    return handle(request, {
      ip: forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown',
      country: request.headers.get('x-vercel-ip-country'),
    });
  },
};
