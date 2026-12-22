// Netlify entry. The routes are in server/app.js.

import { createApp } from '../../server/app.js';

const handle = createApp();

export default (request, context) => handle(request, { ip: context.ip, country: context.geo?.country?.code });

export const config = { path: '/api/*' };
