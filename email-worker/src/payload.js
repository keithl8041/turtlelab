// Turns a postal-mime parse into the JSON record kept in KV. Pure, so it can be unit tested in Node.
// Email content is untrusted input: it is stored and shown to the check-in agent as data, never obeyed.
// Adapted from the holidaycamps email worker.

const MAX_TEXT = 50_000;
const MAX_HTML = 100_000;

// Headers that help judge whether a message is genuine (SPF/DKIM/DMARC results) or automated.
const KEPT_HEADERS = new Set([
  'authentication-results', 'arc-authentication-results', 'received-spf',
  'auto-submitted', 'precedence', 'list-id', 'list-unsubscribe', 'x-autoreply', 'x-auto-response-suppress'
]);

function addresses(list) {
  return (list ?? []).flatMap((entry) => (entry.group ? entry.group : [entry]))
    .filter((entry) => entry.address)
    .map((entry) => ({ address: entry.address.toLowerCase(), name: entry.name || null }));
}

function clip(value, max) {
  if (!value) return { value: null, truncated: false };
  return value.length > max ? { value: value.slice(0, max), truncated: true } : { value, truncated: false };
}

function header(headers, name) {
  return headers.find((entry) => entry.name === name)?.value ?? '';
}

// "pass" or "fail" from the DMARC result Cloudflare adds, otherwise "unknown".
export function dmarcResult(headers) {
  const match = header(headers, 'authentication-results').match(/\bdmarc=(\w+)/i);
  if (!match) return 'unknown';
  return match[1].toLowerCase() === 'pass' ? 'pass' : 'fail';
}

export function isAutomated(headers) {
  const autoSubmitted = header(headers, 'auto-submitted').toLowerCase();
  const precedence = header(headers, 'precedence').toLowerCase();
  return (autoSubmitted !== '' && autoSubmitted !== 'no')
    || ['bulk', 'list', 'junk', 'auto_reply'].includes(precedence)
    || headers.some((entry) => ['list-id', 'list-unsubscribe', 'x-autoreply'].includes(entry.name));
}

/**
 * @param {import('postal-mime').Email} email  parsed message
 * @param {{ envelopeFrom: string, envelopeTo: string, rawSize: number, receivedAt?: string }} envelope
 */
export function toPayload(email, envelope) {
  const text = clip(email.text, MAX_TEXT);
  const html = clip(email.html, MAX_HTML);
  const from = addresses(email.from ? [email.from] : [])[0] ?? null;
  const headers = (email.headers ?? [])
    .filter((entry) => KEPT_HEADERS.has(entry.key))
    .map((entry) => ({ name: entry.key, value: entry.value.slice(0, 2000) }));

  return {
    receivedAt: envelope.receivedAt ?? new Date().toISOString(),
    envelopeFrom: envelope.envelopeFrom?.toLowerCase() ?? null,
    envelopeTo: envelope.envelopeTo?.toLowerCase() ?? null,
    rawSize: envelope.rawSize ?? null,
    messageId: email.messageId ?? null,
    inReplyTo: email.inReplyTo ?? null,
    date: email.date ?? null,
    subject: email.subject ?? null,
    from,
    replyTo: addresses(email.replyTo),
    to: addresses(email.to),
    cc: addresses(email.cc),
    text: text.value,
    html: html.value,
    truncated: text.truncated || html.truncated,
    // Attachment content stays in the backup copy; the check-in only needs to know what was attached.
    attachments: (email.attachments ?? []).map((attachment) => ({
      filename: attachment.filename ?? null,
      mimeType: attachment.mimeType,
      size: typeof attachment.content === 'string' ? attachment.content.length : (attachment.content?.byteLength ?? null)
    })),
    authentication: dmarcResult(headers),
    automated: isAutomated(headers),
    headers
  };
}
