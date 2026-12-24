import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { createFcm } from '../server/fcm.js';
import { readConfig } from '../server/config.js';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const account = {
  project_id: 'p', client_email: 'a@p.example', token_uri: 'https://oauth.example/token',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
};

test('tells the phone that a brief arrived, without its contents, and forgets removed phones', async () => {
  const calls = [];
  const dropped = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (url === account.token_uri) return Response.json({ access_token: 't', expires_in: 3600 });
    return new Response('{}', { status: JSON.parse(init.body).message.token === 'gone' ? 404 : 200 });
  };
  const store = {
    cmd: async (op, key, id) => (op === 'HGETALL' ? ['1', '{"token":"here"}', '2', '{"token":"gone"}'] : dropped.push(id)),
  };
  const fcm = createFcm({ store, config: { fcm: account }, now: () => 1_000_000, fetchImpl, log: { error() {} } });
  assert.deepEqual(await fcm.briefCreated({ id: 'abc', name: 'Secret', message: 'Secret' }), { sent: 1, failed: 1 });
  assert.deepEqual(dropped, ['2']);

  const [head, claim, signature] = new URLSearchParams(calls[0].init.body).get('assertion').split('.');
  assert.ok(crypto.verify('RSA-SHA256', Buffer.from(`${head}.${claim}`), publicKey, Buffer.from(signature, 'base64url')));
  assert.deepEqual(JSON.parse(calls[1].init.body).message.data, { type: 'brief.created', id: 'abc' });
  assert.ok(!calls.slice(1).some((c) => c.init.body.includes('Secret')));
});

test('is off without a readable service account', () => {
  assert.equal(readConfig({ FCM_SERVICE_ACCOUNT: 'nope' }).fcm, null);
  assert.equal(readConfig({ FCM_SERVICE_ACCOUNT: JSON.stringify(account) }).fcm.project_id, 'p');
});
