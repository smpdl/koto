import { redirect } from 'next/navigation';
import { account } from '../auth/session';
import { destination, onboardingDestination } from '../auth/destination';
import { EntryShell } from '../auth/entry-shell';
import './access.css';
import { LoginForm } from './form';

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; confirmation?: string }> }) {
  const params = await searchParams;
  const next = destination(params.next);
  const result = await account().then(user => ({ user })).catch(error => {
    console.error('Sign-in account lookup failed:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  });
  if (!result) return <EntryShell>
    <h1>Learning setup is unavailable</h1>
    <p>Your setup couldn’t be loaded. Try again to continue.</p>
    <a className="primary" href={'/login?next=' + encodeURIComponent(next)}>Try again</a>
  </EntryShell>;
  const { user } = result;
  if (user) redirect(user.setup ? next : onboardingDestination(next));
  return <EntryShell><LoginForm next={next} confirmation={params.confirmation} /></EntryShell>;
}
