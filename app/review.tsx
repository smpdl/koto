'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { learning, type History, type Quiz, type ReviewedWord } from './learning-types';
import { useLearner } from './workspace';
import { VocabularyDashboard } from './vocabulary';

type Grade = { correct: boolean; choice: string; answer: string };

export function Practice() {
  const [quiz, setQuiz] = useState<Quiz>();
  const [results, setResults] = useState<Grade[]>([]);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const startId = useRef('');
  const question = quiz?.questions[index];
  const grade = results[index];

  useEffect(() => {
    if (grade) nextButton.current?.focus();
    else if (quiz) heading.current?.focus();
  }, [grade, index, quiz]);

  async function run(operation: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await operation();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function start() {
    void run(async () => {
      startId.current ||= crypto.randomUUID();
      const next = await learning<Quiz>('start', { id: startId.current });
      setQuiz(next);
      setResults([]);
      setIndex(0);
      startId.current = '';
    });
  }

  function answer(choice: string) {
    if (!quiz || grade) return;
    void run(async () => {
      const result = await learning<Grade>('answer', { id: quiz.id, index, choice });
      setResults(previous => [...previous, result]);
    });
  }

  const quizPanel = quiz || busy || error ? <section className="card section-card">
      <div className="vocabulary-review-header">
        <h2>Practice quiz</h2>
        <button className="secondary" disabled={busy} onClick={() => { setQuiz(undefined); setError(''); }}>Close quiz</button>
      </div>
      {question && quiz ? <>
        <p className="muted">Question {index + 1} of {quiz.questions.length}</p>
        <h2 ref={heading} tabIndex={-1}>Choose the {question.field}</h2>
        <p className="word" lang="ja">{question.term}</p>
        <div className="options">{question.options.map(option =>
          <button className="secondary" key={option} disabled={busy || Boolean(grade)}
            aria-pressed={grade?.choice === option} lang={question.field === 'reading' ? 'ja' : 'en'}
            onClick={() => answer(option)}>{option}</button>)}</div>
        {grade && <>
          <p className="feedback" role="status">{grade.correct ? 'Correct!' : <>Answer: <span lang={question.field === 'reading' ? 'ja' : 'en'}>{grade.answer}</span></>}</p>
          <button ref={nextButton} className="primary" data-sound={index + 1 === quiz.questions.length ? 'complete' : undefined}
            onClick={() => setIndex(index + 1)}>{index + 1 === quiz.questions.length ? 'See results' : 'Next question'}</button>
        </>}
      </> : <>
        <h2 ref={heading} tabIndex={-1}>{quiz ? 'Review complete' : busy ? 'Preparing quiz…' : 'Quiz unavailable'}</h2>
        {quiz && <>
          <p>{results.filter(result => result.correct).length} of {results.length} correct</p>
          <ul className="rows">{results.map((result, position) =>
            <li key={position}><span lang="ja">{quiz.questions[position].term}</span><span>{result.correct ? 'Correct' : 'Review again'}</span></li>)}</ul>
        </>}
        <div className="actions">
          <button className="primary" disabled={busy} onClick={start}>{quiz ? 'Practice again' : 'Start quiz'}</button>
        </div>
      </>}
      {busy && <p role="status">Working…</p>}
      {error && <p role="alert">{error}</p>}
    </section> : undefined;

  return <>
    <h1 className="page-title">Vocabulary</h1>
    <VocabularyDashboard startQuiz={start} quizBusy={busy} quizPanel={quizPanel}
      quizActive={Boolean(quiz || busy)} completedQuizId={quiz && index === quiz.questions.length ? quiz.id : undefined} />
  </>;
}

type ProfileData = { saved: ReviewedWord[]; history: History[] };

export function Profile() {
  const [learner] = useLearner();
  const [profile, setProfile] = useState<ProfileData>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let mounted = true;
    learning<ProfileData>('profile').then(data => {
      if (mounted) setProfile(data);
    }).catch(failure => {
      if (mounted) setError(failure.message);
    });
    return () => { mounted = false; };
  }, [retry]);

  return <>
    <h1 className="page-title">Profile</h1>
    <div className="profile-grid">
      <section className="card section-card"><h2>Learning preferences</h2>
        <p>Practice level: {learner.level}</p>
        <Link className="secondary" href="/settings#learning-setup">Edit learning setup</Link>
      </section>
      {error ? <section className="card section-card">
        <p role="alert">{error}</p>
        <button className="secondary" onClick={() => { setError(''); setRetry(retry + 1); }}>Retry</button>
      </section> : !profile ? <p role="status">Loading learning progress…</p> : <>
        <section className="card section-card"><h2>Saved vocabulary</h2>
          {profile.saved.length ? <ul className="rows">{profile.saved.map(word =>
            <li key={word.id}><span><strong lang="ja">{word.term}</strong> · {word.meaning}</span>
              <span>{word.attempts ? `${word.correct}/${word.attempts} correct` : 'New'}</span></li>)}</ul>
            : <p>Saved words from Learn will appear here.</p>}
        </section>
        <section className="card section-card"><h2>Review history</h2>
          {profile.history.length ? <ul className="rows">{profile.history.map(session =>
            <li key={session.id}><time dateTime={session.date}>{session.date.slice(0, 10)}</time>
              <span>{session.correct}/{session.attempts} correct</span></li>)}</ul>
            : <p>Answer a quiz question to start your review history.</p>}
        </section>
      </>}
    </div>
  </>;
}
