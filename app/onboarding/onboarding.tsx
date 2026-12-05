'use client';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Frog } from './frog';
import {
  isOnboardingInput, preferenceKeys, proficiencyLevels,
  type IncompleteProfile, type Preference, type Preferences, type Proficiency,
} from './profile';
import { ResponsePreview } from './response-preview';
import styles from './onboarding.module.css';

const stepNames = ['Welcome', 'Japanese proficiency', 'Learning preferences'] as const;
type Step = 0 | 1 | 2;

const icons = {
  chat: 'M7.9 19.5a8 8 0 1 0-3.4-3.4L3.5 21z',
  languages: 'M3 5h12M9 3v2m3 0c-.7 5-4 8.5-8.5 11m2-7c1.5 2.7 4 4.9 6.5 6m1 6 4.5-10 4.5 10m-7.5-3h6',
  sprout: 'M12 21v-8m-5 8h10m-5-8C6 13 3 9 3 5c5 0 9 2.5 9 8Zm0 3c0-5 3.5-8 9-8 0 4.5-3.5 8-9 8Z',
  book: 'M12 6c-2.2-2-5.2-2.7-9-2v14c3.8-.7 6.8 0 9 2 2.2-2 5.2-2.7 9-2V4c-3.8-.7-6.8 0-9 2Zm0 0v14',
  notebook: 'M6 4h12a1 1 0 0 1 1 1v15H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm-3 3h4m-4 5h4m-4 5h4m3-8h5m-5 4h4',
  check: 'm5 12 4.5 4.5L19 7',
  next: 'M4 12h15m-5-5 5 5-5 5',
  back: 'M20 12H5m5-5-5 5 5 5',
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={icons[name]} pathLength={name === 'check' ? 1 : undefined} />
    </svg>
  );
}

const benefits = [
  { icon: 'chat', title: 'Learn through conversation', description: 'Explore Japanese in real-world contexts.' },
  { icon: 'languages', title: 'Understand every word', description: 'Discover translations and natural expressions.' },
  { icon: 'sprout', title: 'Make learning stick', description: 'Build vocabulary and revisit what you learn.' },
] as const;

const levels: Record<Proficiency, { title: string; description: string; emoji: string }> = {
  novice: { title: 'Novice', description: "I'm still learning hiragana and katakana and know only a few Japanese words.", emoji: '🥚' },
  beginner: { title: 'Beginner', description: 'I understand basic expressions, simple sentences, and common kanji.', emoji: '🐣' },
  intermediate: { title: 'Intermediate', description: 'I can have simple conversations and understand texts about familiar topics.', emoji: '🌱' },
  upper_intermediate: { title: 'Upper Intermediate', description: 'I can follow everyday conversations and read moderately complex Japanese texts.', emoji: '🐸' },
  advanced: { title: 'Advanced', description: 'I understand complex Japanese and want to refine my natural expression and nuance.', emoji: '🎓' },
};

const learningOptions: Record<Preference, { title: string; description: string; icon: keyof typeof icons }> = {
  showFurigana: { title: 'Reading assistance', description: 'Display furigana above kanji.', icon: 'languages' },
  showGrammar: { title: 'Grammar explanations', description: 'Break down grammar patterns and sentence structures.', icon: 'book' },
  showVocabulary: { title: 'Vocabulary breakdowns', description: 'Highlight useful Japanese words and their meanings.', icon: 'notebook' },
  showNaturalExpressions: { title: 'Natural expressions', description: 'Discover how native speakers would express the same idea.', icon: 'chat' },
};

function ChoiceCard({ id, title, description, icon, emoji, type, checked, onChange }: {
  id: string;
  title: string;
  description: string;
  icon?: keyof typeof icons;
  emoji?: string;
  type: 'radio' | 'checkbox';
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={styles.choice}>
      <input className={styles.choiceInput} id={id} type={type}
        name={type === 'radio' ? 'proficiency' : id} value={id} checked={checked}
        aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
        onChange={(event) => onChange(event.currentTarget.checked)} />
      <span className={styles.iconTile} aria-hidden="true">{icon ? <Icon name={icon} /> : emoji}</span>
      <span className={styles.choiceCopy}>
        <span className={styles.choiceTitle} id={`${id}-title`}>{title}</span>
        <span className={styles.choiceDescription} id={`${id}-description`}>{description}</span>
      </span>
      <span className={styles.indicator} aria-hidden="true"><Icon name="check" /></span>
    </label>
  );
}

export function Onboarding({ initialProfile }: { initialProfile?: IncompleteProfile }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [direction, setDirection] = useState<'forward' | 'backward'>();
  const [leaving, setLeaving] = useState(false);
  const [proficiency, setProficiency] = useState(initialProfile?.proficiency ?? null);
  const [preferences, setPreferences] = useState<Preferences>(() => ({
    showFurigana: initialProfile?.preferences?.showFurigana ?? true,
    showGrammar: initialProfile?.preferences?.showGrammar ?? true,
    showVocabulary: initialProfile?.preferences?.showVocabulary ?? true,
    showNaturalExpressions: initialProfile?.preferences?.showNaturalExpressions ?? true,
  }));
  const [submission, setSubmission] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState('');
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const successMarkRef = useRef<HTMLSpanElement>(null);
  const isNavigating = useRef(false);
  const isSaving = useRef(false);
  const submitting = submission !== 'idle';

  useLayoutEffect(() => {
    if (!isNavigating.current) return;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
    isNavigating.current = false;
  }, [step]);

  useEffect(() => {
    if (submission !== 'saved') return;

    let cancelled = false;
    const animations = successMarkRef.current?.getAnimations({ subtree: true }) ?? [];
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!cancelled) router.replace('/');
    });
    return () => { cancelled = true; };
  }, [router, submission]);

  async function goTo(next: Step) {
    if (isNavigating.current || isSaving.current || next === step) return;

    isNavigating.current = true;
    const forward = next > step;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && sectionRef.current) {
      setLeaving(true);
      const exit = sectionRef.current.animate([
        { opacity: 1, transform: 'translateX(0)' },
        { opacity: 0, transform: `translateX(${forward ? -12 : 12}px)` },
      ], { duration: 180, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
      await exit.finished.catch(() => undefined);
    }

    setError('');
    setDirection(forward ? 'forward' : 'backward');
    setStep(next);
    setLeaving(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isNavigating.current || isSaving.current) return;
    if (step === 1) {
      if (proficiency) await goTo(2);
      return;
    }

    const input = { proficiency, preferences };
    if (!isOnboardingInput(input)) {
      setError('Choose a Japanese level before saving your preferences.');
      return;
    }

    isSaving.current = true;
    setSubmission('saving');
    setError('');

    try {
      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      if (response.ok && (await response.json())?.saved === true) {
        setSubmission('saved');
        return;
      }
    } catch {
      // Show the same retry message for a connection failure or an invalid reply.
    }

    setError('We couldn’t save your preferences. Please try again.');
    setSubmission('idle');
    isSaving.current = false;
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}><span className={styles.wordmark}>koto.</span></header>
      <main className={styles.main}>
        <div className={styles.progress} role="progressbar" aria-label="Onboarding progress"
          aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1}
          aria-valuetext={`Step ${step + 1} of 3, ${stepNames[step]}`}>
          {stepNames.map((name, index) => (
            <span key={name} className={styles.segment} data-filled={index <= step} aria-hidden="true" />
          ))}
        </div>

        <section key={step} ref={sectionRef} className={styles.step} data-direction={direction}
          aria-labelledby="onboarding-heading" inert={leaving}>
          {step === 0 ? (
            <>
              <div className={styles.mascot}>
                <span className={styles.greeting} lang="ja" aria-hidden="true">こんにちは！</span>
                <div className={styles.frogEntrance}>
                  <Frog />
                </div>
              </div>
              <h1 id="onboarding-heading" ref={headingRef} className={styles.heading} tabIndex={-1}>Welcome to Koto.</h1>
              <p className={styles.intro}>Make every word count.<br />Your personal AI companion for learning Japanese.</p>
              <ul className={styles.benefits}>
                {benefits.map(({ icon, title, description }) => (
                  <li key={title}>
                    <span className={styles.iconTile}><Icon name={icon} /></span>
                    <span className={styles.choiceCopy}>
                      <strong className={styles.choiceTitle}>{title}</strong>
                      <span className={styles.choiceDescription}>{description}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <button type="button" className={`${styles.primary} ${styles.fullWidth}`} onClick={() => void goTo(1)}>
                Get started <Icon name="next" />
              </button>
              <p className={styles.signoff}><span lang="ja">一歩ずつ</span> — One step at a time.</p>
            </>
          ) : (
            <>
              <h1 id="onboarding-heading" ref={headingRef} className={styles.heading} tabIndex={-1}>
                {step === 1 ? "How's your Japanese?" : 'Make Koto yours.'}
              </h1>
              <p className={styles.intro}>
                {step === 1 ? 'Choose the level that best describes you.' : "Choose how you'd like Koto to explain Japanese to you."}
              </p>
              <form onSubmit={submit}>
                <fieldset className={styles.choices} disabled={submitting} aria-describedby="choices-helper">
                  <legend className={styles.visuallyHidden}>{stepNames[step]}</legend>
                  {step === 1 ? proficiencyLevels.map((level) => (
                    <ChoiceCard key={level} id={level} type="radio" {...levels[level]}
                      checked={proficiency === level} onChange={() => setProficiency(level)} />
                  )) : preferenceKeys.map((key) => (
                    <ChoiceCard key={key} id={key} type="checkbox" {...learningOptions[key]}
                      checked={preferences[key]} onChange={(checked) => setPreferences((current) => ({ ...current, [key]: checked }))} />
                  ))}
                </fieldset>
                <p id="choices-helper" className={styles.helper}>
                  {step === 1 ? 'Not sure? Choose the closest level.' : 'Select any combination that works for you.'}
                </p>
                {step === 2 && <ResponsePreview preferences={preferences} />}
                <div className={styles.actions}>
                  <button type="button" className={styles.back} disabled={submitting} onClick={() => void goTo(step === 1 ? 0 : 1)}>
                    <Icon name="back" /> Back
                  </button>
                  <button type="submit" className={styles.primary} data-final={step === 2} data-saved={submission === 'saved'}
                    disabled={submitting || (step === 1 && !proficiency)}>
                    {step === 1 ? 'Continue' : { idle: 'Start learning', saving: 'Saving…', saved: 'Saved' }[submission]}
                    {submission === 'saved'
                      ? <span className={styles.successMark} ref={successMarkRef}><Icon name="check" /></span>
                      : <Icon name="next" />}
                  </button>
                </div>
              </form>
              {step === 2 && (
                <>
                  <p className={styles.visuallyHidden} role="status">
                    {{ idle: '', saving: 'Saving your preferences.', saved: 'Preferences saved.' }[submission]}
                  </p>
                  <p className={styles.error} role="alert">{error}</p>
                </>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
