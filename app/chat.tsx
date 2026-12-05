'use client';

import './learn.css';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUp, BookOpen, Bookmark, Check, ChevronDown, FileText, Languages, List, MessageCircle, Plus, Search, Type, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { samples } from './learning-content';
import { learning, type Analysis, type Conversation, type SavedWord, type Word } from './learning-types';

const japanese = /([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+)/u;
const studyViews = [
  { key: 'reading', label: 'Reading', Icon: Type },
  { key: 'translation', label: 'Translation', Icon: Languages },
  { key: 'grammar', label: 'Grammar notes', Icon: List },
] as const;

function withoutBoldMarkers(text: string) {
  return text.replaceAll('**', '');
}

function StudyNotes({ analysis }: { analysis: Analysis }) {
  const [view, setView] = useState<(typeof studyViews)[number] | undefined>(studyViews[2]);

  return <section className="study-notes" aria-label="Study notes">
    <div className="study-actions" role="group" aria-label="Choose study notes">
      {studyViews.map(option => <button key={option.key} type="button" className="study-action" aria-pressed={view === option}
        onClick={() => setView(current => current === option ? undefined : option)}>
        <option.Icon aria-hidden="true" size={18} />{option.label}
      </button>)}
    </div>
    {view && <div className="study-panel" aria-live="polite">
      <h3>{view.label}</h3>
      {view.key === 'reading' ? <p className="study-reading" lang="ja">{analysis.reading}</p> :
        <p>{(view.key === 'grammar' ? withoutBoldMarkers(analysis.grammar) : analysis.translation).split(japanese).map((part, index) => index % 2 ? <strong key={index} lang="ja">{part}</strong> : part)}</p>}
    </div>}
  </section>;
}

type HistoryEntry = { id: string; preview: string; date: string };
type HistoryPage = { entries: HistoryEntry[]; more: boolean };

export function Chat() {
  const [conversation, setConversation] = useState<Conversation>();
  const [saved, setSaved] = useState<SavedWord[]>([]);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyInput, setHistoryInput] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyMore, setHistoryMore] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const busy = loadingConversation || sending;
  const requestId = useRef('');
  const active = useRef(false);
  const [mode, setMode] = useState<'passage' | 'question'>('passage');
  const [input, setInput] = useState('');
  const [fileError, setFileError] = useState('');
  const [readingFile, setReadingFile] = useState(false);
  const passage = conversation?.passage ?? '';
  const [selected, setSelected] = useState<Word>();
  const trigger = useRef<HTMLButtonElement>(null);
  const sendButton = useRef<HTMLButtonElement>(null);
  const chatBody = useRef<HTMLDivElement>(null);
  const followLatest = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const words = conversation?.analysis.words ?? [];
  const parts: { text: string; word?: Word }[] = [];
  let offset = 0;
  while (offset < passage.length) {
    const match = words.map(word => ({ word, index: passage.indexOf(word.surface, offset) }))
      .filter(item => item.index >= 0)
      .sort((a, b) => a.index - b.index || b.word.surface.length - a.word.surface.length)[0];
    if (!match) {
      parts.push({ text: passage.slice(offset) });
      break;
    }
    if (match.index > offset) parts.push({ text: passage.slice(offset, match.index) });
    parts.push({ text: match.word.surface, word: match.word });
    offset = match.index + match.word.surface.length;
  }

  const loadHistory = useCallback(async (page = 0, search = '') => {
    setLoadingHistory(true);
    setLoadError('');
    try {
      const result = await learning<HistoryPage>('history', { page, search });
      setHistory(previous => page ? [...previous, ...result.entries] : result.entries);
      setHistoryPage(page);
      setHistorySearch(search);
      setHistoryMore(result.more);
    } catch (error) {
      setLoadError((error as Error).message);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function openConversation(id: string) {
    if (active.current || busy || readingFile) return;
    active.current = true;
    followLatest.current = false;
    setLoadingConversation(true);
    setLoadError('');
    try {
      const next = await learning<Conversation>('conversation', { id });
      setConversation(next);
      setSelected(undefined);
      setMode('question');
      changeInput('');
      setFileError('');
    } catch (error) {
      setLoadError((error as Error).message);
    } finally {
      active.current = false;
      setLoadingConversation(false);
    }
  }

  useEffect(() => {
    const body = chatBody.current;
    if (!body) return;
    if (loadingConversation || !followLatest.current) body.scrollTop = 0;
    else body.scrollTop = body.scrollHeight;
  }, [sending, loadingConversation, conversation]);

  useEffect(() => {
    let mounted = true;
    learning<{ saved: SavedWord[] }>('saved').then(result => {
      if (mounted) setSaved(result.saved);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const [isMobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 960px)');
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  async function send(text: string, kind: 'passage' | 'question') {
    if (active.current || busy || loadingHistory || readingFile || !text.trim()) return;
    active.current = true;
    followLatest.current = kind === 'question';
    setSending(true);
    setFileError('');
    const id = requestId.current || crypto.randomUUID();
    requestId.current = id;
    try {
      if (kind === 'passage') {
        const next = await learning<Conversation>('analyze', { id, passage: text.trim() });
        setConversation(next);
        if (historyOpen) void loadHistory(0, historySearch);
        setSelected(undefined);
        setMode('question');
      } else if (conversation) {
        const exchange = await learning<Conversation['messages'][number]>('ask', {
          id, conversationId: conversation.id, question: text.trim(),
        });
        setConversation({ ...conversation, messages: [...conversation.messages, exchange] });
      }
      setInput('');
      requestId.current = '';
    } catch (error) {
      setFileError((error as Error).message);
    } finally {
      active.current = false;
      setSending(false);
    }
  }

  function changeInput(value: string) {
    requestId.current = '';
    setInput(value);
  }

  async function save(word: Word) {
    if (!conversation || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await learning('save', { conversationId: conversation.id, index: words.indexOf(word) });
      setSaved(previous => [...previous, { ...word, id: 0, excerpt: passage }]);
    } catch (error) {
      setSaveError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const isSaved = (word: Word) => saved.some(item =>
    item.term === word.term && item.reading === word.reading && item.meaning === word.meaning);

  async function importText(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setFileError('');
    if (!/\.txt$/i.test(file.name)) {
      setFileError('Choose a plain-text (.txt) file.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setFileError('Choose a text file no larger than 1 MB.');
      return;
    }
    setReadingFile(true);
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (!text.trim() || text.includes('\0')) {
        setFileError('Choose a plain-text file that contains readable text.');
        return;
      }
      if (text.trim().length > 10_000) {
        setFileError('Choose a passage with at most 10,000 characters.');
        return;
      }
      changeInput(text);
      setMode('passage');
    } catch {
      setFileError('Couldn’t read that file. Save it as UTF-8 plain text and try again.');
    } finally {
      setReadingFile(false);
    }
  }

  function handleComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey ||
        event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 ||
        window.matchMedia('(pointer: coarse)').matches) return;
    event.preventDefault();
    if (!event.repeat) sendButton.current?.click();
  }

  return <>
    <Dialog.Root modal={isMobile} open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(undefined); }}>
      <div className="chat-grid">
        <h1 className="page-title learn-title">Learn</h1>
        <section className="card words-card history-panel" aria-label="Conversation history">
          <h2><button type="button" className="history-toggle" aria-expanded={historyOpen}
            aria-controls="learn-history" disabled={busy || loadingHistory} onClick={() => {
              setHistoryOpen(!historyOpen);
              if (!historyOpen) void loadHistory(0, historySearch);
            }}>History <ChevronDown aria-hidden="true" size={18} /></button></h2>
          <div id="learn-history" hidden={!historyOpen}>
            <form className="history-search" role="search" aria-label="Learn history"
              onSubmit={event => { event.preventDefault(); void loadHistory(0, historyInput.trim()); }}>
              <input type="search" aria-label="Search saved passages" placeholder="Search…" maxLength={120}
                value={historyInput} onChange={event => setHistoryInput(event.target.value)}
                disabled={busy || loadingHistory} />
              <button type="submit" aria-label="Search history" disabled={busy || loadingHistory}>
                <Search aria-hidden="true" size={16} />
              </button>
            </form>
            <div className="history-results" tabIndex={0} role="region" aria-label="Saved conversations">
              {loadingHistory && <p role="status">Loading history…</p>}
              {loadError && <p role="alert">{loadError}</p>}
              {!loadingHistory && !loadError && !history.length && <p>{historySearch ? 'No matching passages.' : 'No conversations yet.'}</p>}
              {history.length > 0 && <ul className="words-list">{history.map(entry =>
                <li key={entry.id}><button type="button" className="secondary word-option"
                  aria-current={conversation?.id === entry.id ? 'true' : undefined}
                  disabled={busy || readingFile} onClick={() => void openConversation(entry.id)}>
                  <strong lang="ja">{entry.preview}</strong>
                  <time dateTime={entry.date}>{entry.date.slice(0, 10)}</time>
                </button></li>)}</ul>}
              {historyMore && <button type="button" className="secondary" disabled={busy || loadingHistory}
                onClick={() => void loadHistory(historyPage + 1, historySearch)}>Load more</button>}
            </div>
          </div>
        </section>
        <section className="card chat-card" aria-label="Learning chat">
          <div className="chat-body" ref={chatBody} tabIndex={0} role="region" aria-label="Conversation">
            {!passage && !sending && <div className="welcome">
              <div className="feature-icon"><BookOpen size={26} /></div>
              <h2>What are you reading?</h2>
              <p>Paste Japanese text, or start with an example and select a word to explore it.</p>
              <div className="sample-list">{samples.map(item => <button key={item.title} className="secondary" disabled={busy || loadingHistory} onClick={() => { setMode('passage'); changeInput(item.text); void send(item.text, 'passage'); }}>{item.title}</button>)}</div>
            </div>}
            {passage && <div className="analysis">
              <h2>Your passage</h2>
              <p className="muted">{words.length ? 'Select an underlined word to look it up.' : 'No vocabulary annotations were returned.'}</p>
              <p lang="ja" className="passage">{parts.map(({ text, word }, i) => word ? (
                <button key={i} className="term" aria-haspopup="dialog" aria-pressed={selected === word}
                  onClick={event => { trigger.current = event.currentTarget; setSelected(word); setSaveError(''); }}>{text}</button>
              ) : text)}</p>
              {conversation && <StudyNotes key={conversation.id} analysis={conversation.analysis} />}
            </div>}
            {conversation?.messages.map(({ question, answer }, index) =>
              <div key={index} className="feedback"><strong>{question}</strong><p style={{ whiteSpace: 'pre-wrap' }}>{withoutBoldMarkers(answer)}</p></div>)}
            <div className="learning-status" role="status" aria-atomic="true">
              {sending && <div className="learning-pending">
                <span className="learning-pending-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>Working on it…</span>
              </div>}
              {loadingConversation && <span>Opening conversation…</span>}
            </div>
          </div>
          <form className="composer" onSubmit={event => { event.preventDefault(); void send(input, mode); }}>
            <label className="sr-only" htmlFor="chat-input">{mode === 'passage' ? 'Japanese passage' : 'Question about this passage'}</label>
            <div className="composer-surface">
              <textarea id="chat-input" value={input} readOnly={readingFile || busy} onChange={event => changeInput(event.target.value)}
                onKeyDown={handleComposerKey} maxLength={mode === 'passage' ? 10_000 : 2_000} rows={2} placeholder={mode === 'passage' ? 'Paste Japanese text…' : 'Ask a question…'} />
              <div className="composer-toolbar">
                <input ref={fileInput} type="file" accept=".txt,text/plain" hidden onChange={importText} />
                <button type="button" className="secondary icon-button" aria-label="Load text from device"
                  title="Load a text file" disabled={readingFile || busy} onClick={() => fileInput.current?.click()}>
                  <Plus aria-hidden="true" />
                </button>
                <div className="composer-modes" role="group" aria-label="Composer mode">
                  <button type="button" aria-label="New passage" aria-pressed={mode === 'passage'} disabled={busy} onClick={() => { requestId.current = ''; setMode('passage'); }}>
                    <FileText size={16} aria-hidden="true" /> New passage
                  </button>
                  {passage && <button type="button" aria-label="Ask about this passage" aria-pressed={mode === 'question'} disabled={busy} onClick={() => { requestId.current = ''; setMode('question'); }}>
                    <MessageCircle size={16} aria-hidden="true" /> Ask
                  </button>}
                </div>
                <span className="composer-hint">Shift + Enter for a new line</span>
                <button ref={sendButton} type="submit" aria-label="Send" className="primary icon-button" disabled={readingFile || busy || loadingHistory || !input.trim()}><ArrowUp aria-hidden="true" /></button>
              </div>
            </div>
            {readingFile && <p role="status" className="muted">Reading text file…</p>}
            {fileError && <p role="alert" className="entry-error">{fileError}</p>}
          </form>
        </section>
        <aside className="words-rail" aria-label="Passage vocabulary" hidden={!passage}>
          <div className="words-inner" ref={setPanel}>
            {passage && <section className="card words-card" aria-label="Words in this passage">
              <h2>Words</h2>
              {words.length ? <ul className="words-list">{words.map((word, index) => <li key={index}>
                <button type="button" className="secondary word-option" aria-haspopup="dialog" aria-pressed={selected === word} onClick={event => {
                  trigger.current = event.currentTarget;
                  setSelected(word);
                  setSaveError('');
                }}>
                  <strong lang="ja">{word.term}</strong><span>{word.meaning}</span>
                </button>
              </li>)}</ul> : <p className="muted">No vocabulary annotations.</p>}
            </section>}
          </div>
        </aside>
        <Dialog.Portal container={isMobile ? undefined : panel}>
          {isMobile && <Dialog.Overlay className="overlay" />}
          {selected && <Dialog.Content className="card inspector" onInteractOutside={event => { if (!isMobile) event.preventDefault(); }} onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus(); }}>
            <div className="inspector-header"><Dialog.Title>Word details</Dialog.Title><Dialog.Close className="secondary icon-button" aria-label="Close word details"><X size={18} /></Dialog.Close></div>
            <Dialog.Description className="sr-only">Reading, meaning, and kanji for the selected word.</Dialog.Description>
            <h2 className="word" lang="ja">{selected.term}</h2>
            <p lang="ja">{selected.reading}</p>
            <dl><dt>Meaning</dt><dd>{selected.meaning}</dd><dt>Kanji</dt><dd>{selected.kanji}</dd></dl>
            <button className="primary" disabled={saving || isSaved(selected)} onClick={() => void save(selected)}>
              {isSaved(selected) ? <><Check size={18} /> Saved</> : <><Bookmark size={18} /> {saving ? 'Saving…' : 'Save word'}</>}
            </button>
            {saveError && <p role="alert">{saveError}</p>}
          </Dialog.Content>}
        </Dialog.Portal>
      </div>
    </Dialog.Root>
  </>;
}
