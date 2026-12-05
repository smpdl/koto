import { redirect } from 'next/navigation';
import { requireAccount } from '../auth/session';
import { destination } from '../auth/destination';
import { EntryShell } from '../auth/entry-shell';
import { Onboarding } from './onboarding';

export const metadata = { title: 'Set up Koto' };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = destination((await searchParams).next);
  const user = await requireAccount(next);
  if (user.setup) redirect(next);
  return <EntryShell><Onboarding next={next} /></EntryShell>;
}
