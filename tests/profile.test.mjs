import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onboardingInputSchema, proficiencyLevels } from '../app/onboarding/profile.ts';

const preferences = {
  showFurigana: false,
  showGrammar: false,
  showVocabulary: false,
  showNaturalExpressions: false,
};
const setup = { proficiency: 'intermediate', preferences };

test('accepts the persisted proficiency values and allows all preferences to be off', () => {
  for (const proficiency of proficiencyLevels) {
    const input = { proficiency, preferences };
    assert.deepEqual(onboardingInputSchema.parse(input), input);
  }
});

test('rejects unknown keys, partial setup, and invalid preference values', () => {
  for (const input of [
    { ...setup, user_id: 'another-account' },
    { ...setup, onboardingCompleted: true },
    { ...setup, proficiency: 'N3' },
    { ...setup, preferences: { ...preferences, extra: true } },
    { ...setup, preferences: { ...preferences, showGrammar: 'false' } },
    { ...setup, preferences: { showGrammar: false } },
    null,
  ]) {
    assert.equal(onboardingInputSchema.safeParse(input).success, false);
  }
});
