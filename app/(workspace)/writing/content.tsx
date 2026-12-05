'use client';

import { useState } from 'react';
import { useLearner } from '../../workspace';
import { exerciseSchema, feedbackSchema, type Exercise, type Feedback } from '../../practice/writing';

export default function Writing() {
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
        body: JSON.stringify(action === 'generate' ? { savedTerms: learner.saved } : { exercise, submission: draft, savedTerms: learner.saved }),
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
    <h1 className="sr-only">Writing</h1>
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
  </>;
}
