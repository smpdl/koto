export type Word = { term: string; reading: string; meaning: string; kanji: string; surface: string };
export type Analysis = { reading: string; translation: string; grammar: string; words: Word[] };
export type Conversation = { id: string; passage: string; analysis: Analysis; messages: { question: string; answer: string }[] };
export type SavedWord = { id: number; term: string; reading: string; meaning: string; excerpt: string };
export type ReviewedWord = SavedWord & { attempts: number; correct: number };
export type History = { id: string; date: string; attempts: number; correct: number };
export type Question = { term: string; field: 'meaning' | 'reading'; options: string[] };
export type Quiz = { id: string; questions: Question[] };

export async function learning<T>(action: string, input: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch('/api/learning', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, action }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) throw new Error(result?.error ?? 'Learning service is unavailable. Try again.');
  return result;
}

export type Flashcard = SavedWord & { dueAt: string | null; lastReviewId: string | null };
export const flashcardRatings = ['again', 'hard', 'good', 'easy'] as const;
export type FlashcardRating = typeof flashcardRatings[number];
export type VocabularyPage = {
  words: Flashcard[];
  more: boolean;
  due: number;
  savedCount: number;
  wordOfDay: Flashcard | null;
  week: { added: number; reviewed: number; quizAnswers: number; quizCorrect: number };
};
