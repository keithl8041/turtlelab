import { test } from 'node:test';
import assert from 'node:assert/strict';
import PostalMime from 'postal-mime';
import { toPayload } from '../src/payload.js';

const raw = [
  'From: "Sam Teacher" <Sam@Example.com>',
  'To: hello@turtlescript.fun',
  'Subject: Using Turtlescript with Year 4',
  'Message-ID: <abc123@example.com>',
  'Date: Mon, 30 Nov 2026 10:00:00 +0000',
  'Authentication-Results: mx.cloudflare.net; dkim=pass header.d=example.com; spf=pass; dmarc=pass',
  'X-Something-Else: dropped',
  'MIME-Version: 1.0',
  'Content-Type: multipart/mixed; boundary="b"',
  '',
  '--b',
  'Content-Type: text/plain; charset=utf-8',
  '',
  'Hi, can my class use it on iPads?',
  '--b',
  'Content-Type: application/pdf',
  'Content-Disposition: attachment; filename="plan.pdf"',
  'Content-Transfer-Encoding: base64',
  '',
  'JVBERi0xLjQK',
  '--b--',
  ''
].join('\r\n');

test('maps a parsed message to the stored record', async () => {
  const email = await PostalMime.parse(raw);
  const record = toPayload(email, {
    envelopeFrom: 'Bounce@Example.com', envelopeTo: 'Hello@Turtlescript.fun', rawSize: raw.length, receivedAt: '2026-11-30T10:00:01Z'
  });

  assert.equal(record.envelopeTo, 'hello@turtlescript.fun');
  assert.deepEqual(record.from, { address: 'sam@example.com', name: 'Sam Teacher' });
  assert.equal(record.subject, 'Using Turtlescript with Year 4');
  assert.match(record.text, /iPads/);
  assert.equal(record.truncated, false);
  assert.deepEqual(record.attachments, [{ filename: 'plan.pdf', mimeType: 'application/pdf', size: 9 }]);
  assert.deepEqual(record.headers.map((entry) => entry.name), ['authentication-results']);
  assert.equal(record.authentication, 'pass');
  assert.equal(record.automated, false);
});

test('flags failed DMARC and automated mail', async () => {
  const email = await PostalMime.parse([
    'From: news@example.com',
    'Subject: Our newsletter',
    'Authentication-Results: mx.cloudflare.net; dmarc=fail',
    'List-Unsubscribe: <mailto:off@example.com>',
    '',
    'Hello'
  ].join('\r\n'));
  const record = toPayload(email, { envelopeFrom: 'news@example.com', envelopeTo: 'hello@turtlescript.fun', rawSize: 100 });
  assert.equal(record.authentication, 'fail');
  assert.equal(record.automated, true);
});

test('clips very long bodies and flags them', async () => {
  const email = await PostalMime.parse(`From: a@b.com\r\nSubject: long\r\n\r\n${'x'.repeat(60_000)}`);
  const record = toPayload(email, { envelopeFrom: 'a@b.com', envelopeTo: 'hello@turtlescript.fun', rawSize: 60_100 });
  assert.equal(record.text.length, 50_000);
  assert.equal(record.truncated, true);
});
