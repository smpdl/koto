import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { destination, onboardingDestination } from './destination';
import { readLearnerProfile } from './learner-profile';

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

export async function verifiedIdentity(db: Awaited<ReturnType<typeof client>>) {
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  return claims?.sub ? { id: claims.sub, email: claims.email || null } : null;
}

export { readLearnerProfile as readLearningSetup };

export const account = cache(async () => {
  const db = await client();
  const identity = await verifiedIdentity(db);
  if (!identity) return null;
  const setup = await readLearnerProfile(db, identity.id);
  return { ...identity, setup };
});

export async function requireAccount(next: string, completed = false) {
  next = destination(next);
  const user = await account();
  if (!user) redirect('/login?next=' + encodeURIComponent(next));
  if (completed && !user.setup) redirect(onboardingDestination(next));
  return user;
}
