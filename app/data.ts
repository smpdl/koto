import type { Proficiency } from './onboarding/profile';

export const levels = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type Level = typeof levels[number];

export const proficiencyToLevel: Record<Proficiency, Level> = {
  novice: 'N5',
  beginner: 'N4',
  intermediate: 'N3',
  upper_intermediate: 'N2',
  advanced: 'N1',
};
