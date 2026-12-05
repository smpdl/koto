'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from '../../auth/actions';
import { LevelSelector, type LevelChoice } from '../../onboarding/level-selector';
import { SetupFeedback } from '../../onboarding/setup-feedback';
import { useSaveSetup } from '../../onboarding/use-save-setup';
import type { OnboardingInput } from '../../onboarding/profile';
import { useInteractionSounds, useLearner } from '../../workspace';

export default function Settings({ email }: { email: string | null }) {
  const { enabled, setEnabled } = useInteractionSounds();
  const [learner] = useLearner();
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
    <h1 className="page-title">Settings</h1>
    <section className="card section-card setting">
      <div><h2 id="sound-label">Interaction sounds</h2><p id="sound-description">Play quiet cues for navigation, actions, and quiz completion.</p></div>
      <button type="button" className="sound-switch" role="switch" aria-checked={enabled} aria-labelledby="sound-label" aria-describedby="sound-description" onClick={() => setEnabled(!enabled)}><span aria-hidden="true" /></button>
    </section>
    {learner.onboarding && <section className="card section-card">
      <LearningSetup key={learner.onboarding.proficiency} setup={learner.onboarding} />
    </section>}
    <section className="card section-card">
      <h2>Account</h2>
      <p>{email ?? 'Email unavailable'}</p>
      <button className="secondary" disabled={pending} onClick={() => void leave()}>{pending ? 'Signing out…' : 'Sign out'}</button>
      {error && <p role="alert">{error}</p>}
    </section>
  </>;
}

function LearningSetup({ setup }: { setup: OnboardingInput }) {
  const router = useRouter();
  const [level, setLevel] = useState<LevelChoice>(setup.proficiency);
  const { save, saving, saved, error } = useSaveSetup();
  return <>
    <h2 id="learning-setup">Learning setup</h2>
    <form className="entry-form" onSubmit={async event => {
      event.preventDefault();
      if (level && level !== 'unsure' && await save({ ...setup, proficiency: level })) router.refresh();
    }}>
      <LevelSelector level={level} onChange={setLevel} disabled={saving} />
      <button className="primary" disabled={saving || level === setup.proficiency}>{saving ? 'Saving…' : 'Save learning setup'}</button>
      <SetupFeedback error={error} next="/settings" />
      {saved && level !== setup.proficiency && <p role="status">Learning setup saved.</p>}
    </form>
  </>;
}
