'use client';

import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { levels } from './data';
import { learning, type SavedWord } from './learning-types';
import { useLearner } from './workspace';

const topics = {
  'At the library': ['今日は何をしますか。', '図書館でどんな本を読みたいですか。'],
  'A walk in the park': ['どこへ行きたいですか。', '散歩するとき、どんな景色が好きですか。'],
};
const recordingLimitMs = 120_000;

type Topic = keyof typeof topics;
type Turn = { speaker: 'You' | 'Tutor'; text: string; japanese?: boolean };

export function Speaking() {
  const [learner] = useLearner();
  const [saved, setSaved] = useState<SavedWord[]>([]);
  useEffect(() => {
    let mounted = true;
    learning<{ saved: SavedWord[] }>('saved').then(result => {
      if (mounted) setSaved(result.saved);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const [topic, setTopic] = useState<Topic>('At the library');
  const [state, setState] = useState('Ready');
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [clip, setClip] = useState('');
  const clipRef = useRef('');
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recordingTimer = useRef<number>(undefined);
  const active = useRef(false);
  const busy = state === 'Requesting microphone' || state === 'Listening' || state === 'Processing';
  const matching = saved.find(word => topics[topic].some(prompt => prompt.includes(word.term)));
  const starter = topics[topic][matching || levels.indexOf(learner.level) >= 2 ? 1 : 0];

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      window.clearTimeout(recordingTimer.current);
      if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
      stream.current?.getTracks().forEach(track => track.stop());
      if (clipRef.current) URL.revokeObjectURL(clipRef.current);
    };
  }, []);

  function reply(text: string, japanese: boolean) {
    const prompt = topics[topic][turns.length % 4 === 0 ? 1 : 0];
    setTurns(previous => [...previous, { speaker: 'You', text, japanese }, { speaker: 'Tutor', text: prompt, japanese: true }]);
  }

  function replaceClip(url = '') {
    if (clipRef.current) URL.revokeObjectURL(clipRef.current);
    clipRef.current = url;
    setClip(url);
  }

  function stopRecording() {
    window.clearTimeout(recordingTimer.current);
    if (recorder.current?.state !== 'recording') return;
    setState('Processing');
    recorder.current.stop();
  }

  async function record() {
    setError('');
    setState('Requesting microphone');
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('Unavailable');
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media;
      const capture = new MediaRecorder(media);
      recorder.current = capture;
      const chunks: Blob[] = [];
      capture.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      capture.onerror = () => {
        window.clearTimeout(recordingTimer.current);
        capture.onstop = null;
        media.getTracks().forEach(track => track.stop());
        if (active.current) { setError('Recording failed. Try again or type a reply.'); setState('Error'); }
      };
      capture.onstop = () => {
        window.clearTimeout(recordingTimer.current);
        media.getTracks().forEach(track => track.stop());
        if (!active.current) return;
        if (!chunks.length) {
          setError('No audio was captured. Try again or type a reply.');
          setState('Error');
          return;
        }
        replaceClip(URL.createObjectURL(new Blob(chunks, { type: capture.mimeType })));
        reply('Voice recording', false);
        setState('Ready');
      };
      capture.start();
      recordingTimer.current = window.setTimeout(stopRecording, recordingLimitMs);
      setState('Listening');
    } catch {
      stream.current?.getTracks().forEach(track => track.stop());
      if (active.current) { setError('Microphone access is unavailable. Try again or type a reply.'); setState('Error'); }
    }
  }

  function send(event: FormEvent) {
    event.preventDefault();
    if (!input.trim() || busy) return;
    reply(input.trim(), /[぀-ヿ㐀-鿿]/u.test(input));
    setInput('');
  }

  return <>
    <h1 className="page-title">Speaking</h1>
    <section className="card section-card speaking">
      <label htmlFor="topic">Conversation topic</label>
      <select id="topic" value={topic} disabled={busy} onChange={event => {
        setTopic(event.target.value as Topic);
        setTurns([]);
        replaceClip();
      }}>{Object.keys(topics).map(item => <option key={item}>{item}</option>)}</select>
      <div className="transcript" aria-live="polite">
        <p><strong>Tutor</strong><span lang="ja">{starter}</span></p>
        {turns.map((turn, i) => <p key={i}><strong>{turn.speaker}</strong><span lang={turn.japanese ? 'ja' : 'en'}>{turn.text}</span></p>)}
      </div>
      <p className="muted">Record up to two minutes to hear your reply. Audio stays in this tab, and tutor replies follow a script.</p>
      <p role="status">Microphone: {state}</p>
      {error && <p role="alert" className="feedback">{error}</p>}
      {state === 'Listening' ? <button className="primary" onClick={stopRecording}><Square size={16} /> Stop recording</button> :
        <button className="primary" disabled={busy} onClick={record}><Mic size={18} /> Record reply</button>}
      {clip && <div className="actions clip"><audio controls src={clip} aria-label="Latest recording" /><button className="secondary" onClick={() => replaceClip()}>Remove playback</button></div>}
      <form className="type-reply" onSubmit={send}><label htmlFor="typed">Type a reply</label><div className="composer-row"><input id="typed" value={input} onChange={event => setInput(event.target.value)} /><button className="secondary" disabled={busy || !input.trim()}>Send</button></div></form>
    </section>
  </>;
}
