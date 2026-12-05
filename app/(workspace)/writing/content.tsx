'use client';

import { useEffect, useState } from 'react';
import { useLearner } from '../../workspace';
import type { Level } from '../../data';

const prompts: Record<Level, { prompt: string; example: string }> = {
  N5: { prompt: 'Write two sentences about what you do in the morning.', example: '朝七時に起きます。それから、朝ごはんを食べます。' },
  N4: { prompt: 'Describe something you did last weekend and say how you felt.', example: '先週末は友達と公園を散歩しました。天気がよくて、気持ちがよかったです。' },
  N3: { prompt: 'Describe a habit you changed and explain why.', example: '夜更かしをやめて、早く寝るようにしました。朝の勉強に集中しやすくなったからです。' },
  N2: { prompt: 'Compare studying alone and with a group. Explain which you prefer.', example: '一人で勉強する場合は自分のペースで進められる一方、グループでは疑問をその場で解決できる。私は理解を深めるために、グループでの勉強を選びたい。' },
  N1: { prompt: 'Argue for or against flexible working hours, and address one counterargument.', example: '柔軟な勤務時間は、育児や介護と仕事を両立しやすくする。連携が難しくなるという懸念もあるが、全員が参加できる時間帯を設ければ、その課題はある程度解消できる。' },
};

export default function Writing({ accountId }: { accountId: string }) {
  const [learner] = useLearner();
  return <>
    <h1 className="page-title">Writing</h1>
    <WritingExercise key={learner.level} level={learner.level} accountId={accountId} />
  </>;
}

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
    <label htmlFor="writing-draft">Your response</label>
    <textarea id="writing-draft" lang="ja" rows={5} value={draft} onChange={event => updateDraft(event.target.value)} />
    {storageError && <p role="status">This browser could not keep your draft.</p>}
    <button type="button" className="primary" aria-expanded={revealed} aria-controls="writing-example" onClick={() => setRevealed(value => !value)}>
      {revealed ? 'Hide sample answer' : 'Reveal sample answer'}
    </button>
    <div id="writing-example" className="transcript" hidden={!revealed}>
      <h3>Sample answer</h3><p lang="ja">{exercise.example}</p>
    </div>
  </section>;
}
