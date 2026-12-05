'use client';

import { useEffect, useState } from 'react';
import { useLearner } from '../../workspace';
import type { Level } from '../../data';
import { exerciseSchema, feedbackSchema, type Exercise, type Feedback } from '../../practice/writing';

export default function Writing({ accountId }: { accountId: string }) {
  const [learner] = useLearner();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function request(action: 'generate' | 'evaluate') {
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/writing/${action}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'generate' ? {} : { exercise, submission: draft }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || 'Something went wrong. Please try again.');
      if (action === 'generate') {
        setExercise(exerciseSchema.parse(result.exercise)); setDraft(''); setFeedback(null);
      } else setFeedback(feedbackSchema.parse(result.feedback));
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.'); }
    finally { setBusy(false); }
  }

  return <>
    <h1 className="page-title">Writing</h1>
    <section className="card section-card writing">
      <h2>Writing practice</h2>
      {!exercise && <><p>Get a prompt matched to your level and saved vocabulary.</p><button className="primary" disabled={busy} onClick={() => request('generate')}>{busy ? 'Creating prompt…' : 'Start writing'}</button></>}
      {exercise && <>
        <h3>Your prompt</h3><p>{exercise.prompt}</p>
        <h3>Suggested vocabulary</h3><p lang="ja">{exercise.suggestedVocabulary.length ? exercise.suggestedVocabulary.join(' · ') : 'No suggested vocabulary for this exercise.'}</p>
        <label htmlFor="writing-draft">Your response</label>
        <textarea id="writing-draft" lang="ja" rows={6} maxLength={3000} value={draft} disabled={busy || !!feedback} onChange={event => setDraft(event.target.value)} />
        {!feedback && <button className="primary" disabled={busy || !draft.trim()} onClick={() => request('evaluate')}>{busy ? 'Reviewing…' : 'Submit for feedback'}</button>}
        {feedback && <div className="transcript" aria-live="polite">
          <h3>Original response</h3><p lang="ja">{draft}</p>
          <h3>Corrected response</h3><p lang="ja">{feedback.correctedSubmission}</p>
          <h3>Overall feedback</h3><p>{feedback.overallFeedback}</p>
          <h3>Grammar corrections</h3>{feedback.grammarCorrections.length ? <ul>{feedback.grammarCorrections.map((item, i) => <li key={i}><span lang="ja">{item.original} → {item.correction}</span>: {item.explanation}</li>)}</ul> : <p>No grammar corrections suggested.</p>}
          <h3>Natural expressions</h3>{feedback.naturalExpressions.length ? <ul>{feedback.naturalExpressions.map((item, i) => <li key={i}><span lang="ja">{item.original} → {item.suggestion}</span>: {item.explanation}</li>)}</ul> : <p>No suggestions this time.</p>}
          <h3>Vocabulary usage</h3>{feedback.vocabularyUsage.length ? <ul>{feedback.vocabularyUsage.map((item, i) => <li key={i}><span lang="ja">{item.term}</span>: {item.feedback}</li>)}</ul> : <p>No target vocabulary feedback this time.</p>}
          <h3>Areas to improve</h3>{feedback.improvements.length ? <ul>{feedback.improvements.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>No further suggestions this time.</p>}
          <p>Saved to your practice results.</p>
          <button className="primary" disabled={busy} onClick={() => request('generate')}>{busy ? 'Creating prompt…' : 'Start another exercise'}</button>
        </div>}
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
    <details className="card section-card">
      <summary>Practice with a sample answer</summary>
      <WritingExercise key={learner.level} level={learner.level} accountId={accountId} />
    </details>
  </>;
}

const prompts: Record<Level, { prompt: string; example: string }> = {
  N5: { prompt: 'Write two sentences about what you do in the morning.', example: '朝七時に起きます。それから、朝ごはんを食べます。' },
  N4: { prompt: 'Describe something you did last weekend and say how you felt.', example: '先週末は友達と公園を散歩しました。天気がよくて、気持ちがよかったです。' },
  N3: { prompt: 'Describe a habit you changed and explain why.', example: '夜更かしをやめて、早く寝るようにしました。朝の勉強に集中しやすくなったからです。' },
  N2: { prompt: 'Compare studying alone and with a group. Explain which you prefer.', example: '一人で勉強する場合は自分のペースで進められる一方、グループでは疑問をその場で解決できる。私は理解を深めるために、グループでの勉強を選びたい。' },
  N1: { prompt: 'Argue for or against flexible working hours, and address one counterargument.', example: '柔軟な勤務時間は、育児や介護と仕事を両立しやすくする。連携が難しくなるという懸念もあるが、全員が参加できる時間帯を設ければ、その課題はある程度解消できる。' },
};

function WritingExercise({ level, accountId }: { level: Level; accountId: string }) {
  const [storageError, setStorageError] = useState(false);
  const draftKey = `koto.writing.${accountId}.${level}`;
  const [draft, setDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const exercise = prompts[level];

  useEffect(() => {
    try {
      setDraft(sessionStorage.getItem(draftKey) ?? '');
    } catch {
      setStorageError(true);
    }
  }, [draftKey]);

  function updateDraft(value: string) {
    setDraft(value);
    try {
      sessionStorage.setItem(draftKey, value);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  return <section className="card section-card writing">
    <h2>{level} writing prompt</h2>
    <p>{exercise.prompt}</p>
    <p className="muted">Write a response, then compare it with a sample answer. Your draft stays in this tab.</p>
    <label htmlFor="sample-writing-draft">Your response</label>
    <textarea id="sample-writing-draft" lang="ja" rows={5} value={draft} onChange={event => updateDraft(event.target.value)} />
    {storageError && <p role="status">This browser could not keep your draft.</p>}
    <button type="button" className="primary" aria-expanded={revealed} aria-controls="writing-example" onClick={() => setRevealed(value => !value)}>
      {revealed ? 'Hide sample answer' : 'Reveal sample answer'}
    </button>
    <div id="writing-example" className="transcript" hidden={!revealed}>
      <h3>Sample answer</h3><p lang="ja">{exercise.example}</p>
    </div>
  </section>;
}
