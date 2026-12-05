'use client';

import { Conversation, type Callbacks, type Mode } from '@elevenlabs/client';
import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { speakingAuthorizationSchema, speakingTopics, type SpeakingMode, type SpeakingTopic } from './practice/speaking';
import { useLearner } from './workspace';

type Attempt = {
  request: AbortController;
  sessionId: string | null;
  conversation: Conversation | null;
  connected: boolean;
};

type Status = 'Ready' | 'Preparing' | 'Connecting' | 'Connected' | 'Saving' | 'Ended';

function saveSession(sessionId: string) {
  return fetch('/api/speaking/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
    keepalive: true,
    signal: AbortSignal.timeout(10_000),
  }).then(response => response.ok).catch(() => false);
}

export function Speaking() {
  const [learner] = useLearner();
  const [topic, setTopic] = useState<SpeakingTopic>('restaurant');
  const [mode, setMode] = useState<SpeakingMode>('voice');
  const [voiceActivity, setVoiceActivity] = useState<Mode>('listening');
  const [status, setStatus] = useState<Status>('Ready');
  const [error, setError] = useState('');
  const [unsavedSessionId, setUnsavedSessionId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState('');
  const current = useRef<Attempt | null>(null);

  useEffect(() => {
    function release() {
      const attempt = current.current;
      if (!attempt) return;
      current.current = null;
      attempt.request.abort();
      void attempt.conversation?.endSession().catch(() => {});
      if (attempt.connected && attempt.sessionId) void saveSession(attempt.sessionId);
    }

    function leavePage() {
      release();
      setStatus('Ready');
    }

    window.addEventListener('pagehide', leavePage);
    return () => {
      window.removeEventListener('pagehide', leavePage);
      release();
    };
  }, []);

  async function save(sessionId: string) {
    setStatus('Saving');
    const saved = await saveSession(sessionId);
    setUnsavedSessionId(saved ? null : sessionId);
    setStatus('Ended');
  }

  function end(attempt: Attempt, message = '') {
    if (current.current !== attempt) return;
    current.current = null;
    setError(message);
    void attempt.conversation?.endSession().catch(() => {});
    if (attempt.connected && attempt.sessionId) void save(attempt.sessionId);
    else setStatus('Ready');
  }

  async function start(nextMode: SpeakingMode) {
    if (current.current) return;
    if (nextMode === 'voice' && (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined')) {
      setError('A browser with microphone and voice calling support is required. Use HTTPS or localhost.');
      return;
    }

    const attempt: Attempt = { request: new AbortController(), sessionId: null, conversation: null, connected: false };
    current.current = attempt;
    setMode(nextMode);
    setVoiceActivity('listening');
    setError('');
    setDraft('');
    setReply('');
    setStatus('Preparing');

    try {
      const response = await fetch('/api/speaking/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, mode: nextMode, savedTerms: learner.saved }),
        signal: attempt.request.signal,
      });
      if (current.current !== attempt) return;

      const payload = await response.json();
      if (current.current !== attempt) return;

      const authorization = speakingAuthorizationSchema.safeParse(payload);
      if (!response.ok || !authorization.success || authorization.data.mode !== nextMode) {
        const message = typeof payload?.error?.message === 'string' ? payload.error.message : 'The conversation could not be started. Try again.';
        end(attempt, message);
        return;
      }

      const { sessionId, dynamicVariables } = authorization.data;
      attempt.sessionId = sessionId;
      setStatus('Connecting');

      const callbacks: Callbacks = {
        onConnect: () => { attempt.connected = true; },
        onDisconnect: ({ reason }) => end(attempt, reason === 'error' ? 'The connection dropped. You can start another conversation.' : ''),
        onError: () => {
          if (current.current === attempt) setError('ElevenLabs reported a problem. If it continues, end the conversation and try again.');
        },
        onMessage: ({ role, message }) => {
          if (nextMode === 'text' && current.current === attempt && role === 'agent') setReply(message);
        },
        onModeChange: ({ mode }) => {
          if (nextMode === 'voice' && current.current === attempt) setVoiceActivity(mode);
        },
      };

      const options = { dynamicVariables, ...callbacks };
      const conversation = authorization.data.mode === 'voice'
        ? await Conversation.startSession({ ...options, conversationToken: authorization.data.conversationToken, connectionType: 'webrtc' })
        : await Conversation.startSession({ ...options, signedUrl: authorization.data.signedUrl, connectionType: 'websocket', textOnly: true });
      if (current.current !== attempt) {
        await conversation.endSession();
        return;
      }

      attempt.conversation = conversation;
      setStatus('Connected');
    } catch (cause) {
      const denied = cause instanceof DOMException && ['NotAllowedError', 'PermissionDeniedError'].includes(cause.name);
      const noMic = cause instanceof DOMException && cause.name === 'NotFoundError';
      const message = denied ? 'Allow microphone access in your browser and try again.'
        : noMic ? 'Connect a microphone and try again.'
          : 'The connection could not be established. Try again.';
      end(attempt, message);
    }
  }

  const busy = status === 'Preparing' || status === 'Connecting' || status === 'Saving';

  return <>
    <h1 className="sr-only">Speaking</h1>
    <section className="card section-card speaking">
      <h2>Japanese conversation</h2>
      <label htmlFor="topic">Conversation topic</label>
      <select id="topic" value={topic} disabled={busy || status === 'Connected'} onChange={event => setTopic(event.target.value as SpeakingTopic)}>
        {Object.entries(speakingTopics).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
      <p className="muted">Allow microphone access to speak with the tutor. ElevenLabs processes your audio during the conversation.</p>
      <p role="status">
        {status === 'Ended' ? 'Conversation ended' : status}
        {status === 'Connected' && mode === 'voice' && (voiceActivity === 'speaking' ? ' · Tutor speaking' : ' · Listening')}
      </p>
      {error && <p role="alert" className="feedback">{error}</p>}
      {unsavedSessionId && <p role="alert" className="feedback">The conversation could not be saved. Retry saving it before starting another.</p>}
      {status === 'Connected' && mode === 'text' && <>
        <div className="transcript" aria-live="polite">
          <p><strong>Tutor</strong>{reply ? <span lang="ja">{reply}</span> : <span>Waiting for a reply…</span>}</p>
        </div>
        <form onSubmit={event => {
          event.preventDefault();
          const conversation = current.current?.conversation;
          if (!conversation || !draft.trim()) return;
          try {
            conversation.sendUserMessage(draft.trim());
            setDraft('');
            setError('');
          } catch {
            setError('Your reply could not be sent. Try again.');
          }
        }}>
          <label htmlFor="speaking-reply">Your reply</label>
          <div className="composer-row">
            <input id="speaking-reply" lang="ja" maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} />
            <button type="submit" className="primary" disabled={!draft.trim()}>Send</button>
          </div>
        </form>
      </>}
      {status === 'Connected' ? (
        <button type="button" className={mode === 'voice' ? 'primary' : 'secondary'} onClick={() => { if (current.current) end(current.current); }}><Square aria-hidden="true" /> End conversation</button>
      ) : unsavedSessionId ? (
        <button type="button" className="primary" disabled={busy} onClick={() => void save(unsavedSessionId)}>Retry save</button>
      ) : (
        <div className="actions">
          <button type="button" className="primary" disabled={busy} onClick={() => void start('voice')}><Mic aria-hidden="true" /> Start conversation</button>
          <button type="button" className="secondary" disabled={busy} onClick={() => void start('text')}>Type instead</button>
        </div>
      )}
    </section>
  </>;
}
