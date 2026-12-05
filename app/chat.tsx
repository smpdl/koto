'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUp, BookOpen, Bookmark, Check, Languages, List, Type, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { glossary, samples, type Word } from './data';
import { useLearner } from './workspace';

const terms = new Map(glossary.map(word => [word.term, word]));
const segmentation = new RegExp('(' + [...terms.keys()].sort((a, b) => b.length - a.length).join('|') + ')', 'g');
const japanese = /([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+)/u;
const studyViews = [
  { key: 'reading', label: 'Reading', Icon: Type },
  { key: 'translation', label: 'Translation', Icon: Languages },
  { key: 'grammar', label: 'Grammar notes', Icon: List },
] as const;

function StudyNotes({ sample }: { sample: typeof samples[number] }) {
  const [view, setView] = useState<(typeof studyViews)[number]>();

  return <section className="study-notes" aria-label="Study notes">
    <div className="study-actions" role="group" aria-label="Choose study notes">
      {studyViews.map(option => <button key={option.key} type="button" className="study-action" aria-pressed={view === option}
        onClick={() => setView(current => current === option ? undefined : option)}>
        <option.Icon aria-hidden="true" size={18} />{option.label}
      </button>)}
    </div>
    {view && <div className="study-panel" aria-live="polite">
      <h3>{view.label}</h3>
      {view.key === 'reading' ? <p className="study-reading" lang="ja">{sample.reading}</p> :
        <p>{sample[view.key].split(japanese).map((part, index) => index % 2 ? <strong key={index} lang="ja">{part}</strong> : part)}</p>}
    </div>}
  </section>;
}

export function Chat() {
  const [learner, update] = useLearner();
  const [input, setInput] = useState('');
  const [passage, setPassage] = useState('');
  const [question, setQuestion] = useState('');
  const [selected, setSelected] = useState<Word>();
  const trigger = useRef<HTMLButtonElement>(null);
  const sendButton = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const parts = passage.split(segmentation);
  const words = [...new Set(parts)].flatMap(part => {
    const word = terms.get(part);
    return word ? [word] : [];
  });
  const sample = samples.find(item => item.text === passage);
  const [isMobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 960px)');
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    if (/[぀-ヿ㐀-鿿]/u.test(text)) {
      setSelected(undefined);
      setPassage(text);
      setQuestion('');
    } else {
      setQuestion(text);
    }
    setInput('');
  }

  function handleComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey ||
        event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 ||
        window.matchMedia('(pointer: coarse)').matches) return;
    event.preventDefault();
    if (!event.repeat) sendButton.current?.click();
  }

  return <>
    <h1 className="sr-only">Learn</h1>
    <Dialog.Root modal={isMobile} open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(undefined); }}>
      <div className="chat-grid" data-has-passage={Boolean(passage)}>
        <section className="card chat-card" aria-label="Learning chat">
          <div className="chat-body">
            {!passage && <div className="welcome">
              <div className="feature-icon"><BookOpen size={26} /></div>
              <h2>What are you reading?</h2>
              <p>Paste Japanese text, or start with an example and select a word to explore it.</p>
              <div className="sample-list">{samples.map(item => <button key={item.title} className="secondary" onClick={() => { setPassage(item.text); setQuestion(''); }}>{item.title}</button>)}</div>
            </div>}
            {passage && <div className="analysis">
              <h2>{sample?.title ?? 'Your passage'}</h2>
              <p className="muted">{words.length ? 'Select an underlined word to look it up.' : 'No words from this passage are in the demo glossary.'}</p>
              <p lang="ja" className="passage">{parts.map((part, i) => {
                const word = terms.get(part);
                return word ? <button key={i} className="term" aria-haspopup="dialog" aria-pressed={selected?.term === part} onClick={event => { trigger.current = event.currentTarget; setSelected(word); }}>{part}</button> : part;
              })}</p>
              {sample ? <StudyNotes key={sample.text} sample={sample} /> :
                <p className="muted">Lookups use the demo glossary. Full readings, translations, and grammar notes are available for the sample passages.</p>}
            </div>}
            {question && <div className="feedback" role="status"><strong>{question}</strong><p>{sample && /translat|mean/i.test(question) ? sample.translation : sample && /gramma|particle/i.test(question) ? sample.grammar : 'The demo can explain the translation and grammar of its sample passages. Try asking about one of those.'}</p></div>}
          </div>
          <form className="composer" onSubmit={submit}>
            <label className="sr-only" htmlFor="chat-input">Your Japanese text or question</label>
            <div className="composer-surface">
              <textarea id="chat-input" value={input} onChange={event => setInput(event.target.value)}
                onKeyDown={handleComposerKey} rows={2} placeholder="Paste Japanese text or ask a question…" />
              <div className="composer-toolbar">
                <span className="composer-hint">Shift + Enter for a new line</span>
                <button ref={sendButton} type="submit" aria-label="Send" className="primary icon-button" disabled={!input.trim()}><ArrowUp aria-hidden="true" /></button>
              </div>
            </div>
          </form>
        </section>
        <aside className="words-rail" aria-label="Words in this passage" inert={!passage}>
          <div className="words-inner" ref={setPanel}>
            <section className="card words-card">
              <h2>Words</h2>
              {words.length ? <ul className="words-list">{words.map(word => <li key={word.term}>
                <button type="button" className="secondary word-option" aria-haspopup="dialog" aria-pressed={selected?.term === word.term} onClick={event => {
                  trigger.current = event.currentTarget;
                  setSelected(word);
                }}>
                  <strong lang="ja">{word.term}</strong><span>{word.meaning}</span>
                </button>
              </li>)}</ul> : <p className="muted">No glossary matches.</p>}
            </section>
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
            <button className="primary" disabled={learner.saved.includes(selected.term)} onClick={() => update(previous => previous.saved.includes(selected.term) ? previous : { ...previous, saved: [...previous.saved, selected.term] })}>{learner.saved.includes(selected.term) ? <><Check size={18} /> Saved</> : <><Bookmark size={18} /> Save word</>}</button>
          </Dialog.Content>}
        </Dialog.Portal>
      </div>
    </Dialog.Root>
  </>;
}
