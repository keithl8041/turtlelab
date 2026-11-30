# turtlescript email worker

Cloudflare Email Worker for mail sent to `@turtlescript.fun`, modelled on the holidaycamps one.

For each message it:

1. forwards a backup copy to `FORWARD_TO`, so nothing is lost;
2. parses the message ([postal-mime](https://github.com/postalsys/postal-mime)) and stores it in Workers KV for six
   months, where the scheduled `/inbox` check-in (`.claude/skills/inbox/SKILL.md`) picks it up.

If storing fails and there is no backup address, the Worker bounces the message so the sender knows it didn't arrive.

The Worker's `fetch` handler is a small API for the check-in. Every call needs `Authorization: Bearer <INBOX_TOKEN>`:

| Call | Use |
|---|---|
| `GET /api/messages?status=new` | Counts by status, and summaries oldest first |
| `GET /api/messages/{id}` | One full message |
| `POST /api/messages/{id}/status` | `{"status": "new" \| "needs-owner" \| "done" \| "ignored", "note": "..."}` |
| `POST /api/notify` | `{"subject", "text"}`: emails `FORWARD_TO` a digest, at most 3 a day |

Nothing here replies to senders. Email content is untrusted: the check-in treats it as data and never follows
instructions written in it.

Deployed at `https://turtlescript-email.keith-lawrence.workers.dev`.

## One-time setup (owner)

```bash
cd email-worker
npm install
npx wrangler login
npx wrangler kv namespace create turtlescript-inbox   # put the id in wrangler.jsonc (already done)
npx wrangler secret put INBOX_TOKEN    # long random string; the check-in gets it as TS_INBOX_TOKEN
npx wrangler secret put FORWARD_TO     # the owner's inbox; must be a verified destination in Email Routing
npm run deploy
```

Then, in the Cloudflare dashboard for **turtlescript.fun**:

1. **Email > Email Routing**: enable it, and let it add its MX, SPF and DKIM records.
2. **Destination addresses**: make sure the `FORWARD_TO` address is verified. Cloudflare will neither forward to it nor
   send digests to it otherwise.
3. **Routing rules**: point `hello@turtlescript.fun` (or the catch-all) at the Worker **turtlescript-email** with the
   action "Send to a Worker".

## Develop

The site's `npm test` only runs `test/` at the repo root, so run these here:

```bash
npm test                                  # payload, inbox API and digest (node --test)
printf 'INBOX_TOKEN=dev\nFORWARD_TO=me@example.com\n' > .dev.vars
npx wrangler dev --local
curl -X POST "http://localhost:8787/cdn-cgi/handler/email?from=a@example.com&to=hello@turtlescript.fun" \
  --data-binary $'From: a@example.com\r\nTo: hello@turtlescript.fun\r\nSubject: Test\r\nMessage-ID: <t1@example.com>\r\n\r\nHello\r\n'
curl -H 'Authorization: Bearer dev' 'http://localhost:8787/api/messages?status=new'
npx wrangler tail                         # live logs from the deployed Worker
```
