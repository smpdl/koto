import { readLearnerProfile, updateLearnerProfile } from '../../auth/learner-profile';
import { client, verifiedIdentity } from '../../auth/session';
import { onboardingInputSchema } from '../../onboarding/profile';

function profileError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function GET() {
  const db = await client();
  const identity = await verifiedIdentity(db);
  if (!identity) return profileError(401, 'unauthorized', 'Sign in to view your learning setup.');

  try {
    const profile = await readLearnerProfile(db, identity.id);
    return Response.json({ profile, onboardingCompleted: profile !== null });
  } catch {
    return profileError(503, 'profile_read_unavailable', 'Learning setup could not be loaded. Please try again.');
  }
}

export async function PATCH(request: Request) {
  const db = await client();
  const identity = await verifiedIdentity(db);
  if (!identity) return profileError(401, 'unauthorized', 'Sign in to save your learning setup.');

  const input = onboardingInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return profileError(400, 'invalid_profile', 'Choose a Japanese level and supply all explanation preferences.');

  try {
    const profile = await updateLearnerProfile(db, identity.id, input.data);
    if (!profile) return profileError(404, 'profile_not_found', 'Complete onboarding before updating your learning setup.');
    return Response.json({ profile, onboardingCompleted: true });
  } catch {
    return profileError(503, 'profile_save_unavailable', 'Learning setup could not be saved. Please try again.');
  }
}
