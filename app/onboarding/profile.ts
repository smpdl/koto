import { z } from 'zod';

export const proficiencyLevels = [
  'novice', 'beginner', 'intermediate', 'upper_intermediate', 'advanced',
] as const;

const preferencesSchema = z.strictObject({
  showFurigana: z.boolean(),
  showGrammar: z.boolean(),
  showVocabulary: z.boolean(),
  showNaturalExpressions: z.boolean(),
});

export const onboardingInputSchema = z.strictObject({
  proficiency: z.enum(proficiencyLevels),
  preferences: preferencesSchema,
});

export type Proficiency = (typeof proficiencyLevels)[number];
export type Preferences = z.infer<typeof preferencesSchema>;
export type OnboardingInput = z.infer<typeof onboardingInputSchema>;

export const defaultPreferences: Preferences = {
  showFurigana: true,
  showGrammar: true,
  showVocabulary: true,
  showNaturalExpressions: true,
};
