import { test } from 'node:test';
import assert from 'node:assert/strict';
import PostalMime from 'postal-mime';
import { buildTextEmail } from '../src/digest.js';

test('builds a message that parses back to the same subject and text', async () => {
  const raw = buildTextEmail({
    from: 'inbox@turtlescript.fun',
    fromName: 'Turtlescript inbox',
    to: 'owner@example.com',
    subject: 'Turtlescript inbox: 2 need you 🐢',
    text: 'Needs you:\n- #1 sam@example.com: asks about iPads\n'.repeat(5),
    date: new Date('2026-12-01T08:00:00Z'),
    messageId: 'fixed-id'
  });

  assert.match(raw, /^From: Turtlescript inbox <inbox@turtlescript\.fun>\r\n/);
  assert.match(raw, /\r\nMessage-ID: <fixed-id@turtlescript\.fun>\r\n/);
  assert.match(raw, /\r\nAuto-Submitted: auto-generated\r\n/);
  assert.ok(raw.split('\r\n').every((line) => line.length <= 998), 'no over-long lines');

  const parsed = await PostalMime.parse(raw);
  assert.equal(parsed.subject, 'Turtlescript inbox: 2 need you 🐢');
  assert.equal(parsed.from.address, 'inbox@turtlescript.fun');
  assert.equal(parsed.to[0].address, 'owner@example.com');
  assert.match(parsed.text, /asks about iPads/);
});

test('keeps line breaks out of the subject header', () => {
  const raw = buildTextEmail({ from: 'inbox@turtlescript.fun', to: 'o@example.com', subject: 'One\r\nBcc: x@example.com', text: 'Hi' });
  assert.doesNotMatch(raw, /\r\nBcc:/);
});
