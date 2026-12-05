import { client } from '../../auth/session';
import { isOnboardingInput } from '../../onboarding/profile';

export async function POST(request: Request) {
  const db = await client();
  const { data } = await db.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return Response.json({ error: 'unauthorized' }, { status: 401 });

  const input: unknown = await request.json().catch(() => null);
  if (!isOnboardingInput(input)) return Response.json({ error: 'invalid_profile' }, { status: 400 });

  const { error } = await db.from('learning_setup').upsert({ user_id: id, setup: input });
  if (error) return Response.json({ error: 'profile_save_unavailable' }, { status: 503 });
  return Response.json({ saved: true });
}
