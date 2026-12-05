import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { readLearnerProfile } from '../auth/learner-profile';
import type { client } from '../auth/session';
import { glossary, proficiencyToLevel } from '../data';

type Database = Awaited<ReturnType<typeof client>>;

const vocabularyLimit = 12;
const savedVocabularySchema = z.array(z.object({
  mastery: z.number().int().min(0).max(5).optional(),
  vocabulary: z.object({ term: z.string(), reading: z.string().nullable(), gloss: z.string().nullable() }),
}));

export async function readPracticeLearnerContext(
  db: Database, userId: string, browserSavedTerms: readonly string[] = [],
) {
  const profile = await readLearnerProfile(db, userId);
  if (!profile) return null;

  // Main's learning schema restricts vocabulary access to the service role.
  const key = process.env.SUPABASE_SECRET_KEY;
  const vocabularyDb = key
    ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : db;
  const deployed = await vocabularyDb.from('user_vocabulary')
    .select('vocabulary!inner(term, reading, gloss:meaning)')
    .eq('user_id', userId)
    .order('vocabulary_id', { ascending: false })
    .limit(vocabularyLimit);
  // Support projects that use the vocabulary columns defined in BACKEND_SPEC.md.
  const { data, error } = deployed.error?.code === '42703'
    ? await vocabularyDb.from('user_vocabulary')
        .select('mastery, vocabulary!inner(term:lemma, reading, gloss)')
        .eq('user_id', userId)
        .order('mastery').order('created_at', { ascending: false })
        .limit(vocabularyLimit)
    : deployed;
  // Some deployments restrict direct access to saved vocabulary. Browser terms are still available.
  if (error && !['PGRST205', '42P01', '42703', '42501'].includes(error.code)) {
    throw new Error('Could not load saved vocabulary', { cause: error });
  }

  const persisted = savedVocabularySchema.parse(data ?? []).map(({ mastery, vocabulary }) => ({
    term: vocabulary.term,
    reading: vocabulary.reading ?? '',
    gloss: vocabulary.gloss ?? '',
    mastery: mastery ?? null,
  }));
  const browser = glossary
    .filter(word => browserSavedTerms.includes(word.term) && !persisted.some(entry => entry.term === word.term))
    .map(word => ({ term: word.term, reading: word.reading, gloss: word.meaning, mastery: null }));

  return {
    level: proficiencyToLevel[profile.proficiency],
    preferences: profile.preferences,
    vocabulary: [...persisted, ...browser].slice(0, vocabularyLimit),
  };
}
