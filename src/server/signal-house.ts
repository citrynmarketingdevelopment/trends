export function simulatedDelivery() {
  if (process.env.SIGN_IN_SIMULATED !== '1') return false;
  const origin = new URL(process.env.APP_ORIGIN || '');
  if (!['local', 'staging'].includes(process.env.APP_ENV || '') ||
      !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
    throw new Error('Simulated delivery requires loopback staging');
  }
  return true;
}

// A definite refusal can be recorded. An interrupted or unrecognized response needs reconciliation.
export class SmsRefused extends Error {
  constructor(readonly messageId: string | null) { super('Signal House refused the message'); }
}

export class SmsNotQueued extends Error {}

export function signalHouseSender() {
  const simulated = simulatedDelivery();
  const endpoint = simulated ? 'http://127.0.0.1:43317/message/sms' : 'https://v2.signalhouse.io/message/sms';
  const apiKey = simulated ? 'simulation' : process.env.SIGNAL_HOUSE_API_KEY;
  const sender = simulated ? '16615550100' : process.env.SIGNAL_HOUSE_FROM?.replace(/^\+/, '');
  if (!apiKey || !sender || !/^[1-9]\d{7,14}$/.test(sender)) throw new Error('Configure the Signal House sender and API key');

  return async (to: string, messageBody: string, requestKey: string): Promise<string> => {
    const recipient = to.replace(/^\+/, '');
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'Idempotency-Key': requestKey },
      body: JSON.stringify({senderPhoneNumber:sender, recipientPhoneNumber:[recipient], messageBody, enableShortlink:false}),
    });
    if ([400, 401, 403, 422, 429].includes(response.status)) throw new SmsNotQueued('Signal House rejected the request');
    if (!response.ok) throw new Error('Unknown Signal House submission outcome');
    // An invalid response can echo the SMS body. Keep it out of worker errors.
    const result = await response.json().catch(() => null);
    if (!result || typeof result !== 'object') throw new Error('Unknown Signal House submission outcome');
    const message = result.insertedMessages?.[0];
    if (result.enqueuedCount === 0 || message?.status === 'FAILED' ||
        result.dncBlockedNumbers?.length || result.filteredNumbers?.length) {
      throw new SmsRefused(typeof message?._id === 'string' ? message._id : null);
    }
    if (result.insertedMessages?.length !== 1 || message?.status !== 'ENQUEUED' ||
        message.recipientPhoneNumber !== recipient || typeof message._id !== 'string' || !message._id) {
      throw new Error('Unknown Signal House submission outcome');
    }
    return message._id;
  };
}
