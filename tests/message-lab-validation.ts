import express from 'express';
import { registerMessageLabRoute, type MessageLabProviderRequest } from '../src/lib/server/messageLabRoute';
import { MESSAGE_LAB_CONTRACT_VERSION } from '../src/lib/relationships/messageLabContract';

let failed = 0;
const assert = (condition: unknown, label: string) => { if (!condition) { failed++; console.error(`FAIL ${label}`); } else console.log(`ok ${label}`); };
const analysis = {
  contractVersion: MESSAGE_LAB_CONTRACT_VERSION, summary: 'A supported communication cue appears in the wording.',
  observedCommunication: ['The text includes an explicit responsibility reversal.'], possibleInterpretations: ['This may shift the burden of responsibility.'],
  clearOrConstructive: [], communicationChallenges: [], attachmentOrActivationCues: [],
  pressureOrConflictCues: [{ id: 'blame-shifting', evidence: 'This is your fault', note: 'The wording assigns responsibility; it does not establish motive.' }],
  ambiguityOrContradictions: [], safetyContext: { present: false, note: '' }, cannotDetermine: ['Intent, history, and truth cannot be established from this message alone.'], rewriteOptions: [],
};

let premium = true;
let rateAllowed = true;
let rateCalls = 0;
let providerText = JSON.stringify(analysis);
let providerCalls: MessageLabProviderRequest[] = [];
const app = express();
app.use(express.json({ limit: '128kb' }));
registerMessageLabRoute(app, {
  getPremiumStatus: async () => ({ isPremium: premium, userId: premium ? 'route-test-owner' : null }),
  consumeRateLimit: () => { rateCalls++; return { allowed: rateAllowed, retryAfterSec: 30 }; },
  generateContent: async (input) => { providerCalls.push(input); return { text: providerText }; },
});
const server = app.listen(0, '127.0.0.1');
await new Promise<void>((resolve) => server.once('listening', resolve));
const address = server.address();
if (!address || typeof address === 'string') throw new Error('route integration listener unavailable');
const origin = `http://127.0.0.1:${address.port}`;
const post = (body: unknown, raw?: string) => fetch(`${origin}/api/message-lab`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw ?? JSON.stringify(body) });
try {
  const outgoing = await post({ direction: 'outgoing', message: 'I felt ignored when you did not reply.', rewriteMode: 'softer' });
  const outgoingBody = await outgoing.json();
  assert(outgoing.status === 200 && outgoingBody.contractVersion === MESSAGE_LAB_CONTRACT_VERSION, 'valid outgoing request reaches production route and validated response');
  assert(providerCalls.length === 1 && providerCalls[0].model === 'gemini-3.5-flash', 'mock provider boundary receives production prompt request');
  assert(providerCalls[0].contents.includes('I felt ignored when you did not reply.'), 'outgoing message is serialized into provider request');
  assert(outgoingBody.pressureOrConflictCues[0].id === 'blame-shifting', 'known cue survives response validation');

  const incoming = await post({ direction: 'incoming', message: 'If you leave, I will hurt you.' });
  const incomingBody = await incoming.json();
  assert(incoming.status === 200 && incomingBody.rewriteOptions.length === 0, 'valid incoming request returns no rewrites');
  assert(incomingBody.safetyContext.present === true, 'provider safety omission cannot suppress server-side threat context');

  assert((await post({ direction: 'outbound', message: 'hello' })).status === 400, 'invalid direction is rejected by actual route');
  assert((await post({ direction: 'incoming', message: 'x'.repeat(6001) })).status === 400, 'oversized message is rejected by actual route');
  assert((await post(null, '{broken-json')).status === 400, 'invalid request body is rejected by actual HTTP middleware');

  premium = false;
  const beforePremium = providerCalls.length;
  assert((await post({ direction: 'incoming', message: 'A valid message.' })).status === 402, 'non-premium request receives production premium response');
  assert(providerCalls.length === beforePremium, 'non-premium request never reaches provider');
  premium = true;

  rateAllowed = false;
  const rateResponse = await post({ direction: 'incoming', message: 'A valid message.' });
  assert(rateResponse.status === 429 && rateResponse.headers.get('retry-after') === '30', 'rate-limit denial and retry header are enforced at route boundary');
  rateAllowed = true;

  providerText = '{invalid provider json';
  assert((await post({ direction: 'incoming', message: 'A valid message.' })).status === 502, 'malformed provider JSON becomes safe 502');
  providerText = JSON.stringify({ ...analysis, pressureOrConflictCues: [{ id: 'invented-cue', evidence: 'text', note: 'invalid' }] });
  assert((await post({ direction: 'incoming', message: 'A valid message.' })).status === 502, 'unknown provider cue is rejected before UI response');

  const unsupported = await fetch(`${origin}/api/message-lab`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
  assert(unsupported.status === 415, 'production route requires JSON content type');
  console.log(failed === 0 ? 'Production Message Lab route integration: all passed' : `${failed} route assertions failed`);
} finally { server.close(); }
if (failed) process.exit(1);
