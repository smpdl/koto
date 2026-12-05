import 'server-only';

import { onboardingInputSchema, type OnboardingInput } from '../onboarding/profile';
import type { client } from './session';

type Database = Awaited<ReturnType<typeof client>>;

function savedSetup(row: { setup: unknown } | null) {
  if (!row) return null;
  const setup = onboardingInputSchema.safeParse(row.setup);
  if (!setup.success) throw new Error('Invalid saved learning setup', { cause: setup.error });
  return setup.data;
}

export async function readLearnerProfile(db: Database, id: string) {
  const query = () => db.from('learning_setup').select('setup').eq('user_id', id)
    .abortSignal(AbortSignal.timeout(10_000)).maybeSingle();
  let result = await query();
  // The client already retries network errors and HTTP 503 responses.
  if (result.error && [500, 502, 504].includes(result.status)) {
    await new Promise(resolve => setTimeout(resolve, 200));
    result = await query();
  }
  const { data, error } = result;
  if (error) {
    const message = error.code === 'PGRST205'
      ? 'The learning_setup table is missing in the configured Supabase project.'
      : 'Could not read learning setup';
    throw new Error(message, { cause: error });
  }
  return savedSetup(data);
}

export async function saveOnboarding(db: Database, id: string, setup: OnboardingInput) {
  const { error } = await db.from('learning_setup').upsert({ user_id: id, setup });
  if (error) throw new Error('Could not save onboarding', { cause: error });
}

export async function updateLearnerProfile(db: Database, id: string, setup: OnboardingInput) {
  if (!(await readLearnerProfile(db, id))) return null;
  const { data, error } = await db.from('learning_setup')
    .update({ setup }).eq('user_id', id).select('setup').maybeSingle();
  if (error) throw new Error('Could not update learning setup', { cause: error });
  return savedSetup(data);
}
