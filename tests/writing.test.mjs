import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const hooks = registerHooks({ resolve(specifier, context, next) {
  if (specifier === '../../../auth/session') return { url: 'data:text/javascript,export const client = () => globalThis.writingDb; export const verifiedIdentity = () => globalThis.writingIdentity;', shortCircuit: true };
  if (specifier === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
  if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.ts')) return next(`${specifier}.ts`, context);
  return next(specifier, context);
} });
const { POST: generate } = await import('../app/api/writing/generate/route.ts');
const { POST: evaluate } = await import('../app/api/writing/evaluate/route.ts');
hooks.deregister();
process.env.GEMINI_API_KEY = 'test';
const exercise = { prompt: 'Write about the library.', suggestedVocabulary: ['図書館'] };
const feedback = { correctedSubmission: '図書館に行きます。', overallFeedback: 'Good.', grammarCorrections: [], naturalExpressions: [], vocabularyUsage: [], improvements: [] };
function setup(saveError = null, vocabulary = []) {
  globalThis.writingIdentity = { id: 'learner' };
  globalThis.savedResult = null;
  globalThis.writingDb = { from(table) { return {
    select() { return this; }, eq() { return this; }, abortSignal() { return this; }, order() { return this; },
    limit() { return { data: vocabulary, error: null }; },
    maybeSingle() { return { data: { setup: { proficiency: 'novice', preferences: { showFurigana: true, showGrammar: false, showVocabulary: true, showNaturalExpressions: true } } } }; },
    insert(row) { assert.equal(table, 'writing_practice_results'); globalThis.savedResult = row; return { error: saveError }; },
  }; } };
}
const req = body => new Request('http://localhost/api/writing', { method: 'POST', body: JSON.stringify(body) });
const provider = value => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] });

test('generation uses the current profile and saved vocabulary', async t => {
  setup(null, [{ vocabulary: { term: '図書館', reading: 'としょかん', gloss: 'library' } }]);
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const text = JSON.parse(options.body).contents[0].parts[0].text;
    assert.match(text, /N5/); assert.match(text, /図書館/); assert.match(text, /showGrammar\":false/);
    return provider(exercise);
  });
  const response = await generate(req({}));
  assert.equal(response.status, 200); assert.deepEqual((await response.json()).exercise, exercise);
});
test('evaluation persists validated feedback for the authenticated learner', async t => {
  setup(); t.mock.method(globalThis, 'fetch', async () => provider(feedback));
  const response = await evaluate(req({ exercise, submission: '図書館に行きます。' }));
  assert.equal(response.status, 200); assert.equal(globalThis.savedResult.user_id, 'learner'); assert.deepEqual(globalThis.savedResult.feedback, feedback);
});
test('rejects invalid provider output and reports storage failures', async t => {
  setup(); t.mock.method(globalThis, 'fetch', async () => provider({ wrong: true }));
  assert.equal((await generate(req({}))).status, 503);
  globalThis.fetch = async () => provider(feedback);
  setup({ code: 'failure' });
  const response = await evaluate(req({ exercise, submission: 'こんにちは' }));
  assert.equal(response.status, 503); assert.equal((await response.json()).error.code, 'writing_save_unavailable');
});
test('requires authentication and a nonempty submission', async () => {
  setup(); globalThis.writingIdentity = null;
  assert.equal((await generate(req({}))).status, 401);
  setup(); assert.equal((await evaluate(req({ exercise, submission: ' ' }))).status, 400);
});

test('uses the available Gemini model for prompt generation', async t => {
  setup();
  t.mock.method(globalThis, 'fetch', async url => url.includes('/gemini-3.5-flash-lite:')
    ? provider(exercise) : Response.json({ error: { status: 'NOT_FOUND' } }, { status: 404 }));
  const response = await generate(req({}));
  assert.equal(response.status, 200);
});

test('requests schema-constrained vocabulary strings from Gemini', async t => {
  setup();
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const schema = JSON.parse(options.body).generationConfig.responseFormat.text.schema;
    assert.equal(schema.properties.suggestedVocabulary.items.type, 'string');
    return provider(exercise);
  });
  assert.equal((await generate(req({}))).status, 200);
});
