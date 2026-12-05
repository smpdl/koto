import { useEffect, useRef, type MouseEvent } from 'react';

export function useWorkspaceAudio(ready: boolean, enabled: boolean) {
  const audio = useRef<{ click: HTMLAudioElement; complete: HTMLAudioElement } | null>(null);
  useEffect(() => {
    if (!ready || !enabled) return;
    const clips = {
      click: new Audio('/sounds/click.mp3'),
      complete: new Audio('/sounds/quiz-complete.mp3'),
    };
    audio.current = clips;
    return () => {
      clips.click.pause();
      clips.complete.pause();
      audio.current = null;
    };
  }, [enabled, ready]);

  function sound(event: MouseEvent<HTMLDivElement>) {
    const clips = audio.current;
    if (!enabled || !clips || !(event.target instanceof Element)) return;
    const control = event.target.closest('button.primary, [data-sound]');
    if (!control || control.matches(':disabled, [aria-disabled="true"]')) return;
    try {
      const clip = control.getAttribute('data-sound') === 'complete' ? clips.complete : clips.click;
      if (clip === clips.complete) clips.click.pause();
      clip.currentTime = 0;
      void clip.play().catch(() => {});
    } catch {}
  }

  return sound;
}
