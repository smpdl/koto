import { z } from 'zod';
import { client, verifiedIdentity } from '../../../auth/session';
import { readPracticeLearnerContext } from '../../../practice/learner-context';
import { speakingTopics, startSpeakingSchema } from '../../../practice/speaking';
import { speakingError } from '../response';

const voiceAuthorizationSchema = z.object({
  token: z.string().min(1),
  conversation_id: z.string().min(1),
});

const textAuthorizationSchema = z.object({
  signed_url: z.string().regex(/^wss:\/\//u),
  conversation_id: z.string().min(1).optional(),
});

const databaseErrorCode = z.object({ code: z.string().regex(/^(?:[0-9A-Z]{5}|PGRST\d{3})$/u) });

function reportDatabaseFailure(operation: string, error: unknown) {
  const cause = error instanceof Error ? error.cause ?? error : error;
  const result = databaseErrorCode.safeParse(cause);
  const code = result.success ? result.data.code : cause instanceof z.ZodError ? 'invalid_data' : 'unknown';
  console.error(`Speaking session: ${operation} failed (${code})`);
}

export async function POST(request: Request) {
  const db = await client();
  const identity = await verifiedIdentity(db);
  if (!identity) return speakingError(401, 'unauthorized', 'Sign in to start a conversation.');

  const input = startSpeakingSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return speakingError(400, 'invalid_speaking_request', 'Choose a valid conversation topic and mode.');

  const apiKey = process.env.ELEVENLABS_API_KEY || process.env.ELEVEN_LABS_API_KEY;
  const agentId = process.env.ELEVENLABS_AGENT_ID;
  if (!apiKey || !agentId) {
    return speakingError(503, 'speaking_unconfigured', 'Speaking practice is temporarily unavailable.');
  }

  try {
    const learner = await readPracticeLearnerContext(db, identity.id, input.data.savedTerms);
    if (!learner) return speakingError(404, 'profile_not_found', 'Complete onboarding before starting a conversation.');

    const { topic, mode } = input.data;
    const authorizationPath = mode === 'voice' ? 'token' : 'get-signed-url';
    const url = new URL(`https://api.elevenlabs.io/v1/convai/conversation/${authorizationPath}`);
    url.searchParams.set('agent_id', agentId);
    if (mode === 'text') url.searchParams.set('include_conversation_id', 'true');
    const response = await fetch(url, {
      headers: { 'xi-api-key': apiKey },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    const authorization = await response?.json().catch(() => null);
    const detail = authorization?.detail;
    if (response?.status === 401 && detail?.status === 'missing_permissions' &&
        typeof detail.message === 'string' && detail.message.includes('convai_write')) {
      return speakingError(503, 'speaking_provider_permissions', 'The ElevenLabs API key needs Eleven Agents Write access.');
    }
    const schema = mode === 'voice' ? voiceAuthorizationSchema : textAuthorizationSchema;
    const provider = schema.safeParse(response?.ok ? authorization : null);
    if (!provider.success) {
      return speakingError(502, 'speaking_provider_unavailable', 'ElevenLabs could not start a conversation. Try again.');
    }

    const conversationId = provider.data.conversation_id;
    const { data: session, error } = await db.from('production_practice_sessions').insert({
      user_id: identity.id,
      practice_type: 'speaking',
      metadata: { topic, mode, ...(conversationId && { conversationId }) },
    }).select('id').single();
    if (error?.code === 'PGRST205') {
      return speakingError(503, 'speaking_storage_unconfigured', 'Apply the speaking-session migration in Supabase before starting a conversation.');
    }
    if (error) {
      reportDatabaseFailure('save session', error);
      return speakingError(503, 'speaking_storage_unavailable', 'Koto could not save the speaking session. Try again.');
    }

    return Response.json({
      sessionId: session.id,
      mode,
      ...('token' in provider.data ? { conversationToken: provider.data.token } : { signedUrl: provider.data.signed_url }),
      dynamicVariables: {
        koto_topic: speakingTopics[topic],
        koto_jlpt_level: learner.level,
        koto_vocabulary: JSON.stringify(learner.vocabulary),
        koto_preferences: JSON.stringify(learner.preferences),
      },
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    reportDatabaseFailure('load learner context or start session', error);
    return speakingError(503, 'speaking_start_unavailable', 'Koto could not load your speaking setup. Try again.');
  }
}
