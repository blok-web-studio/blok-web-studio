// GET /api/changes: a number per kind of data that grows when that data does. An open dashboard asks
// for these and fetches a page again only when a number it depends on moved. They are read in the same
// command as the session, so asking costs one Redis command.

import { dayOf } from './visits.js';

const KINDS = ['briefs', 'offers', 'links', 'visits', 'devices', 'social'];
export const REV = Object.freeze(Object.fromEntries(KINDS.map((k) => [k, `rev:${k}`])));
export const REV_KEYS = Object.values(REV);

/** Goes after the write, in the same pipeline or transaction, so nobody sees the number before the data. */
export const bump = (kind) => ['INCR', REV[kind]];

/** `day` is there because offers start and end, and visit ranges move, at midnight without a write. */
export const createChanges = ({ config, now }) => (revs) =>
  ({ ...Object.fromEntries(KINDS.map((k, i) => [k, Number(revs[i] || 0)])), day: dayOf(now(), config.timeZone) });
