// Cloudflare Email Worker for turtlescript.fun, modelled on the holidaycamps one.
// Email Routing sends each message here (routing rule action: "Send to a Worker"). The Worker:
//   1. forwards a backup copy to FORWARD_TO, so nothing is lost;
//   2. parses the message and keeps it in KV for the scheduled check-in (.claude/skills/inbox).
// Its fetch handler is the check-in's API (see inbox.js); the check-in can email FORWARD_TO a digest
// through the send_email binding, which Cloudflare only lets reach verified addresses.
// Nothing here replies to senders.

import PostalMime from 'postal-mime';
import { EmailMessage } from 'cloudflare:email';
import { toPayload } from './payload.js';
import { handleApi, storeMessage } from './inbox.js';
import { buildTextEmail } from './digest.js';

const DIGEST_FROM = 'inbox@turtlescript.fun';

export default {
  async email(message, env) {
    let backedUp = false;
    if (env.FORWARD_TO) {
      try {
        await message.forward(env.FORWARD_TO);
        backedUp = true;
      } catch (error) {
        console.error('backup forward failed', String(error));
      }
    }

    try {
      const email = await PostalMime.parse(message.raw);
      const payload = toPayload(email, { envelopeFrom: message.from, envelopeTo: message.to, rawSize: message.rawSize });
      const id = await storeMessage(env.INBOX, payload);
      console.log('stored', { id, to: payload.envelopeTo });
    } catch (error) {
      console.error('storing message failed', String(error));
      // With a backup copy the message is safe; without one, bounce so the sender knows it didn't arrive.
      if (!backedUp) message.setReject('Temporary problem receiving mail, please try again later');
    }
  },

  async fetch(request, env) {
    return handleApi(request, env, {
      async sendDigest(subject, text) {
        if (!env.FORWARD_TO) throw new Error('FORWARD_TO is not set');
        const raw = buildTextEmail({ from: DIGEST_FROM, fromName: 'Turtlescript inbox', to: env.FORWARD_TO, subject, text });
        await env.SEND_EMAIL.send(new EmailMessage(DIGEST_FROM, env.FORWARD_TO, raw));
      }
    });
  }
};
