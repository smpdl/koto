import { isOnboardingInput, proficiencyLevels, type OnboardingInput, type Proficiency } from './onboarding/profile';

export const learnerStorageKey = 'koto.learner.v1';
export const levels = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type Level = typeof levels[number];

export function practiceLevel(proficiency: Proficiency): Level {
  return levels[proficiencyLevels.indexOf(proficiency)];
}

export const glossary = [
  { term: '図書館', reading: 'としょかん', meaning: 'library', kanji: '図 diagram · 書 writing · 館 building', level: 'N5' },
  { term: '勉強', reading: 'べんきょう', meaning: 'study', kanji: '勉 effort · 強 strong', level: 'N5' },
  { term: '散歩', reading: 'さんぽ', meaning: 'a walk', kanji: '散 scatter · 歩 walk', level: 'N4' },
  { term: '景色', reading: 'けしき', meaning: 'scenery', kanji: '景 view · 色 color', level: 'N4' },
  { term: '習慣', reading: 'しゅうかん', meaning: 'habit', kanji: '習 learn · 慣 become accustomed', level: 'N3' },
  { term: '集中', reading: 'しゅうちゅう', meaning: 'concentration', kanji: '集 gather · 中 center', level: 'N3' },
  { term: '余裕', reading: 'よゆう', meaning: 'room to spare', kanji: '余 surplus · 裕 abundance', level: 'N2' },
  { term: '工夫', reading: 'くふう', meaning: 'ingenuity', kanji: '工 craft · 夫 person', level: 'N2' },
  { term: '趣旨', reading: 'しゅし', meaning: 'main purpose', kanji: '趣 interest · 旨 intent', level: 'N1' },
  { term: '見解', reading: 'けんかい', meaning: 'point of view', kanji: '見 see · 解 understand', level: 'N1' },
];
export type Word = typeof glossary[number];

export const samples = [
  { title: 'An afternoon at the library', text: '今日は図書館で日本語を勉強します。', reading: 'きょうは としょかんで にほんごを べんきょうします。', translation: 'Today I’m going to study Japanese at the library.', grammar: 'で marks where the action takes place. を marks what is being studied.' },
  { title: 'A walk in the park', text: '公園を散歩して、きれいな景色を見ました。', reading: 'こうえんを さんぽして、きれいな けしきを みました。', translation: 'I took a walk in the park and saw some beautiful scenery.', grammar: 'The て form in 散歩して connects two actions in sequence.' },
];

export type Answer = { term: string; correct: boolean };
export type Session = { date: string; answers: Answer[] };
export type Learner = { version: 1; level: Level; saved: string[]; history: Session[]; onboarding?: OnboardingInput; legacyDecision?: 'imported' | 'declined' };
export const defaultLearner: Learner = { version: 1, level: 'N5', saved: [], history: [] };

export function readLearner(value: string | null): Learner {
  try {
    const data = JSON.parse(value ?? 'null') as Learner | null;
    if (data?.version !== 1 || !levels.includes(data.level) || !Array.isArray(data.saved) ||
        !data.saved.every(term => glossary.some(word => word.term === term)) ||
        !Array.isArray(data.history) || !data.history.every(session => session &&
          typeof session.date === 'string' && Number.isFinite(Date.parse(session.date)) &&
          Array.isArray(session.answers) && session.answers.every(answer => answer &&
            typeof answer.correct === 'boolean' && glossary.some(word => word.term === answer.term)))) return defaultLearner;
    return { ...data, saved: [...new Set(data.saved)], onboarding: isOnboardingInput(data.onboarding) ? data.onboarding : undefined };
  } catch {
    return defaultLearner;
  }
}
