'use client';

import { useRef, useState } from 'react';
import type { OnboardingInput } from './profile';

export function useSaveSetup() {
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<'expired' | 'failed'>();
  const [saved, setSaved] = useState(false);

  async function save(setup: OnboardingInput) {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    setError(undefined);
    setSaved(false);
    try {
      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(setup),
      });
      if (response.status === 401) {
        setError('expired');
        return false;
      }
      if (!response.ok || !(await response.json()).saved) throw new Error('Save failed');
      setSaved(true);
      return true;
    } catch {
      setError('failed');
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return { save, saving, saved, error };
}
