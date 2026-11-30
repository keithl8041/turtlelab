// Keeps received messages in Workers KV and serves the small, token-protected API that the
// scheduled check-in (.claude/skills/inbox/SKILL.md) uses to read them, file them and email the owner.

export const STATUSES = ['new', 'needs-owner', 'done', 'ignored'];

// Messages are deleted automatically after six months (the privacy page says so).
const RETENTION_SECONDS = 183 * 24 * 60 * 60;
const MAX_NOTE = 1000;
const MAX_DIGEST_SUBJECT = 120;
const MAX_DIGEST_TEXT = 20_000;
const MAX_DIGESTS_PER_DAY = 3;

const json = (status, body) => new Response(JSON.stringify(body, null, 2), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

// Compares in time that doesn't depend on where the strings first differ.
function sameSecret(given, expected) {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let difference = a.length ^ b.length;
  for (let index = 0; index < b.length; index += 1) {
    difference |= (a[index] ?? 0) ^ b[index];
  }
  return difference === 0;
}

// The small summary kept in KV metadata (1 KB limit), so listing doesn't need to read every message.
function summarise(record) {
  return {
    status: record.status,
    receivedAt: record.receivedAt,
    from: (record.from?.address ?? record.envelopeFrom ?? '').slice(0, 200),
    subject: (record.subject ?? '').slice(0, 100),
    automated: Boolean(record.automated),
    authentication: record.authentication ?? 'unknown'
  };
}

async function save(kv, record) {
  await kv.put(`msg:${record.id}`, JSON.stringify(record), { expiration: record.expiresAt, metadata: summarise(record) });
}

export async function storeMessage(kv, payload, { now = Date.now(), random = crypto.randomUUID() } = {}) {
  // A zero-padded millisecond timestamp first, so KV's sorted listing is oldest first.
  const id = `${String(now).padStart(13, '0')}-${random.replace(/-/g, '').slice(0, 10)}`;
  const record = {
    ...payload,
    id,
    status: 'new',
    note: null,
    updatedAt: null,
    expiresAt: Math.floor(now / 1000) + RETENTION_SECONDS
  };
  await save(kv, record);
  return id;
}

export async function listMessages(kv, status) {
  const counts = Object.fromEntries(STATUSES.map((name) => [name, 0]));
  const messages = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: 'msg:', cursor });
    for (const key of page.keys) {
      const summary = { id: key.name.slice('msg:'.length), ...key.metadata };
      counts[summary.status] = (counts[summary.status] ?? 0) + 1;
      if (!status || summary.status === status) messages.push(summary);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return { counts, messages };
}

async function updateStatus(kv, id, body) {
  const record = await kv.get(`msg:${id}`, 'json');
  if (!record) return json(404, { error: 'No message with that id.' });
  if (!STATUSES.includes(body?.status)) return json(400, { error: `status must be one of ${STATUSES.join(', ')}.` });

  record.status = body.status;
  record.note = typeof body.note === 'string' ? body.note.slice(0, MAX_NOTE) : record.note;
  record.updatedAt = new Date().toISOString();
  await save(kv, record);
  return json(200, { id, status: record.status, note: record.note });
}

// At most a few digests a day, so a leaked token can't be used to flood the owner's inbox.
async function sendOwnerDigest(kv, body, sendDigest) {
  const subject = typeof body?.subject === 'string' ? body.subject.trim().slice(0, MAX_DIGEST_SUBJECT) : '';
  const text = typeof body?.text === 'string' ? body.text.trim().slice(0, MAX_DIGEST_TEXT) : '';
  if (!subject || !text) return json(400, { error: 'subject and text are required.' });

  const counterKey = `digests:${new Date().toISOString().slice(0, 10)}`;
  const sentToday = Number(await kv.get(counterKey)) || 0;
  if (sentToday >= MAX_DIGESTS_PER_DAY) return json(429, { error: 'Daily digest limit reached.' });

  await sendDigest(subject, text);
  await kv.put(counterKey, String(sentToday + 1), { expirationTtl: 2 * 24 * 60 * 60 });
  return json(202, { sent: true });
}

export async function handleApi(request, env, { sendDigest }) {
  if (!env.INBOX_TOKEN) return json(503, { error: 'Inbox API is not configured.' });
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!sameSecret(token, env.INBOX_TOKEN)) return json(401, { error: 'Unauthorised.' });

  const url = new URL(request.url);
  const messageMatch = url.pathname.match(/^\/api\/messages\/([\w-]+)(\/status)?$/);

  try {
    if (request.method === 'GET' && url.pathname === '/api/messages') {
      return json(200, await listMessages(env.INBOX, url.searchParams.get('status')));
    }
    if (request.method === 'GET' && messageMatch && !messageMatch[2]) {
      const record = await env.INBOX.get(`msg:${messageMatch[1]}`, 'json');
      return record ? json(200, record) : json(404, { error: 'No message with that id.' });
    }
    if (request.method === 'POST' && messageMatch?.[2]) {
      return await updateStatus(env.INBOX, messageMatch[1], await request.json().catch(() => null));
    }
    if (request.method === 'POST' && url.pathname === '/api/notify') {
      return await sendOwnerDigest(env.INBOX, await request.json().catch(() => null), sendDigest);
    }
  } catch (error) {
    console.error('inbox api error', String(error));
    return json(500, { error: 'Something went wrong.' });
  }
  return json(404, { error: 'Not found.' });
}
