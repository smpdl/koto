import { redirect } from 'next/navigation';
import { account } from '../auth/session';
import { destination } from '../auth/destination';
import { AccessShell } from './access-shell';
import { LoginForm } from './form';

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = destination((await searchParams).next);
  const user = await account();
  if (user) redirect(user.setup ? next : '/onboarding?next=' + encodeURIComponent(next));
  return <AccessShell><LoginForm next={next} /></AccessShell>;
}
