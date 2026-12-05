import { useEffect, useState } from 'react';
import { defaultLearner, learnerStorageKey, readLearner } from './data';

export function useLearnerStorage(accountId: string) {
  const storageKey = `${learnerStorageKey}.${accountId}`;
  const [learner, setLearner] = useState(defaultLearner);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const stored = readLearner(localStorage.getItem(storageKey));
      setLearner(stored);
    } catch { setStorageError(true); }
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(learner));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    }
  }, [learner, ready, storageKey]);

  return { learner, setLearner, ready, storageError };
}
