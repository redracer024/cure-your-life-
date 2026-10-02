/**
 * AI analyzer adversarial / negative coverage.
 *
 * REQUEST: missing/oversized/mistyped fields, invalid enums, malformed JSON,
 *          payloads past the body limit, wrong content type.
 * RESPONSE: invalid JSON, missing fields, wrong types, unexpected arrays,
 *           absurdly long output, unknown extra fields.
 * SECURITY: unauthenticated access, non-premium access, dev premium bypass
 *           unavailable when NODE_ENV is not development.
 *
 * This is focused regression coverage, not penetration testing.
 */
process.env.NODE_ENV = 'production';
process.env.STRIPE_SECRET_KEY = 'sk_test_mock';
process.env.SUPABASE_URL = 'https://mock.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role';
process.env.GEMINI_API_KEY = 'mock-gemini-key';
process.env.DEV_PREMIUM = 'true'; // must be ignored outside development
process.env.PORT = '0';
process.env.APP_URL = 'http://127.0.0.1:3000';

import {
  validateAnalysisRequest,
  validateAnalysisResponse,
  ANALYSIS_REQUEST_LIMITS,
} from '../src/lib/server/analyzeSymptomValidation';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed++;
    return;
  }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

// --- REQUEST validation -----------------------------------------------------
console.log('REQUEST validation');
{
  const missing = validateAnalysisRequest({});
  assert('1. missing symptom rejected', !missing.ok);

  const numberSymptom = validateAnalysisRequest({ symptom: 42 });
  assert('2. number instead of string rejected', !numberSymptom.ok);

  const objectSymptom = validateAnalysisRequest({ symptom: { text: 'x' } });
  assert('3. object instead of string rejected', !objectSymptom.ok);

  const arraySymptom = validateAnalysisRequest({ symptom: ['x'] });
  assert('4. array instead of string rejected', !arraySymptom.ok);

  const blankSymptom = validateAnalysisRequest({ symptom: '   ' });
  assert('5. whitespace-only symptom rejected', !blankSymptom.ok);

  const oversizedSymptom = validateAnalysisRequest({ symptom: 'a'.repeat(ANALYSIS_REQUEST_LIMITS.symptomMaxLength + 1) });
  assert('6. oversized symptom rejected', !oversizedSymptom.ok);

  const oversizedHabits = validateAnalysisRequest({ symptom: 'ok', habits: 'h'.repeat(ANALYSIS_REQUEST_LIMITS.habitsMaxLength + 1) });
  assert('7. oversized optional context rejected', !oversizedHabits.ok);

  const habitsObject = validateAnalysisRequest({ symptom: 'ok', habits: { nested: { deep: true } } });
  assert('8. object habits rejected', !habitsObject.ok);

  const badSource = validateAnalysisRequest({ symptom: 'ok', source: 'pigeon' });
  assert('9. invalid source enum rejected', !badSource.ok);

  const badVersion = validateAnalysisRequest({ symptom: 'ok', analysisContractVersion: 'v99' });
  assert('10. unsupported contract version rejected', !badVersion.ok);

  const badIncluded = validateAnalysisRequest({ symptom: 'ok', includedFields: ['password'] });
  assert('11. unknown includedFields entries rejected', !badIncluded.ok);

  const includedObject = validateAnalysisRequest({ symptom: 'ok', includedFields: 'physicalSymptom' });
  assert('12. includedFields must be an array', !includedObject.ok);

  const okCase = validateAnalysisRequest({ symptom: '  headache  ', habits: '  poor sleep ', source: 'journal' });
  assert(
    '13. valid request accepted and trimmed',
    okCase.ok && okCase.value.symptom === 'headache' && okCase.value.habits === 'poor sleep' && okCase.value.source === 'journal',
  );

  const bodyArray = validateAnalysisRequest(['symptom']);
  assert('14. JSON array body rejected', !bodyArray.ok);
}

// --- RESPONSE validation ----------------------------------------------------
console.log('RESPONSE validation');
{
  const invalidJson = validateAnalysisResponse('{not json');
  assert('15. invalid JSON rejected', !invalidJson.ok);

  const notObject = validateAnalysisResponse('"just a string"');
  assert('16. non-object output rejected', !notObject.ok);

  const missingFields = validateAnalysisResponse(JSON.stringify({ analysisContractVersion: 'bodysignal-analysis-v2' }));
  assert('17. missing required fields rejected', !missingFields.ok);

  const wrongTypes = validateAnalysisResponse(
    JSON.stringify({
      analysisContractVersion: 'bodysignal-analysis-v2',
      medical: { possibleMedicalContext: 5, redFlags: 'not an array', whenToSeekCare: true, uncertainty: {} },
    }),
  );
  assert('18. wrong field types rejected', !wrongTypes.ok);

  const badContract = validateAnalysisResponse(
    JSON.stringify({ analysisContractVersion: 'evil-v1', medical: {} }),
  );
  assert('19. unsupported response contract version rejected', !badContract.ok);

  const validModelOutput = {
    analysisContractVersion: 'bodysignal-analysis-v2',
    medical: {
      possibleMedicalContext: 'Some context.',
      redFlags: ['Severe sudden pain.'],
      whenToSeekCare: 'Seek care if severe.',
      uncertainty: 'Cause is unknown.',
    },
    mindBody: {
      evidenceLevel: 'plausible/indirect',
      possibleContributors: ['Stress may amplify symptoms.'],
      symptomAmplifiers: ['Poor sleep.'],
      behavioralFactors: ['Caffeine.'],
      noKnownEmotionalCause: true,
    },
    reflection: {
      somaticQuestions: ['When is it worse?'],
      relationshipQuestions: ['What changed?'],
      behavioralQuestions: ['What helps?'],
      optionalPractices: ['Slow breathing if comfortable.'],
    },
    traditional: {
      framework: 'not included',
      proposedMeaningOrCause: 'Not included.',
      attribution: 'Not included.',
      evidenceStatus: 'not included',
    },
    claimBoundaries: ['This does not establish a cause.'],
    emotionalRoot: 'Summary.',
    physiologicalDescription: 'Description.',
    sarcasticReview: 'Witty line.',
    mindfulnessPrompts: ['Notice.'],
    practicalTips: ['Rest.'],
  };

  const ok = validateAnalysisResponse(JSON.stringify(validModelOutput));
  assert('20. well-formed output accepted', ok.ok);

  const badEvidence = validateAnalysisResponse(
    JSON.stringify({ ...validModelOutput, mindBody: { ...validModelOutput.mindBody, evidenceLevel: 'definitely-caused-by-emotions' } }),
  );
  assert('21. invalid evidenceLevel enum rejected', !badEvidence.ok);

  const badTraditional = validateAnalysisResponse(
    JSON.stringify({ ...validModelOutput, traditional: { ...validModelOutput.traditional, evidenceStatus: 'proven' } }),
  );
  assert('22. invalid traditional evidenceStatus rejected', !badTraditional.ok);

  const arrayWhereString = validateAnalysisResponse(
    JSON.stringify({ ...validModelOutput, emotionalRoot: ['a', 'b'] }),
  );
  assert('23. array where a string is required rejected', !arrayWhereString.ok);

  const tooManyItems = validateAnalysisResponse(
    JSON.stringify({
      ...validModelOutput,
      medical: { ...validModelOutput.medical, redFlags: new Array(50).fill('x') },
    }),
  );
  assert('24. unexpectedly large arrays rejected', !tooManyItems.ok);

  const absurdlyLong = validateAnalysisResponse(
    JSON.stringify({
      ...validModelOutput,
      emotionalRoot: 'e'.repeat(200_000),
    }),
  );
  assert(
    '25. absurdly long text is capped, not passed through',
    absurdlyLong.ok &&
      absurdlyLong.value.emotionalRoot.length <= 4000 &&
      absurdlyLong.value.emotionalRoot.length > 0,
    absurdlyLong.ok === true ? `length=${absurdlyLong.value.emotionalRoot.length}` : absurdlyLong.error,
  );

  const extras = validateAnalysisResponse(
    JSON.stringify({ ...validModelOutput, hiddenDiagnosis: 'you have X', __proto__: { polluted: true } }),
  );
  assert(
    '26. unknown extra fields are dropped at the boundary',
    extras.ok && !('hiddenDiagnosis' in extras.value),
  );

  const nonStringArrayItem = validateAnalysisResponse(
    JSON.stringify({ ...validModelOutput, practicalTips: ['ok', { tip: 'bad' }] }),
  );
  assert('27. non-string array items rejected', !nonStringArrayItem.ok);
}

// --- HTTP + security --------------------------------------------------------
console.log('HTTP + security');
{
  const { app, setSupabaseAdminClient, setGeminiClient, setStripeClient, resetRateLimiters } = await import('../server.ts');

  let modelOutput: string = JSON.stringify({ ok: true });
  const mockGemini = {
    models: {
      generateContent: async () => ({ text: modelOutput }),
    },
  };
  setGeminiClient(mockGemini as never);

  let subscriptionRow: Record<string, unknown> | null = {
    id: 'sub_mock',
    user_id: 'user-123',
    status: 'active',
    source: 'stripe',
    stripe_customer_id: 'cus_mock',
    stripe_subscription_id: 'sub_mock',
    current_period_end: new Date(Date.now() + 86400000).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const mockSupabase = {
    auth: {
      getUser: (token: string) =>
        token === 'valid-token'
          ? { data: { user: { id: 'user-123', email: 'test@example.com' } }, error: null }
          : { data: { user: null }, error: null },
      admin: { deleteUser: async () => ({ error: null }) },
    },
    from: (table: string) => {
      const builder: Record<string, unknown> = {};
      const chain = () => builder;
      for (const method of ['select', 'eq', 'is', 'order', 'limit', 'update', 'insert', 'delete', 'upsert', 'neq', 'gt', 'in']) {
        builder[method] = method === 'upsert' ? () => ({ error: null }) : chain;
      }
      builder.maybeSingle = () => ({ data: table === 'subscriptions' ? subscriptionRow : null, error: null });
      builder.single = () => ({ data: table === 'subscriptions' ? subscriptionRow : null, error: null });
      return builder;
    },
  };
  setSupabaseAdminClient(mockSupabase as never);
  setStripeClient(null);

  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  resetRateLimiters();

  const post = (body: unknown, opts: { token?: string; raw?: string; contentType?: string } = {}) =>
    fetch(`${base}/api/analyze-symptom`, {
      method: 'POST',
      headers: {
        'Content-Type': opts.contentType ?? 'application/json',
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.raw ?? JSON.stringify(body),
    });

  // Unauthenticated: DEV_PREMIUM must not grant access in production.
  const unauth = await post({ symptom: 'headache' });
  const unauthBody = await unauth.json();
  assert('28. unauthenticated request denied', unauth.status === 402 || unauth.status === 401, `status=${unauth.status}`);
  assert('29. dev premium bypass unavailable in production', unauthBody.devMode !== true && unauthBody.premium?.devMode !== true);

  // Non-premium authenticated user.
  subscriptionRow = null;
  const nonPremium = await post({ symptom: 'headache' }, { token: 'valid-token' });
  assert('30. non-premium path denied', nonPremium.status === 402, `status=${nonPremium.status}`);

  // Premium user, malformed request shapes.
  subscriptionRow = {
    id: 'sub_mock', user_id: 'user-123', status: 'active', source: 'stripe',
    stripe_customer_id: 'cus_mock', stripe_subscription_id: 'sub_mock',
    current_period_end: new Date(Date.now() + 86400000).toISOString(),
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  resetRateLimiters();

  const missingSymptom = await post({}, { token: 'valid-token' });
  assert('31. missing symptom -> 400', missingSymptom.status === 400, `status=${missingSymptom.status}`);

  const numberSymptom = await post({ symptom: 123 }, { token: 'valid-token' });
  assert('32. number symptom -> 400', numberSymptom.status === 400, `status=${numberSymptom.status}`);

  const objectSymptom = await post({ symptom: { a: 1 } }, { token: 'valid-token' });
  assert('33. object symptom -> 400', objectSymptom.status === 400, `status=${objectSymptom.status}`);

  const oversized = await post({ symptom: 'a'.repeat(ANALYSIS_REQUEST_LIMITS.symptomMaxLength + 1) }, { token: 'valid-token' });
  assert('34. oversized symptom -> 400', oversized.status === 400, `status=${oversized.status}`);

  const badEnum = await post({ symptom: 'ok', source: 'carrier-pigeon' }, { token: 'valid-token' });
  assert('35. invalid enum -> 400', badEnum.status === 400, `status=${badEnum.status}`);

  const malformedJson = await post(null, { token: 'valid-token', raw: '{broken json', contentType: 'application/json' });
  assert('36. malformed JSON -> 400', malformedJson.status === 400, `status=${malformedJson.status}`);

  const wrongContentType = await post(null, { token: 'valid-token', raw: 'symptom=x', contentType: 'application/x-www-form-urlencoded' });
  assert('37. wrong content type -> 415', wrongContentType.status === 415, `status=${wrongContentType.status}`);

  const hugePayload = await post({ symptom: 'x'.repeat(200_000) }, { token: 'valid-token' });
  assert('38. body over the limit -> 413', hugePayload.status === 413, `status=${hugePayload.status}`);

  // Response boundary at the HTTP level.
  modelOutput = '{definitely not json';
  resetRateLimiters();
  const badModel = await post({ symptom: 'headache' }, { token: 'valid-token' });
  assert('39. invalid model JSON -> safe 502', badModel.status === 502, `status=${badModel.status}`);

  modelOutput = JSON.stringify({ analysisContractVersion: 'bodysignal-analysis-v2', medical: { possibleMedicalContext: 1 } });
  resetRateLimiters();
  const partialModel = await post({ symptom: 'headache' }, { token: 'valid-token' });
  assert('40. partial model output -> safe 502', partialModel.status === 502, `status=${partialModel.status}`);

  const goodOutput = {
    analysisContractVersion: 'bodysignal-analysis-v2',
    medical: {
      possibleMedicalContext: 'Some context.', redFlags: ['Severe sudden pain.'],
      whenToSeekCare: 'Seek care if severe.', uncertainty: 'Cause is unknown.',
    },
    mindBody: {
      evidenceLevel: 'plausible/indirect', possibleContributors: ['Stress may amplify symptoms.'],
      symptomAmplifiers: ['Poor sleep.'], behavioralFactors: ['Caffeine.'], noKnownEmotionalCause: true,
    },
    reflection: {
      somaticQuestions: ['When is it worse?'], relationshipQuestions: ['What changed?'],
      behavioralQuestions: ['What helps?'], optionalPractices: ['Slow breathing if comfortable.'],
    },
    traditional: {
      framework: 'not included', proposedMeaningOrCause: 'Not included.',
      attribution: 'Not included.', evidenceStatus: 'not included',
    },
    claimBoundaries: ['This does not establish a cause.'],
    emotionalRoot: 'Summary.', physiologicalDescription: 'Description.',
    sarcasticReview: 'Witty line.', mindfulnessPrompts: ['Notice.'], practicalTips: ['Rest.'],
    hiddenField: 'should never reach the UI',
  };
  modelOutput = JSON.stringify(goodOutput);
  resetRateLimiters();
  const good = await post({ symptom: 'headache' }, { token: 'valid-token' });
  const goodBody = await good.json();
  assert('41. valid model output -> 200', good.status === 200, `status=${good.status}`);
  assert('42. unknown model fields stripped', good.status === 200 && !('hiddenField' in goodBody));
  assert('43. validated shape reaches the UI', good.status === 200 && goodBody.medical?.redFlags?.[0] === 'Severe sudden pain.');

  server.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
