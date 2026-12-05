import { useState, type ReactNode } from 'react';
import type { Preferences } from './profile';
import styles from './onboarding.module.css';

function ExampleSection({ enabled, title, children }: {
  enabled: boolean;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.reveal} inert={!enabled} aria-hidden={!enabled}>
      <div className={styles.revealClip}>
        <div className={styles.exampleSection}>
          <h3>{title}</h3>
          <p>{children}</p>
        </div>
      </div>
    </div>
  );
}

export function ResponsePreview({ preferences }: { preferences: Preferences }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={styles.preview}>
      <button type="button" className={styles.previewToggle} aria-expanded={expanded}
        aria-controls="example-response" onClick={() => setExpanded((current) => !current)}>
        {expanded ? 'Hide example' : 'See an example response'}
        <span className={styles.previewArrow} aria-hidden="true">↓</span>
      </button>
      <div id="example-response" className={styles.reveal} inert={!expanded} aria-hidden={!expanded}
        role="region" aria-labelledby="example-heading">
        <div className={styles.revealClip}>
          <div className={styles.example}>
            <h2 id="example-heading" className={styles.visuallyHidden}>Example response</h2>
            <p className={styles.exampleJapanese} lang="ja">
              <ruby>日本語<rt aria-hidden={!preferences.showFurigana}>にほんご</rt></ruby>を<ruby>学<rt aria-hidden={!preferences.showFurigana}>まな</rt></ruby>ぶ。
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
      </div>
    </div>
  );
}
