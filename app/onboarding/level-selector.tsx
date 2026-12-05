import { proficiencyLevels, type Proficiency } from './profile';

export type LevelChoice = Proficiency | 'unsure' | '';

const levels: Record<Proficiency, [string, string]> = {
  novice: ['Novice', 'I’m learning kana and a few words.'],
  beginner: ['Beginner', 'I understand simple sentences and common kanji.'],
  intermediate: ['Intermediate', 'I can talk and read about familiar topics.'],
  upper_intermediate: ['Upper intermediate', 'I follow everyday conversations and longer texts.'],
  advanced: ['Advanced', 'I understand complex Japanese and want to refine my expression.'],
};

export function LevelSelector({ level, onChange, onboarding = false, disabled }: {
  level: LevelChoice;
  onChange: (value: LevelChoice) => void;
  onboarding?: boolean;
  disabled: boolean;
}) {
  return <fieldset disabled={disabled}>
    <legend className={onboarding ? 'sr-only' : undefined}>Japanese level</legend>
    <div className="setup-choices">
      {proficiencyLevels.map(value => <label key={value} className="setup-choice">
        <input type="radio" name="proficiency" checked={level === value} onChange={() => onChange(value)} />
        <span>{levels[value][0]}{onboarding && <small>{levels[value][1]}</small>}</span>
      </label>)}
      {onboarding && <label className="setup-choice">
        <input type="radio" name="proficiency" checked={level === 'unsure'} onChange={() => onChange('unsure')} />
        <span>I’m not sure<small>Start with the novice level.</small></span>
      </label>}
    </div>
  </fieldset>;
}
