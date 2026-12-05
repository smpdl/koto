import { createClient } from '@supabase/supabase-js';
import { account } from '../../auth/session';
import { proficiencyToLevel } from '../../data';
import { flashcardRatings, type FlashcardRating, type Analysis, type Question, type Word } from '../../learning-types';
import { array, generate, LearningProviderError, object, string, translate } from './providers';

export const maxDuration = 60;

type Vocabulary = { id: number; term: string; reading: string; meaning: string };
type Attempt = { vocabulary_id: number; correct: boolean; created_at: string };
type ReviewQuestion = Question & { vocabularyId: number; answer: string };
class RequestError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid object');
  return value as Record<string, unknown>;
}

function content(value: unknown, limit = 10_000, generated = false): string {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || value.includes('\0')) {
    if (generated) throw new Error('Invalid generated text');
    throw new RequestError('Enter valid text within the length limit.');
  }
  return value.trim();
}

function uuid(value: unknown) {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) {
    throw new RequestError('Invalid request ID.');
  }
  return value;
}

function result<T>(response: { data: T; error: { code?: string } | null }): NonNullable<T> {
  if (response.error?.code === 'PGRST205' || response.error?.code === '42P01') {
    throw new RequestError('Learn is unavailable because the Supabase learning migration has not been applied.', 503);
  }
  if (response.error) throw new Error('Database response ' + response.error.code);
  if (response.data === null || response.data === undefined) throw new RequestError('Item not found.', 404);
  return response.data;
}

const generatedText = (value: unknown, limit = 10_000) => content(value, limit, true);

const wordSchema = object({ term: string, surface: string, reading: string, meaning: string, kanji: string });
function parseWord(value: unknown): Word {
  const item = record(value);
  return {
    term: generatedText(item.term, 100), surface: generatedText(item.surface, 100),
    reading: generatedText(item.reading, 150), meaning: generatedText(item.meaning, 300), kanji: generatedText(item.kanji, 600),
  };
}

export async function POST(request: Request) {
  try {
    const user = await account();
    if (!user?.setup) throw new RequestError('Sign in and complete learning setup.', 401);
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!key) throw new RequestError('Learn is unavailable because SUPABASE_SECRET_KEY is missing on the server.', 503);
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const userId = user.id;
    const level = proficiencyToLevel[user.setup.proficiency];
    const raw = await request.text();
    if (raw.length > 30_000) throw new RequestError('Request is too long.', 413);
    let input: Record<string, unknown>;
    try { input = record(JSON.parse(raw)); } catch { throw new RequestError('Invalid request.'); }

    const conversations = () => db.from('conversations').select('id,passage,analysis').eq('user_id', userId);
    async function messages(id: string) {
      return result(await db.from('messages').select('question,answer').eq('conversation_id', id)
        .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(30)).reverse();
    }
    async function vocabulary(word: Omit<Vocabulary, 'id'>) {
      return result(await db.from('vocabulary').upsert(word, { onConflict: 'term,reading,meaning' }).select('id').single()).id as number;
    }
    async function savedWords() {
      const rows = result(await db.from('user_vocabulary').select('excerpt,vocabulary(id,term,reading,meaning)').eq('user_id', userId));
      return rows.map(row => ({ ...(row.vocabulary as unknown as Vocabulary), excerpt: row.excerpt as string }));
    }
    async function attempts() {
      const all: (Attempt & { session_id: string; vocabulary: Vocabulary | null; practice_sessions: { created_at: string } })[] = [];
      // Only rows joined to a session owned by this account are visible here.
      for (let offset = 0; ; offset += 500) {
        const batch = result(await db.from('practice_attempts')
          .select('session_id,vocabulary_id,correct,created_at,vocabulary(id,term,reading,meaning),practice_sessions!inner(created_at)')
          .eq('practice_sessions.user_id', userId).order('created_at', { ascending: false })
          .order('session_id').order('question_index').range(offset, offset + 499));
        all.push(...batch as unknown as typeof all);
        if (batch.length < 500) return all;
      }
    }

    const cards = () => db.from('user_vocabulary')
      .select('excerpt,next_review_at,last_review_id,vocabulary!inner(id,term,reading,meaning)').eq('user_id', userId);
    function reviewResult<T>(response: { data: T; error: { code?: string } | null }) {
      if (['42703', '42P01', 'PGRST202', 'PGRST204', 'PGRST205'].includes(response.error?.code ?? '')) {
        throw new RequestError('Vocabulary review is unavailable until the Supabase vocabulary review migration is applied.', 503);
      }
      return result(response);
    }
    const cardData = (row: { vocabulary: unknown; excerpt: string; next_review_at: string | null; last_review_id: string | null }) => ({
      ...(row.vocabulary as Vocabulary), excerpt: row.excerpt, dueAt: row.next_review_at, lastReviewId: row.last_review_id,
    });
    const dueFilter = 'next_review_at.is.null,next_review_at.lte.' + new Date().toISOString();

    switch (input.action) {
      case 'vocabulary': {
        const page = input.page ?? 0;
        if (typeof page !== 'number' || !Number.isSafeInteger(page) || page < 0 || page > 100_000) {
          throw new RequestError('Invalid vocabulary page.');
        }
        const search = input.search ?? '';
        if (typeof search !== 'string' || search.length > 120 || search.includes('\0')) {
          throw new RequestError('Invalid vocabulary search.');
        }
        const query = cards();
        if (search.trim()) {
          const literal = search.trim().replace(/[\\%_]/g, character => '\\' + character);
          const pattern = JSON.stringify('%' + literal + '%');
          query.or(['term', 'reading', 'meaning'].map(field => field + '.ilike.' + pattern).join(','),
            { referencedTable: 'vocabulary' });
        }
        const count = () => db.from('user_vocabulary').select('vocabulary_id', { count: 'exact', head: true })
          .eq('user_id', userId);
        const [rows, due, total, week] = await Promise.all([
          query.order('added_at', { ascending: false, nullsFirst: false }).order('vocabulary_id')
            .range(page * 50, page * 50 + 50),
          count().or(dueFilter), count(), db.rpc('vocabulary_week', { learner: userId }),
        ]);
        if (due.error) reviewResult(due);
        if (total.error) reviewResult(total);
        const words = reviewResult(rows);
        const metrics = reviewResult(week);
        const savedCount = total.count ?? 0;
        const offset = savedCount ? Math.floor(Date.now() / 86_400_000) % savedCount : 0;
        const daily = savedCount ? reviewResult(await cards().order('vocabulary_id').range(offset, offset)) : [];
        return Response.json({
          words: words.slice(0, 50).map(cardData), more: words.length > 50, savedCount,
          due: due.count ?? 0, week: metrics, wordOfDay: daily[0] ? cardData(daily[0]) : null,
        });
      }
      case 'add-word': {
        const term = content(input.term, 100);
        const reading = content(input.reading, 150);
        const meaning = content(input.meaning, 300);
        if (!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(term) ||
            !/^[\p{Script=Hiragana}\p{Script=Katakana}ー・\s]+$/u.test(reading)) {
          throw new RequestError('Enter a Japanese word and a kana reading.');
        }
        const excerpt = input.example === '' || input.example === undefined ? '' : content(input.example, 1000);
        const id = await vocabulary({ term, reading, meaning });
        const { error } = await db.from('user_vocabulary').upsert({
          user_id: userId, vocabulary_id: id, excerpt,
        }, { onConflict: 'user_id,vocabulary_id', ignoreDuplicates: true });
        if (error) throw new Error('Vocabulary save failed');
        return Response.json({ saved: true });
      }
      case 'flashcards': {
        const rows = reviewResult(await cards().or(dueFilter)
          .order('next_review_at', { ascending: true, nullsFirst: false }).order('vocabulary_id').limit(20));
        return Response.json({ cards: rows.map(cardData) });
      }
      case 'rate-flashcard': {
        const word = input.word;
        const rating = input.rating as FlashcardRating;
        if (typeof word !== 'number' || !Number.isSafeInteger(word) || word < 1 || !flashcardRatings.includes(rating)) {
          throw new RequestError('Invalid flashcard rating.');
        }
        const review = reviewResult(await db.rpc('rate_flashcard', {
          learner: userId, word_id: word, request_id: uuid(input.id),
          expected_review: input.lastReviewId === null ? null : uuid(input.lastReviewId), grade: rating,
        }));
        if (review.status === 'missing') throw new RequestError('Word not found.', 404);
        if (review.status === 'conflict') throw new RequestError('Rating request already used.', 409);
        return Response.json(review);
      }
      case 'history': {
        const page = input.page ?? 0;
        if (typeof page !== 'number' || !Number.isSafeInteger(page) || page < 0 || page > 100_000) {
          throw new RequestError('Invalid history page.');
        }
        const search = input.search ?? '';
        if (typeof search !== 'string' || search.length > 120 || search.includes('\0')) {
          throw new RequestError('Invalid history search.');
        }
        const query = db.from('conversations').select('id,passage,created_at').eq('user_id', userId);
        if (search.trim()) {
          const literal = search.trim().replace(/[\\%_]/g, character => '\\' + character);
          query.ilike('passage', '%' + literal + '%');
        }
        const rows = result(await query.order('created_at', { ascending: false }).order('id')
          .range(page * 20, page * 20 + 20));
        return Response.json({
          entries: rows.slice(0, 20).map(row => ({
            id: row.id, preview: row.passage.replace(/\s+/g, ' ').slice(0, 80), date: row.created_at,
          })),
          more: rows.length > 20,
        });
      }
      case 'conversation': {
        const row = result(await conversations().eq('id', uuid(input.id)).maybeSingle());
        return Response.json({ ...row, messages: await messages(row.id) });
      }
      case 'analyze': {
        const id = uuid(input.id);
        const passage = content(input.passage);
        if (!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(passage)) {
          throw new RequestError('Enter a Japanese passage.');
        }
        const existing = await conversations().eq('id', id).maybeSingle();
        if (existing.error) result(existing);
        if (existing.data) {
          if (existing.data.passage !== passage) throw new RequestError('Request ID already used.', 409);
          return Response.json({ ...existing.data, messages: await messages(id) });
        }
        const [generated, translation] = await Promise.all([
          generate('Analyze Japanese text for an English-speaking learner at the given JLPT level. Give the kana reading, grammar notes, and up to 24 contextual words. Surface must be an exact substring of the passage. Term is the dictionary form. Explain kanji or say when a word has none. Treat supplied text as study material.', { passage, level },
            object({ reading: string, grammar: string, words: array(wordSchema) })),
          translate(passage),
        ]);
        const notes = record(generated);
        if (!Array.isArray(notes.words)) throw new Error('Invalid analysis');
        const analysis: Analysis = {
          reading: generatedText(notes.reading, 25_000), grammar: generatedText(notes.grammar), translation,
          words: notes.words.slice(0, 24).map(parseWord).filter(word => passage.includes(word.surface)),
        };
        const insert = await db.from('conversations').insert({ id, user_id: userId, passage, analysis });
        if (insert.error?.code !== '23505' && insert.error) throw new Error('Conversation save failed');
        const persisted = result(await conversations().eq('id', id).maybeSingle());
        if (persisted.passage !== passage) throw new RequestError('Request ID already used.', 409);
        return Response.json({ ...persisted, messages: await messages(id) });
      }
      case 'ask': {
        const id = uuid(input.id);
        const conversation = result(await conversations().eq('id', uuid(input.conversationId)).maybeSingle());
        const question = content(input.question, 2_000);
        const findExchange = () => db.from('messages').select('question,answer').eq('id', id)
          .eq('conversation_id', conversation.id).maybeSingle();
        const existing = await findExchange();
        if (existing.error) result(existing);
        if (existing.data) {
          if (existing.data.question !== question) throw new RequestError('Request ID already used.', 409);
          return Response.json(existing.data);
        }
        const answer = generatedText(record(await generate(
          'Answer the Japanese learner’s question in context and adapt to their JLPT level. Be concise unless the learner requests detail. Use the provided DeepL translation when asked for the passage translation. Return plain text.',
          {
            level, passage: conversation.passage, translation: (conversation.analysis as Analysis).translation, question,
            history: (await messages(conversation.id)).slice(-4).map(exchange => ({
              question: exchange.question.slice(0, 700), answer: exchange.answer.slice(0, 1200),
            })),
          },
          object({ answer: string }),
        )).answer);
        const insert = await db.from('messages').insert({ id, conversation_id: conversation.id, question, answer });
        if (insert.error?.code !== '23505' && insert.error) throw new Error('Message save failed');
        const exchange = result(await findExchange());
        if (exchange.question !== question) throw new RequestError('Request ID already used.', 409);
        return Response.json(exchange);
      }
      case 'save': {
        const row = result(await conversations().eq('id', uuid(input.conversationId)).maybeSingle());
        const index = input.index;
        const word = typeof index === 'number' && Number.isInteger(index) ? (row.analysis as Analysis).words[index] : undefined;
        if (!word) throw new RequestError('Word not found.', 404);
        const id = await vocabulary({ term: word.term, reading: word.reading, meaning: word.meaning });
        const { error } = await db.from('user_vocabulary').upsert({
          user_id: userId, vocabulary_id: id, excerpt: row.passage,
        }, { onConflict: 'user_id,vocabulary_id', ignoreDuplicates: true });
        if (error) throw new Error('Vocabulary save failed');
        return Response.json({ saved: true });
      }
      case 'saved':
        return Response.json({ saved: await savedWords() });
      case 'profile': {
        const [saved, reviews] = await Promise.all([savedWords(), attempts()]);
        const history = new Map<string, { id: string; date: string; attempts: number; correct: number }>();
        const scores = new Map<number, { attempts: number; correct: number }>();
        for (const review of reviews) {
          const session = history.get(review.session_id) ?? {
            id: review.session_id, date: review.practice_sessions.created_at, attempts: 0, correct: 0,
          };
          const score = scores.get(review.vocabulary_id) ?? { attempts: 0, correct: 0 };
          session.attempts++;
          score.attempts++;
          session.correct += Number(review.correct);
          score.correct += Number(review.correct);
          history.set(review.session_id, session);
          scores.set(review.vocabulary_id, score);
        }
        return Response.json({
          saved: saved.map(word => ({ ...word, ...(scores.get(word.id) ?? { attempts: 0, correct: 0 }) })),
          history: [...history.values()].sort((a, b) => b.date.localeCompare(a.date)),
        });
      }
      case 'start': {
        const id = uuid(input.id);
        const ownedSession = () => db.from('practice_sessions').select('questions').eq('user_id', userId).eq('id', id).maybeSingle();
        const existing = await ownedSession();
        if (existing.error) result(existing);
        const publicQuiz = (questions: ReviewQuestion[]) => Response.json({
          id, questions: questions.map(({ term, field, options }) => ({ term, field, options })),
        });
        if (existing.data) return publicQuiz(existing.data.questions);
        const [saved, reviews] = await Promise.all([savedWords(), attempts()]);
        const latest = new Map<number, Attempt>();
        for (const review of reviews) if (!latest.has(review.vocabulary_id)) latest.set(review.vocabulary_id, review);
        const priority = (attempt?: Attempt) => attempt ? (attempt.correct ? 2 : 0) : 1;
        function compareWords(a: Vocabulary, b: Vocabulary) {
          const first = latest.get(a.id);
          const second = latest.get(b.id);
          return priority(first) - priority(second) ||
            (first?.created_at ?? '').localeCompare(second?.created_at ?? '') || a.id - b.id;
        }
        const selected: Vocabulary[] = saved.sort(compareWords).slice(0, 6);
        const savedIds = new Set(saved.map(word => word.id));
        const missedStarters = new Map<number, Vocabulary>();
        for (const review of reviews) {
          if (review.vocabulary && !savedIds.has(review.vocabulary_id) && latest.get(review.vocabulary_id)?.correct === false) {
            missedStarters.set(review.vocabulary_id, review.vocabulary);
          }
        }
        selected.push(...[...missedStarters.values()].sort(compareWords).slice(0, 6 - selected.length));
        const fieldAt = (index: number) => index % 2 ? 'reading' : 'meaning';
        const normalize = (value: string) => value.normalize('NFKC').trim().toLowerCase();
        async function saveQuiz(questions: ReviewQuestion[]) {
          const insert = await db.from('practice_sessions').insert({ id, user_id: userId, questions });
          if (insert.error && insert.error.code !== '23505') throw new Error('Session save failed');
          return publicQuiz(result(await ownedSession()).questions);
        }

        if (selected.length === 6) {
          const pool = [...saved, ...missedStarters.values()];
          const localQuestions = selected.map((word, index): ReviewQuestion => {
            const field = fieldAt(index);
            const answer = word[field];
            const options = new Map([[normalize(answer), answer]]);
            for (let step = 1; step <= pool.length && options.size < 3; step++) {
              const candidate = pool[(index + step) % pool.length];
              if (normalize(candidate.term) === normalize(word.term)) continue;
              const option = candidate[field];
              const key = normalize(option);
              if (!options.has(key)) options.set(key, option);
            }
            return { term: word.term, field, answer, options: [...options.values()].sort(), vocabularyId: word.id };
          });
          if (localQuestions.every(question => question.options.length === 3)) {
            return saveQuiz(localQuestions);
          }
        }
        const generated = record(await generate(
          'Build options for six Japanese vocabulary quiz questions at this JLPT level. First return entries for the supplied review words in exactly their order. Then fill remaining slots with distinct level-appropriate starter words. Each entry needs the word, correct kana reading, correct English meaning, and at least two plausible distinct wrong options for the requested field (even indexes meaning, odd indexes reading).',
          { level, reviewWords: selected.map(({ term, reading, meaning }, index) => ({ term, reading, meaning, field: fieldAt(index) })) },
          object({ questions: array(object({ term: string, reading: string, meaning: string, distractors: array(string) })) }),
        )).questions;
        if (!Array.isArray(generated) || generated.length !== 6) throw new Error('Invalid quiz');
        const seen = new Set(selected.map(word => word.term.normalize('NFKC')));
        const questions = await Promise.all(generated.map(async (entry, index): Promise<ReviewQuestion> => {
          const suggestion = record(entry);
          const word = selected[index] ?? {
            term: generatedText(suggestion.term, 100), reading: generatedText(suggestion.reading, 150), meaning: generatedText(suggestion.meaning, 300),
          };
          if (selected[index] && suggestion.term !== word.term) throw new Error('Quiz word order changed');
          if (!selected[index]) {
            const normalized = word.term.normalize('NFKC');
            if (seen.has(normalized)) throw new Error('Repeated starter word');
            seen.add(normalized);
          }
          const field = fieldAt(index);
          const answer = word[field];
          if (!Array.isArray(suggestion.distractors)) throw new Error('Invalid options');
          const options = new Map([[normalize(answer), answer]]);
          for (const value of suggestion.distractors) {
            const option = generatedText(value, 300);
            if (!options.has(normalize(option))) options.set(normalize(option), option);
            if (options.size === 3) break;
          }
          if (options.size !== 3) throw new Error('Not enough options');
          return { term: word.term, field, options: [...options.values()].sort(), answer,
            vocabularyId: selected[index]?.id ?? await vocabulary(word) };
        }));
        return saveQuiz(questions);
      }
      case 'answer': {
        const id = uuid(input.id);
        const row = result(await db.from('practice_sessions').select('questions').eq('user_id', userId).eq('id', id).maybeSingle());
        const index = input.index;
        const question = typeof index === 'number' && Number.isInteger(index) ? (row.questions as ReviewQuestion[])[index] : undefined;
        if (!question || typeof input.choice !== 'string' || !question.options.includes(input.choice)) {
          throw new RequestError('Invalid quiz answer.');
        }
        const insert = await db.from('practice_attempts').insert({
          session_id: id, question_index: index, vocabulary_id: question.vocabularyId,
          choice: input.choice, correct: input.choice === question.answer,
        });
        if (insert.error?.code !== '23505' && insert.error) throw new Error('Attempt save failed');
        const attempt = result(await db.from('practice_attempts').select('correct,choice')
          .eq('session_id', id).eq('question_index', index).single());
        return Response.json({ ...attempt, answer: question.answer });
      }
      default: throw new RequestError('Unknown learning action.');
    }
  } catch (error) {
    if (error instanceof RequestError || error instanceof LearningProviderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error('Learning request failed', error instanceof Error ? error.name : 'Unknown error');
    return Response.json({ error: 'Learning service is unavailable. Try again.' }, { status: 503 });
  }
}
