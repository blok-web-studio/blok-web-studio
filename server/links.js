// Tracked links: a name for the dashboard and a tag that goes in the address. A visit through one is
// counted by /api/visit under the tag, like any other source, so nothing here holds numbers.

import { REV } from './changes.js';
import { HttpError, invalid, ok, readJson } from './http.js';

export const LINKS_KEY = 'links';
const PATHS = { en: '/', tr: '/tr/' };
const NAME_MAX = 40;
const TAG_MAX = 30;
const LIST_MAX = 100;
const TAG_RE = /^[a-z0-9][a-z0-9-]{0,28}[a-z0-9]$/;

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const trimDashes = (v) => v.replace(/^-+|-+$/g, '');

/** "Fırın e-postası" becomes "firin-e-postasi". */
export const tagFrom = (name) =>
  trimDashes(trimDashes(name.replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, TAG_MAX));

export function createLinks({ store, config, now }) {
  const load = async () => JSON.parse((await store.cmd('GET', LINKS_KEY)) || '[]');
  const present = (l) => ({ ...l, url: `${config.siteUrl}${PATHS[l.page]}?from=${l.tag}` });
  const gone = () => new HttpError(404, 'not_found', 'That link no longer exists.');

  async function change(edit) {
    for (let attempt = 0; attempt < 5; attempt++) {
      let raw = await store.cmd('GET', LINKS_KEY);
      if (!raw) {
        await store.cmd('SET', LINKS_KEY, '[]', 'NX');
        raw = await store.cmd('GET', LINKS_KEY);
      }
      const next = edit(JSON.parse(raw));
      if (await store.swap(LINKS_KEY, REV.links, raw, JSON.stringify(next))) return next;
    }
    throw new HttpError(409, 'conflict', 'The links are being changed somewhere else. Try again.');
  }

  const checkName = (name) => (!name || name.length > NAME_MAX ? { name: `Write a name of up to ${NAME_MAX} characters.` } : {});
  const answer = (list, id, status) => ok({ links: list.map(present), ...(id && { link: present(list.find((l) => l.id === id)) }) }, status);

  function freeTag(name, taken) {
    const base = tagFrom(name);
    const start = base.length < 2 || base === 'direct' ? trimDashes(`link-${base}`) : base;
    for (let n = 1; ; n++) {
      const end = n > 1 ? `-${n}` : '';
      const tag = trimDashes(start.slice(0, TAG_MAX - end.length)) + end;
      if (!taken.has(tag)) return tag;
    }
  }

  return {
    load,
    present,

    list: async () => answer(await load()),

    async add(request) {
      const body = await readJson(request);
      const name = text(body.name), wanted = text(body.tag).toLowerCase(), page = body.page ?? 'en';
      const id = `l_${now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      const list = await change((before) => {
        const taken = new Set(before.map((l) => l.tag));
        const errors = checkName(name);
        if (!Object.hasOwn(PATHS, page)) errors.page = 'Use en or tr.';
        if (wanted && (!TAG_RE.test(wanted) || wanted === 'direct')) errors.tag = 'Use 2 to 30 letters a to z, digits or hyphens.';
        else if (taken.has(wanted)) errors.tag = 'Another link uses this already.';
        if (before.length >= LIST_MAX) errors.list = `Keep up to ${LIST_MAX}. Delete one first.`;
        if (Object.keys(errors).length) throw invalid(errors);
        return [{ id, name, tag: wanted || freeTag(name, taken), page, createdAt: new Date(now()).toISOString() }, ...before];
      });
      return answer(list, id, 201);
    },

    async rename(id, request) {
      const name = text((await readJson(request)).name), errors = checkName(name);
      if (errors.name) throw invalid(errors);
      return answer(await change((list) => {
        if (!list.some((l) => l.id === id)) throw gone();
        return list.map((l) => (l.id === id ? { ...l, name } : l));
      }), id);
    },

    async remove(id) {
      return answer(await change((list) => {
        if (!list.some((l) => l.id === id)) throw gone();
        return list.filter((l) => l.id !== id);
      }));
    },
  };
}
