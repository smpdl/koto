'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { practiceLevel } from '../data';
import { isOnboardingInput, preferenceKeys, proficiencyLevels, type OnboardingInput, type Preferences, type Proficiency } from './profile';
import { ResponsePreview } from './response-preview';

const levels: Record<Proficiency, [string, string]> = {
  novice: ['Novice', 'I’m learning kana and a few words.'],
  beginner: ['Beginner', 'I understand simple sentences and common kanji.'],
  intermediate: ['Intermediate', 'I can talk and read about familiar topics.'],
  upper_intermediate: ['Upper intermediate', 'I follow everyday conversations and longer texts.'],
  advanced: ['Advanced', 'I understand complex Japanese and want to refine my expression.'],
};

const preferenceLabels = {
  showFurigana: 'Furigana above kanji',
  showGrammar: 'Grammar explanations',
  showVocabulary: 'Vocabulary breakdowns',
  showNaturalExpressions: 'Natural expressions',
};
const defaults: Preferences = {
  showFurigana: true, showGrammar: true, showVocabulary: true, showNaturalExpressions: true,
};

export function Onboarding({ next, initial, onSaved }: {
  next?: string;
  initial?: OnboardingInput;
  onSaved?: (setup: OnboardingInput) => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [level, setLevel] = useState<Proficiency | 'unsure' | ''>(initial?.proficiency ?? '');
  const [preferences, setPreferences] = useState(initial?.preferences ?? defaults);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  function goTo(value: number) {
    moved.current = true;
    setStep(value);
  }

  async function save(options: Preferences) {
    if (!level || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    setStatus('');
    const setup = { proficiency: level === 'unsure' ? 'novice' as const : level, preferences: options };
    try {
      const response = await fetch(initial ? '/api/profile' : '/api/onboarding', {
        method: initial ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(setup),
      });
      if (response.status === 401) {
        setError('Your session expired. Sign in again to save your setup.');
        return;
      }
      if (!response.ok) throw new Error('Save failed');
      const result = await response.json();
      if (initial) {
        if (!isOnboardingInput(result.profile)) throw new Error('Invalid saved setup');
        onSaved?.(result.profile);
        setStatus('Learning setup saved.');
      } else {
        if (!result.saved) throw new Error('Save failed');
        window.location.replace(next ?? '/');
      }
    } catch {
      setError('We couldn’t save your setup. Please try again.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!initial && step === 1) {
      if (level) goTo(2);
    } else void save(preferences);
  }

  const customized = preferenceKeys.some(key => !preferences[key]);
  return <>
    {!initial && <p className="muted">Step {step} of 2</p>}
    {initial ? <h2 id="learning-setup">Learning setup</h2> : <h1 tabIndex={-1} ref={heading}>{step === 1 ? 'Choose your Japanese level' : 'Choose your explanation preferences'}</h1>}
    <form className="entry-form" onSubmit={submit}>
      {(initial || step === 1) && <fieldset disabled={saving}>
        <legend className={initial ? undefined : 'sr-only'}>{initial ? 'Japanese level and JLPT practice difficulty' : 'Japanese level'}</legend>
        <div className="setup-choices">
          {proficiencyLevels.map(value => <label key={value} className="setup-choice">
            <input type="radio" name="proficiency" checked={level === value} onChange={() => setLevel(value)} />
            <span>{levels[value][0]}<small>{initial ? practiceLevel(value) : levels[value][1]}</small></span>
          </label>)}
          {!initial && <label className="setup-choice">
            <input type="radio" name="proficiency" checked={level === 'unsure'} onChange={() => setLevel('unsure')} />
            <span>I’m not sure<small>Start with the novice level.</small></span>
          </label>}
        </div>
      </fieldset>}
      {(initial || step === 2) && <>
        <p className="muted">You can change these anytime in Settings.</p>
        <fieldset disabled={saving}>
          <legend className="sr-only">Explanation preferences</legend>
          <div className="setup-choices">
            {preferenceKeys.map(key => <label key={key} className="setup-choice">
              <input type="checkbox" checked={preferences[key]} onChange={event => {
                const checked = event.target.checked;
                setPreferences(previous => ({ ...previous, [key]: checked }));
              }} />
              {preferenceLabels[key]}
            </label>)}
          </div>
        </fieldset>
        <ResponsePreview preferences={preferences} />
      </>}
      <div className="actions">
        {!initial && step === 2 && <button type="button" className="secondary" disabled={saving} onClick={() => goTo(1)}>Back</button>}
        {!initial && step === 2 && customized && <button type="button" className="secondary" disabled={saving} onClick={() => void save(defaults)}>Use defaults</button>}
        <button className="primary" disabled={!level || saving}>{saving ? 'Saving…' : initial ? 'Save learning setup' : step === 1 ? 'Continue' : customized ? 'Start learning' : 'Use defaults'}</button>
      </div>
      {error && <p role="alert" className="entry-error">{error} {error.startsWith('Your session') && <button type="button" className="secondary" onClick={() => router.push('/login?next=' + encodeURIComponent(next ?? '/settings'))}>Sign in</button>}</p>}
      {status && <p role="status">{status}</p>}
    </form>
  </>;
}
