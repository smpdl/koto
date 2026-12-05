import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { isOnboardingInput, type OnboardingInput } from '../onboarding/profile';
import { destination, onboardingDestination } from './destination';

export async function client() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try { values.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {
          // Proxy refreshes cookies for Server Components.
        }
      },
    },
  });
}

export async function readLearningSetup(db: Awaited<ReturnType<typeof client>>, id: string) {
  const query = () => db.from('learning_setup').select('setup').eq('user_id', id)
    .abortSignal(AbortSignal.timeout(10_000)).maybeSingle();
  let result = await query();
  // The client already retries network errors and HTTP 503 responses.
  if (result.error && [500, 502, 504].includes(result.status)) {
    await new Promise(resolve => setTimeout(resolve, 200));
    result = await query();
  }
  const { data: row, error } = result;
  if (error) {
    const message = error.code === 'PGRST205'
      ? 'The learning_setup table is missing in the configured Supabase project.'
      : 'Could not read learning setup';
    throw new Error(message, { cause: error });
  }
  if (row && !isOnboardingInput(row.setup)) throw new Error('Invalid saved learning setup');
  return (row?.setup ?? null) as OnboardingInput | null;
}

export const account = cache(async () => {
  const db = await client();
  const { data } = await db.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  return { id, setup: await readLearningSetup(db, id) };
});

export async function requireAccount(next: string, completed = false) {
  next = destination(next);
  const user = await account();
  if (!user) redirect('/login?next=' + encodeURIComponent(next));
  if (completed && !user.setup) redirect(onboardingDestination(next));
  return user;
}
