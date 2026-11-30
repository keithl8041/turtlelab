const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');

process.env.AI_API_KEY = '';
process.env.COMMUNITY_GALLERY_TABLE_SAS_URL = '';
process.env.ADMIN_NOTIFICATION_WEBHOOK_URL = '';
process.env.COMMUNITY_GALLERY_CACHE_FILE = process.env.COMMUNITY_GALLERY_CACHE_FILE
  || path.join(os.tmpdir(), `turtlelab-community-gallery-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
const { server } = require('../server');

test('drawing requests are rate limited per visitor, not per proxy', async (t) => {
  await new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', (error) => (error ? reject(error) : resolve()));
  });
  t.after(() => {
    server.close();
  });

  const { port } = server.address();
  const generate = (headers) => fetch(`http://127.0.0.1:${port}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ prompt: 'draw a square' })
  });

  // Twenty requests a minute are allowed for each visitor.
  for (let index = 0; index < 20; index += 1) {
    assert.notEqual((await generate({ 'CF-Connecting-IP': '203.0.113.1' })).status, 429);
  }
  assert.equal((await generate({ 'CF-Connecting-IP': '203.0.113.1' })).status, 429);

  // Another child in the same class, arriving through the same Cloudflare server, is unaffected.
  assert.notEqual((await generate({ 'CF-Connecting-IP': '203.0.113.2' })).status, 429);

  // Without Cloudflare, the address Azure's front end appended (last entry, port removed) is used,
  // so a made-up first entry does not dodge the limit.
  for (let index = 0; index < 20; index += 1) {
    await generate({ 'X-Forwarded-For': `198.51.100.${index}, 192.0.2.7:51234` });
  }
  assert.equal((await generate({ 'X-Forwarded-For': '198.51.100.99, 192.0.2.7:40000' })).status, 429);
  assert.notEqual((await generate({ 'X-Forwarded-For': '[2001:db8::5]:40000' })).status, 429);
});
