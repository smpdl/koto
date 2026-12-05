import { glossary } from './learning-content';
import { isOnboardingInput, type Proficiency, type OnboardingInput } from './onboarding/profile';

export const learnerStorageKey = 'koto.learner.v1';
export const levels = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type Level = typeof levels[number];

export const proficiencyToLevel: Record<Proficiency, Level> = {
  novice: 'N5',
  beginner: 'N4',
  intermediate: 'N3',
  upper_intermediate: 'N2',
  advanced: 'N1',
};

export type Answer = { term: string; correct: boolean };
export type Session = { date: string; answers: Answer[] };
export type Learner = { version: 1; level: Level; saved: string[]; history: Session[]; onboarding?: OnboardingInput };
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
