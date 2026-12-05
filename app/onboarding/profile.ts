export const proficiencyLevels = [
  'novice', 'beginner', 'intermediate', 'upper_intermediate', 'advanced',
] as const;

export const preferenceKeys = [
  'showFurigana', 'showGrammar', 'showVocabulary', 'showNaturalExpressions',
] as const;

export type Proficiency = (typeof proficiencyLevels)[number];
export type Preference = (typeof preferenceKeys)[number];
export type Preferences = Record<Preference, boolean>;

export type OnboardingInput = {
  proficiency: Proficiency;
  preferences: Preferences;
};

export const defaultPreferences: Preferences = {
  showFurigana: true,
  showGrammar: true,
  showVocabulary: true,
  showNaturalExpressions: true,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isOnboardingInput(value: unknown): value is OnboardingInput {
  if (!isRecord(value) || Object.keys(value).length !== 2) return false;

  const { proficiency, preferences } = value;
  return proficiencyLevels.some((level) => level === proficiency)
    && isRecord(preferences)
    && Object.keys(preferences).length === preferenceKeys.length
    && preferenceKeys.every((key) => typeof preferences[key] === 'boolean');
}
