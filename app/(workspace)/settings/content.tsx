'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from '../../auth/actions';
import { Onboarding } from '../../onboarding/onboarding';
import { useInteractionSounds, useLearner } from '../../workspace';

export default function Settings({ email }: { email: string | null }) {
  const { enabled, setEnabled } = useInteractionSounds();
  const [learner] = useLearner();
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function leave() {
    setPending(true);
    setError('');
    try {
      if (await signOut() === false) setError('Could not sign out. Please try again.');
    } catch {
      setError('Could not sign out. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return <>
    <h1 className="sr-only">Settings</h1>
    <section className="card section-card setting">
      <div><h2 id="sound-label">Interaction sounds</h2><p id="sound-description">Play quiet cues for navigation, actions, and quiz completion.</p></div>
      <button type="button" className="sound-switch" role="switch" aria-checked={enabled} aria-labelledby="sound-label" aria-describedby="sound-description" onClick={() => setEnabled(!enabled)}><span aria-hidden="true" /></button>
    </section>
    {learner.onboarding && <section className="card section-card">
      <Onboarding initial={learner.onboarding} onSaved={() => router.refresh()} />
    </section>}
    <section className="card section-card">
      <h2>Account</h2>
      <p>{email ?? 'Email unavailable'}</p>
      <button className="secondary" disabled={pending} onClick={() => void leave()}>{pending ? 'Signing out…' : 'Sign out'}</button>
      {error && <p role="alert">{error}</p>}
    </section>
  </>;
}
