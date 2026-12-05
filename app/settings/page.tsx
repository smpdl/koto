'use client';

import { useInteractionSounds } from '../workspace';

export default function Settings() {
  const { enabled, setEnabled } = useInteractionSounds();
  return <>
    <h1 className="sr-only">Settings</h1>
    <section className="card section-card setting">
      <div><h2 id="sound-label">Interaction sounds</h2><p id="sound-description">Play quiet cues for navigation, actions, and quiz completion.</p></div>
      <button type="button" className="sound-switch" role="switch" aria-checked={enabled} aria-labelledby="sound-label" aria-describedby="sound-description" onClick={() => setEnabled(!enabled)}><span aria-hidden="true" /></button>
    </section>
  </>;
}
