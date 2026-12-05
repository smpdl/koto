import { saveOnboarding } from '../../auth/learner-profile';
import { client, verifiedIdentity } from '../../auth/session';
import { onboardingInputSchema } from '../../onboarding/profile';

export async function POST(request: Request) {
  const db = await client();
  const identity = await verifiedIdentity(db);
  if (!identity) return Response.json({ error: 'unauthorized' }, { status: 401 });

  const input = onboardingInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'invalid_profile' }, { status: 400 });
  try {
    await saveOnboarding(db, identity.id, input.data);
    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: 'profile_save_unavailable' }, { status: 503 });
  }
}
