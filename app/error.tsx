'use client';

import { useRouter } from 'next/navigation';
import { EntryShell } from './auth/entry-shell';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  return <EntryShell>
    <h1>Koto couldn’t load</h1>
    <p>Try again in a moment.</p>
    <button className="primary" onClick={() => { router.refresh(); reset(); }}>Try again</button>
  </EntryShell>;
}
