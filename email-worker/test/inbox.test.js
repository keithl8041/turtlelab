import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, storeMessage } from '../src/inbox.js';

// Just enough of the Workers KV API for these tests.
function fakeKv() {
  const store = new Map();
  return {
    store,
    async put(key, value, options = {}) {
      store.set(key, { value, metadata: options.metadata ?? null, expiration: options.expiration });
    },
    async get(key, type) {
      const entry = store.get(key);
      if (!entry) return null;
      return type === 'json' ? JSON.parse(entry.value) : entry.value;
    },
    async list({ prefix = '' } = {}) {
      const keys = [...store.keys()].filter((key) => key.startsWith(prefix)).sort()
        .map((name) => ({ name, metadata: store.get(name).metadata }));
      return { keys, list_complete: true };
    }
  };
}

function setup() {
  const env = { INBOX: fakeKv(), INBOX_TOKEN: 'secret-token' };
  const sent = [];
  const call = (method, path, body, token = 'secret-token') => handleApi(
    new Request(`https://inbox.example${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    }),
    env,
    { sendDigest: async (subject, text) => sent.push({ subject, text }) }
  );
  return { env, sent, call };
}

const message = (subject, extra = {}) => ({
  receivedAt: '2026-11-30T10:00:00Z',
  from: { address: 'sam@example.com', name: 'Sam' },
  subject,
  text: 'Hello',
  automated: false,
  authentication: 'pass',
  ...extra
});

test('rejects requests without the right token', async () => {
  const { call } = setup();
  assert.equal((await call('GET', '/api/messages', null, 'wrong')).status, 401);
  assert.equal((await call('GET', '/api/messages', null, '')).status, 401);
});

test('refuses everything when no token is configured', async () => {
  const { env, call } = setup();
  delete env.INBOX_TOKEN;
  assert.equal((await call('GET', '/api/messages', null, '')).status, 503);
});

test('lists new messages oldest first, then files them', async () => {
  const { env, call } = setup();
  const older = await storeMessage(env.INBOX, message('First'), { now: 1_000, random: 'aaaaaaaaaaaa' });
  const newer = await storeMessage(env.INBOX, message('Second'), { now: 2_000, random: 'bbbbbbbbbbbb' });

  const listing = await (await call('GET', '/api/messages?status=new')).json();
  assert.deepEqual(listing.messages.map((entry) => entry.subject), ['First', 'Second']);
  assert.equal(listing.counts.new, 2);
  assert.equal(listing.messages[0].from, 'sam@example.com');

  const full = await (await call('GET', `/api/messages/${older}`)).json();
  assert.equal(full.text, 'Hello');
  assert.equal(full.status, 'new');

  const filed = await call('POST', `/api/messages/${older}/status`, { status: 'needs-owner', note: 'Teacher asking about iPads' });
  assert.equal(filed.status, 200);
  const after = await (await call('GET', '/api/messages')).json();
  assert.deepEqual(after.counts, { new: 1, 'needs-owner': 1, done: 0, ignored: 0 });
  assert.equal((await (await call('GET', '/api/messages?status=new')).json()).messages[0].id, newer);
  assert.equal((await (await call('GET', `/api/messages/${older}`)).json()).note, 'Teacher asking about iPads');
});

test('keeps the original expiry when a message is filed', async () => {
  const { env, call } = setup();
  const id = await storeMessage(env.INBOX, message('Hi'), { now: 1_700_000_000_000, random: 'cccccccccccc' });
  const before = env.INBOX.store.get(`msg:${id}`).expiration;
  await call('POST', `/api/messages/${id}/status`, { status: 'done' });
  assert.equal(env.INBOX.store.get(`msg:${id}`).expiration, before);
  assert.equal(before, 1_700_000_000 + 183 * 24 * 60 * 60);
});

test('rejects unknown statuses and ids', async () => {
  const { env, call } = setup();
  const id = await storeMessage(env.INBOX, message('Hi'));
  assert.equal((await call('POST', `/api/messages/${id}/status`, { status: 'deleted' })).status, 400);
  assert.equal((await call('POST', '/api/messages/nope/status', { status: 'done' })).status, 404);
  assert.equal((await call('GET', '/api/messages/nope')).status, 404);
  assert.equal((await call('DELETE', `/api/messages/${id}`)).status, 404);
});

test('emails the owner a digest, at most three a day', async () => {
  const { sent, call } = setup();
  assert.equal((await call('POST', '/api/notify', { subject: 'Turtlescript inbox: 1 needs you' })).status, 400);
  for (let index = 0; index < 3; index += 1) {
    assert.equal((await call('POST', '/api/notify', { subject: 'Turtlescript inbox: 1 needs you', text: 'Details' })).status, 202);
  }
  assert.equal((await call('POST', '/api/notify', { subject: 'Again', text: 'Details' })).status, 429);
  assert.equal(sent.length, 3);
});
