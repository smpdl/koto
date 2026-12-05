import { redirect } from 'next/navigation';
import { account } from '../auth/session';
import { destination } from '../auth/destination';
import { EntryShell } from '../auth/entry-shell';
import { Onboarding } from './onboarding';
import styles from './onboarding.module.css';

export const metadata = { title: 'Set up Koto' };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = destination((await searchParams).next);
  const result = await account().then(user => ({ user })).catch(error => {
    console.error('Onboarding account lookup failed:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  });
  if (!result) return <EntryShell>
    <h1>Learning setup is unavailable</h1>
    <p>Your setup couldn’t be loaded. Try again to continue.</p>
    <a className="primary" href={'/onboarding?next=' + encodeURIComponent(next)}>Try again</a>
  </EntryShell>;
  const { user } = result;
  if (!user) redirect('/login?next=' + encodeURIComponent(next));
  if (user.setup) redirect(next);
  return <EntryShell className={styles.shell}><Onboarding next={next} /></EntryShell>;
}
