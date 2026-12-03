// A loopback-only test double for the two provider endpoints. The operator inbox is outside the web root.
import 'dotenv/config';
import http from 'node:http';
import { randomUUID, createHash } from 'node:crypto';
import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

if (!['local','staging'].includes(process.env.APP_ENV) || process.env.SIGN_IN_SIMULATED !== '1') {
  throw new Error('Enable simulated delivery in local staging');
}
const inbox = '.runtime/sign-in-inbox';
await mkdir(inbox, { recursive:true, mode:0o700 });
const trackerInbox = '.runtime/tracker-inbox';
await mkdir(trackerInbox, { recursive:true, mode:0o700 });
async function deliver(to, message) {
  const key = createHash('sha256').update(to).digest('hex');
  await writeFile(join(inbox, key + '.json'), JSON.stringify(message), { mode:0o600 });
}
const server = http.createServer(async (req,res) => {
  let body = '';
  function respond(status, data) {
    res.writeHead(status, {'Content-Type':'application/json'});
    res.end(JSON.stringify(data));
  }
  try {
    if (req.method !== 'POST') return respond(404, {});
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 8192) return respond(413, {});
    }
    if (req.url === '/message/sms') {
      if (req.headers.authorization !== 'Bearer simulation') return respond(403, {});
      const {senderPhoneNumber, recipientPhoneNumber, messageBody, enableShortlink} = JSON.parse(body);
      const key = String(req.headers['idempotency-key'] || '');
      const match = /^(staff|tracker)-([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.exec(key);
      if (!match || senderPhoneNumber !== '16615550100' || enableShortlink !== false ||
          !Array.isArray(recipientPhoneNumber) || recipientPhoneNumber.length !== 1 ||
          !/^1\d{3}55501\d{2}$/.test(recipientPhoneNumber[0]) || typeof messageBody !== 'string') return respond(422, {});
      const to = '+' + recipientPhoneNumber[0];
      const providerId = createHash('sha256').update(key).digest('hex').slice(0,24);
      if (match[1] === 'staff') {
        const code = messageBody.match(/\b\d{6}\b/)?.[0];
        if (!code) return respond(422, {});
        await deliver(to, {code, body:messageBody, providerId, to});
      } else {
        const file = join(trackerInbox, match[2]+'.json');
        const temp = join(trackerInbox, randomUUID()+'.tmp');
        const content = JSON.stringify({id:match[2], to, body:messageBody, providerId});
        try {
          await writeFile(temp, content, {mode:0o600,flag:'wx'});
          try { await link(temp,file); } catch (error) {
            if (error.code !== 'EEXIST' || await readFile(file,'utf8') !== content) throw error;
          }
        } finally { await rm(temp,{force:true}); }
      }
      return respond(201, {enqueuedCount:1, insertedMessages:[{_id:providerId, status:'ENQUEUED',
        recipientPhoneNumber:recipientPhoneNumber[0]}]});
    }
    if (req.url === '/email' && req.headers['x-postmark-server-token'] === 'simulation') {
      const data = JSON.parse(body);
      if (!/^[a-z0-9._+-]+@example\.test$/i.test(data.To) || data.From !== 'staff@example.test') return respond(422, {});
      const code = data.TextBody.match(/\b\d{6}\b/)?.[0];
      if (!code) return respond(422, {});
      await deliver(data.To, { code, subject:data.Subject, body:data.TextBody });
      return respond(200, { MessageID:randomUUID(), ErrorCode:0 });
    }
    respond(404, {});
  } catch { respond(400, {}); }
});
server.listen(43317, '127.0.0.1');
