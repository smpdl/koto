import { isOnboardingInput } from '../../onboarding/profile';

export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null);

  if (!isOnboardingInput(input)) {
    return Response.json({ error: 'invalid_profile' }, { status: 400 });
  }

  // The partner owns session verification and the atomic profile write. Return
  // { saved: true } only after that write confirms proficiency, preferences and completion.
  return Response.json({ error: 'profile_save_unavailable' }, { status: 503 });
}
