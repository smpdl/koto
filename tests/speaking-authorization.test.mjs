import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Run the route against mocked Supabase and ElevenLabs without a running Next.js server.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '../../../auth/session') {
      return { url: 'data:text/javascript,export const client = () => globalThis.speakingTestDb; export const verifiedIdentity = () => ({ id: "learner" });', shortCircuit: true };
    }
    if (specifier === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
    if (context.parentURL?.endsWith('.ts') && specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});
const { POST } = await import('../app/api/speaking/session/route.ts');
hooks.deregister();

process.env.ELEVENLABS_API_KEY = 'example-key';
process.env.ELEVENLABS_AGENT_ID = 'agent_example';

function mockDatabase({ vocabulary = [], vocabularyError, sessionError } = {}) {
  globalThis.speakingTestDb = {
    from(table) {
      return {
        select() { return this; },
        eq() { return this; }, abortSignal() { return this; },
        order() { return this; },
        limit() { return { data: vocabularyError ? null : vocabulary, error: vocabularyError }; },
        maybeSingle() {
          assert.equal(table, 'learning_setup');
          return { data: { setup: {
            proficiency: 'novice',
            preferences: { showFurigana: true, showGrammar: true, showVocabulary: true, showNaturalExpressions: true },
          } } };
        },
        insert() { assert.equal(table, 'production_practice_sessions'); return this; },
        single() {
          return { data: sessionError ? null : { id: 'session-id' }, error: sessionError };
        },
      };
    },
  };
}

function startSpeaking(mode = 'voice', savedTerms = []) {
  return POST(new Request('http://localhost/api/speaking/session', {
    method: 'POST', body: JSON.stringify({ mode, topic: 'restaurant', savedTerms }),
  }));
}

test('explains the missing Eleven Agents Write scope for voice and text sessions', async t => {
  mockDatabase();
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    detail: { status: 'missing_permissions', message: 'API key lacks convai_write permission.' },
  }, { status: 401 }));

  for (const mode of ['voice', 'text']) {
    const response = await startSpeaking(mode);
    assert.equal(response.status, 503);
    const { error } = await response.json();
    assert.equal(error.code, 'speaking_provider_permissions');
    assert.match(error.message, /Eleven Agents Write/);
  }
});

test('starts with browser vocabulary when hosted vocabulary is unavailable', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ token: 'voice-token', conversation_id: 'provider-id' }));

  for (const code of ['42703', '42501']) {
    mockDatabase({ vocabularyError: { code } });
    const response = await startSpeaking('voice', ['図書館']);
    assert.equal(response.status, 200, code);
    const { dynamicVariables } = await response.json();
    assert.equal(JSON.parse(dynamicVariables.koto_vocabulary)[0].term, '図書館');
  }
});

test('starts with saved vocabulary from the deployed schema without a mastery score', async t => {
  mockDatabase({ vocabulary: [{ vocabulary: { term: '注文', reading: 'ちゅうもん', gloss: 'order' } }] });
  t.mock.method(globalThis, 'fetch', async () => Response.json({ token: 'voice-token', conversation_id: 'provider-id' }));

  const response = await startSpeaking();
  assert.equal(response.status, 200);
  const { dynamicVariables } = await response.json();
  assert.deepEqual(JSON.parse(dynamicVariables.koto_vocabulary), [
    { term: '注文', reading: 'ちゅうもん', gloss: 'order', mastery: null },
  ]);
});

test('reports a missing speaking-session migration before returning a token', async t => {
  mockDatabase({ sessionError: { code: 'PGRST205' } });
  t.mock.method(globalThis, 'fetch', async () => Response.json({ token: 'voice-token', conversation_id: 'provider-id' }));

  const response = await startSpeaking();
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'speaking_storage_unconfigured');
});
