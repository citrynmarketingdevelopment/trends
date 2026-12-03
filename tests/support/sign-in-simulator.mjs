// A loopback-only test double for the two provider endpoints. The operator inbox is outside the web root.
import 'dotenv/config';
import http from 'node:http';
import { randomInt, randomUUID, createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

if (!['local','staging'].includes(process.env.APP_ENV) || process.env.SIGN_IN_SIMULATED !== '1') {
  throw new Error('Enable simulated delivery in local staging');
}
const inbox = '.runtime/sign-in-inbox';
await mkdir(inbox, { recursive:true, mode:0o700 });
const pending = new Map();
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
    if (req.url === '/email' && req.headers['x-postmark-server-token'] === 'simulation') {
      const data = JSON.parse(body);
      if (!/^[a-z0-9._+-]+@example\.test$/i.test(data.To) || data.From !== 'staff@example.test') return respond(422, {});
      const code = data.TextBody.match(/\b\d{6}\b/)?.[0];
      if (!code) return respond(422, {});
      await deliver(data.To, { code, subject:data.Subject, body:data.TextBody });
      return respond(200, { MessageID:randomUUID(), ErrorCode:0 });
    }
    if (req.headers.authorization !== 'Basic ' + Buffer.from('staging:simulation').toString('base64')) return respond(403, {});
    const fields = new URLSearchParams(body);
    if (req.url === '/v2/Services/staging/Verifications') {
      const to = fields.get('To');
      if (!/^\+1\d{3}55501\d{2}$/.test(to) || fields.get('Channel') !== 'sms') return respond(400, {});
      const sid = 'VE' + randomUUID().replaceAll('-', '');
      const code = randomInt(1_000_000).toString().padStart(6, '0');
      pending.set(sid, {code, expires:Date.now()+600_000});
      await deliver(to, {code, locale:fields.get('Locale')});
      return respond(201, {sid, status:'pending'});
    }
    if (req.url === '/v2/Services/staging/VerificationCheck') {
      const sid = fields.get('VerificationSid');
      const record = pending.get(sid);
      if (!record || record.expires <= Date.now()) return respond(404, {});
      const ok = fields.get('Code') === record.code;
      if (ok) pending.delete(sid);
      return respond(200, {sid, status:ok ? 'approved' : 'pending'});
    }
    respond(404, {});
  } catch { respond(400, {}); }
});
server.listen(43317, '127.0.0.1');
