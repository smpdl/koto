'use client';

import { BookOpen, CalendarCheck, Layers, Library, Search, Target } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { flashcardRatings, learning, type Flashcard, type FlashcardRating, type VocabularyPage } from './learning-types';

export function VocabularyDashboard({ startQuiz, quizBusy, quizPanel, quizActive, completedQuizId }: {
  startQuiz: () => void;
  quizBusy: boolean;
  quizPanel?: ReactNode;
  quizActive: boolean;
  completedQuizId?: string;
}) {
  const [data, setData] = useState<VocabularyPage>();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const reviewPanel = useRef<HTMLElement>(null);
  const currentSearch = useRef('');
  const [adding, setAdding] = useState(false);
  const [cards, setCards] = useState<Flashcard[]>();
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const pending = useRef(false);
  const ratingRequest = useRef<{ id: string; rating: FlashcardRating } | null>(null);
  const card = cards?.[0];
  const practiceInProgress = Boolean(card || (quizActive && !completedQuizId));

  const load = useCallback(async (next = 0, query = '') => {
    const result = await learning<VocabularyPage>('vocabulary', { page: next, search: query });
    setData(previous => next && previous ? { ...result, words: [...previous.words, ...result.words] } : result);
    setPage(next);
    setAppliedSearch(query);
    currentSearch.current = query;
    if (!next && list.current) list.current.scrollTop = 0;
  }, []);

  useEffect(() => {
    load(0, currentSearch.current).catch(error => setError(error.message)).finally(() => setBusy(false));
  }, [load, completedQuizId]);

  const panelOpen = Boolean(cards || quizPanel);
  useEffect(() => {
    if (panelOpen && window.matchMedia('(max-width: 960px)').matches) {
      reviewPanel.current?.scrollIntoView({ block: 'start' });
    }
  }, [panelOpen]);

  async function run(operation: () => Promise<void>) {
    if (pending.current || busy || quizBusy) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function addWord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    void run(async () => {
      await learning('add-word', fields);
      setAdding(false);
      setNotice('Word saved.');
      await load(0, appliedSearch);
    });
  }

  async function getCards() {
    const result = await learning<{ cards: Flashcard[] }>('flashcards');
    setCards(result.cards);
    setRevealed(false);
    ratingRequest.current = null;
  }

  function rate(rating: FlashcardRating) {
    if (!card || !revealed) return;
    void run(async () => {
      ratingRequest.current ??= { id: crypto.randomUUID(), rating };
      const result = await learning<{ status: 'saved' | 'stale' }>('rate-flashcard', {
        ...ratingRequest.current, word: card.id, lastReviewId: card.lastReviewId,
      });
      if (result.status === 'stale') {
        await getCards();
        setNotice('This card was updated in another review. Your queue is refreshed.');
      } else {
        ratingRequest.current = null;
        setCards(previous => previous?.slice(1));
        setRevealed(false);
      }
    });
  }

  const flashcardPanel = cards && <section className="card section-card">
      <h2>Flashcards</h2>
      {card ? <>
        <p className="muted">{cards.length} left in this review</p>
        <p className="word" lang="ja">{card.term}</p>
        {revealed ? <>
          <p lang="ja">{card.reading}</p>
          <p>{card.meaning}</p>
          {card.excerpt && <p lang="ja">{card.excerpt}</p>}
          <div className="actions">{flashcardRatings.map(rating =>
            <button key={rating} className="secondary" disabled={busy ||
              Boolean(ratingRequest.current && ratingRequest.current.rating !== rating)}
              onClick={() => rate(rating)}>{rating[0].toUpperCase() + rating.slice(1)}</button>)}</div>
        </> : <button className="primary" onClick={() => setRevealed(true)}>Reveal answer</button>}
      </> : <p>There are no cards left in this review.</p>}
      <div className="actions">
        {!card && <button className="primary" disabled={busy} onClick={() => void run(getCards)}>Review more</button>}
        <button className="secondary" disabled={busy}
          onClick={() => void run(async () => { setCards(undefined); await load(0, appliedSearch); })}>Back to vocabulary</button>
      </div>
    </section>;

  return <div className="vocabulary-layout" data-review-open={panelOpen}>
    <div className="vocabulary-dashboard">
      {!cards && error && <p className="feedback" role="alert">{error}</p>}
      {!cards && notice && <p role="status">{notice}</p>}
      {!cards && busy && <p role="status">Working…</p>}
      <section className="card section-card">
        <h2>Last 7 days</h2>
        {data && <dl className="vocabulary-stats">
          <div><BookOpen aria-hidden="true" /><dt>Words added</dt><dd>{data.week.added}</dd></div>
          <div><CalendarCheck aria-hidden="true" /><dt>Words reviewed</dt><dd>{data.week.reviewed}</dd></div>
          <div><Target aria-hidden="true" /><dt>Quiz accuracy</dt><dd>{data.week.quizAnswers
            ? Math.round(100 * data.week.quizCorrect / data.week.quizAnswers) + '%'
            : 'No answers yet'}</dd></div>
          <div><Library aria-hidden="true" /><dt>Saved words</dt><dd>{data.savedCount}</dd></div>
          <div><Layers aria-hidden="true" /><dt>Flashcards due</dt><dd>{data.due}</dd></div>
        </dl>}
        <div className="actions">
          <button className="primary" disabled={busy || quizBusy || Boolean(cards)} onClick={startQuiz}>Start quiz</button>
          <button className="secondary" disabled={busy || quizActive || Boolean(cards)} onClick={() => void run(getCards)}>
            Review flashcards{data ? ' (' + data.due + ' due)' : ''}
          </button>
          <button className="secondary" disabled={busy || quizBusy} aria-expanded={adding}
            aria-controls="add-vocabulary-word" onClick={() => setAdding(!adding)}>Add word</button>
          {!data && error && <button className="secondary" disabled={busy} onClick={() => void run(load)}>Retry</button>}
        </div>
      </section>
      {adding && <form id="add-vocabulary-word" className="card section-card vocabulary-form" onSubmit={addWord}>
        <h2>Add a word</h2>
        <label htmlFor="vocab-term">Japanese word</label>
        <input id="vocab-term" name="term" lang="ja" required maxLength={100} />
        <label htmlFor="vocab-reading">Kana reading</label>
        <input id="vocab-reading" name="reading" lang="ja" required maxLength={150} />
        <label htmlFor="vocab-meaning">English meaning</label>
        <input id="vocab-meaning" name="meaning" required maxLength={300} />
        <label htmlFor="vocab-example">Example sentence (optional)</label>
        <textarea id="vocab-example" name="example" lang="ja" maxLength={1000} />
        <button className="primary" type="submit" disabled={busy || quizBusy}>Save word</button>
      </form>}
      {data && <>
        <section className="card section-card vocabulary-daily">
          <h2>Word of the Day</h2>
          {data.wordOfDay ? <>
            <p className="word" lang="ja">{data.wordOfDay.term}</p>
            <p lang="ja">{data.wordOfDay.reading}</p>
            <p>{data.wordOfDay.meaning}</p>
            {data.wordOfDay.excerpt && <p lang="ja">{data.wordOfDay.excerpt}</p>}
          </> : <p>Save a word to start seeing a daily word from your vocabulary.</p>}
        </section>
        <section className="card section-card">
          <h2>Saved vocabulary</h2>
          <div className="vocabulary-saved-content">
            <div inert={practiceInProgress}>
              <form className="vocabulary-search" role="search" aria-label="Saved vocabulary"
                onSubmit={event => { event.preventDefault(); void run(() => load(0, search.trim())); }}>
                <input type="search" aria-label="Search saved vocabulary" placeholder="Search words, readings, or meanings"
                  value={search} maxLength={120} onChange={event => setSearch(event.target.value)} />
                <button type="submit" aria-label="Search vocabulary" disabled={busy || quizBusy}>
                  <Search size={18} aria-hidden="true" />
                </button>
              </form>
              <div ref={list} className="vocabulary-results" role="region" aria-label="Saved vocabulary results" tabIndex={0}>
                {data.words.length ? <ul className="rows">{data.words.map(word =>
                  <li key={word.id}><span><strong lang="ja">{word.term}</strong> <span lang="ja">({word.reading})</span> · {word.meaning}</span>
                    <span>{!word.dueAt || Date.parse(word.dueAt) <= Date.now() ? 'Due' :
                      <time dateTime={word.dueAt}>{new Date(word.dueAt).toLocaleDateString()}</time>}</span></li>)}</ul>
                  : <p>{appliedSearch ? 'No matching words.' : 'Add a word here or save one from Learn.'}</p>}
                {data.more && <button className="secondary" disabled={busy}
                  onClick={() => void run(() => load(page + 1, appliedSearch))}>Load more</button>}
              </div>
            </div>
            {practiceInProgress && <div className="vocabulary-practice-overlay" role="status">
              <span><Layers size={18} aria-hidden="true" /> Practice session in progress</span>
            </div>}
          </div>
        </section>
      </>}

    </div>
    {panelOpen && <aside className="vocabulary-review" aria-label="Vocabulary review" ref={reviewPanel}>
      {cards && error && <p className="feedback" role="alert">{error}</p>}
      {cards && notice && <p role="status">{notice}</p>}
      {cards && busy && <p role="status">Working…</p>}
      {flashcardPanel ?? quizPanel}
    </aside>}
  </div>;
}
