import { useId, useState, type ReactNode } from 'react';
import type { Preferences } from './profile';
import styles from './onboarding.module.css';

function ExampleSection({ enabled, title, children }: {
  enabled: boolean;
  title: string;
  children: ReactNode;
}) {
  if (!enabled) return null;
  return <div className={styles.exampleSection}>
    <h3>{title}</h3>
    <p>{children}</p>
  </div>;
}

export function ResponsePreview({ preferences }: { preferences: Preferences }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <div>
      <button type="button" className={`secondary ${styles.previewToggle}`} aria-expanded={expanded}
        aria-controls={id} onClick={() => setExpanded(current => !current)}>
        {expanded ? 'Hide example' : 'See an example response'}
        <span className={styles.previewArrow} aria-hidden="true">↓</span>
      </button>
      <div id={id} className={styles.example} hidden={!expanded} role="region" aria-label="Example response">
        <p className={styles.exampleJapanese} lang="ja">
          {preferences.showFurigana
            ? <><ruby>日本語<rt>にほんご</rt></ruby>を<ruby>学<rt>まな</rt></ruby>ぶ。</>
            : '日本語を学ぶ。'}
        </p>
        <p className={styles.exampleTranslation}>To learn Japanese.</p>
        <ExampleSection enabled={preferences.showVocabulary} title="Vocabulary">
          <span lang="ja">学ぶ</span> — to learn
        </ExampleSection>
        <ExampleSection enabled={preferences.showGrammar} title="Grammar">
          <span lang="ja">を</span> marks the object of the verb.
        </ExampleSection>
        <ExampleSection enabled={preferences.showNaturalExpressions} title="Natural expressions">
          <span lang="ja">日本語を勉強する。</span>
        </ExampleSection>
      </div>
    </div>
  );
}
