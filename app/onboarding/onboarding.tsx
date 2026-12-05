'use client';

import { useEffect, useState } from 'react';
import { LevelSelector, type LevelChoice } from './level-selector';
import { SetupFeedback } from './setup-feedback';
import { useSaveSetup } from './use-save-setup';
import { defaultPreferences } from './profile';

export function Onboarding({ next }: { next: string }) {
  const [level, setLevel] = useState<LevelChoice>('');
  const [ready, setReady] = useState(false);
  const { save, saving, saved, error } = useSaveSetup();
  useEffect(() => setReady(true), []);
  return <>
    <h1>Choose your Japanese level</h1>
    <p className="muted">You can change your level anytime in Settings.</p>
    <form className="entry-form" onSubmit={async event => {
      event.preventDefault();
      if (!level) return;
      const proficiency = level === 'unsure' ? 'novice' : level;
      if (await save({ proficiency, preferences: defaultPreferences })) window.location.replace(next);
    }}>
      <LevelSelector level={level} onChange={setLevel} onboarding disabled={!ready || saving || saved} />
      <button className="primary" disabled={!level || saving || saved}>{saving || saved ? 'Saving…' : 'Start learning'}</button>
      <SetupFeedback error={error} next={next} />
    </form>
  </>;
}
