import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { isOnboardingInput, type OnboardingInput } from '../onboarding/profile';
import { destination } from './destination';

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

export const account = cache(async () => {
  const db = await client();
  const { data } = await db.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const { data: row, error } = await db.from('learning_setup').select('setup').eq('user_id', id).maybeSingle();
  if (error) {
    const message = error.code === 'PGRST205'
      ? 'The learning_setup table is missing in the configured Supabase project.'
      : 'Could not read learning setup';
    throw new Error(message, { cause: error });
  }
  if (row && !isOnboardingInput(row.setup)) throw new Error('Invalid saved learning setup');
  return { id, setup: (row?.setup ?? null) as OnboardingInput | null };
});

export async function requireAccount(next: string, completed = false) {
  next = destination(next);
  const user = await account();
  if (!user) redirect('/login?next=' + encodeURIComponent(next));
  if (completed && !user.setup) redirect('/onboarding?next=' + encodeURIComponent(next));
  return user;
}
