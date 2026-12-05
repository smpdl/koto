'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Answer } from './data';
import { glossary, type Word } from './learning-content';
import { useLearner } from './workspace';

export function Practice() {
  const [learner, update] = useLearner();
  const [words, setWords] = useState<Word[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string>();
  const word = words[index];
  const field = index % 2 ? 'reading' : 'meaning';
  const [empty, setEmpty] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (choice !== undefined) nextButton.current?.focus();
    else if (words.length) heading.current?.focus();
  }, [choice, index, words]);

  const options = word ? [word[field], ...Array.from(new Set(glossary.map(item => item[field])))
    .filter(value => value !== word[field])
    .sort((first, second) => first.localeCompare(second))
    .slice(index, index + 2)].sort() : [];

  function start() {
    const eligible = glossary.filter(item => learner.saved.length ? learner.saved.includes(item.term) : item.level === learner.level).slice(0, 6);
    setWords(eligible);
    setEmpty(!eligible.length);
    setAnswers([]);
    setIndex(0);
    setChoice(undefined);
  }

  function next() {
    if (!word || choice === undefined) return;
    const results = [...answers, { term: word.term, correct: choice === word[field] }];
    setAnswers(results);
    setChoice(undefined);
    setIndex(index + 1);
    if (index + 1 === words.length) update(previous => ({ ...previous, history: [{ date: new Date().toISOString(), answers: results }, ...previous.history] }));
  }

  return <>
    <h1 className="page-title">Vocabulary</h1>
    <section className="card section-card">
      {word ? <>
        <p className="muted">Question {index + 1} of {words.length}</p>
        <h2 ref={heading} tabIndex={-1}>Choose the {field}</h2><p className="word" lang="ja">{word.term}</p>
        <div className="options">{options.map(option => <button className="secondary" key={option} disabled={choice !== undefined} aria-pressed={choice === option} lang={field === 'reading' ? 'ja' : 'en'} onClick={() => setChoice(option)}>{option}</button>)}</div>
        {choice !== undefined && <><p className="feedback" role="status">{choice === word[field] ? 'Correct!' : <>Answer: <span lang={field === 'reading' ? 'ja' : 'en'}>{word[field]}</span></>}</p><button ref={nextButton} className="primary" data-sound={index + 1 === words.length ? "complete" : undefined} onClick={next}>{index + 1 === words.length ? 'See results' : 'Next question'}</button></>}
      </> : answers.length ? <>
        <h2 ref={heading} tabIndex={-1}>Review complete</h2><p>{answers.filter(answer => answer.correct).length} of {answers.length} correct</p>
        <ul className="rows">{answers.map(answer => <li key={answer.term}><span lang="ja">{answer.term}</span><span>{answer.correct ? 'Correct' : 'Review again'}</span></li>)}</ul>
        <button className="primary" onClick={start}>Practice again</button>
      </> : <><h2>{learner.saved.length ? 'Review saved words' : 'Try a starter quiz'}</h2>
        <p>{learner.saved.length ? `You have ${learner.saved.length} saved words.` : `Practice a few demo words at ${learner.level}, or save words from a passage.`}</p>
        {empty && <p role="status">No words are available for this quiz. Save a word from a Learn passage and try again.</p>}
        <div className="actions"><button className="primary" onClick={start}>Start quiz</button><Link className="secondary" href="/">Back to Learn</Link></div>
      </>}
    </section>
  </>;
}

export function Profile() {
  const [learner] = useLearner();
  return <>
    <h1 className="page-title">Profile</h1>
    <div className="profile-grid">
      <section className="card section-card"><h2>Learning preferences</h2>
        <p>Practice level: {learner.level}</p>
        <Link className="secondary" href="/settings#learning-setup">Edit learning setup</Link>
      </section>
      <section className="card section-card"><h2>Saved vocabulary</h2>
        <p className="muted">Saved vocabulary and review history stay in this browser.</p>
        {learner.saved.length ? <ul className="rows">{glossary.filter(word => learner.saved.includes(word.term)).map(word => {
          const results = learner.history.flatMap(session => session.answers).filter(answer => answer.term === word.term);
          return <li key={word.term}><span><strong lang="ja">{word.term}</strong> · {word.meaning}</span><span>{results.length ? `${results.filter(result => result.correct).length}/${results.length} correct` : 'New'}</span></li>;
        })}</ul> : <p>Saved words from Learn will appear here.</p>}
      </section>
      <section className="card section-card"><h2>Review history</h2>
        {learner.history.length ? <ul className="rows">{learner.history.map((session, i) => <li key={i}><time dateTime={session.date}>{session.date.slice(0, 10)}</time><span>{session.answers.filter(answer => answer.correct).length}/{session.answers.length} correct</span></li>)}</ul> : <p>Complete a quiz to see your results here.</p>}
      </section>
    </div>
  </>;
}
