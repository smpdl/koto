import { client, verifiedIdentity } from '../../../auth/session';
import { completeSpeakingSchema } from '../../../practice/speaking';
import { speakingError } from '../response';

export async function POST(request: Request) {
  const db = await client();
  const identity = await verifiedIdentity(db);
  if (!identity) return speakingError(401, 'unauthorized', 'Sign in to save the conversation.');

  const input = completeSpeakingSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return speakingError(400, 'invalid_speaking_session', 'Provide a valid conversation session.');

  try {
    const { sessionId } = input.data;
    const { data: completed, error } = await db.from('production_practice_sessions')
      .update({ completed_at: new Date().toISOString() })
      .eq('id', sessionId).eq('user_id', identity.id).eq('practice_type', 'speaking').is('completed_at', null)
      .select('id, completed_at').maybeSingle();
    if (error) throw error;
    if (completed) return Response.json({ id: completed.id, completedAt: completed.completed_at });

    const { data: existing, error: readError } = await db.from('production_practice_sessions')
      .select('id, completed_at').eq('id', sessionId).eq('user_id', identity.id).eq('practice_type', 'speaking').maybeSingle();
    if (readError) throw readError;
    if (!existing) return speakingError(404, 'speaking_session_not_found', 'This conversation session could not be found.');
    return Response.json({ id: existing.id, completedAt: existing.completed_at });
  } catch {
    return speakingError(503, 'speaking_save_unavailable', 'The conversation could not be saved. Try again.');
  }
}
