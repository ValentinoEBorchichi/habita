import { useCallback, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

const ATTEMPTS_KEY = 'habita.login.attempts';
const LOCKED_UNTIL_KEY = 'habita.login.lockedUntil';
const MAX_ATTEMPTS = 3;
const LOCK_MS = 5 * 60 * 1000;

/**
 * Client-side login throttling: after 3 failed attempts the form locks for 5 minutes.
 * State is persisted so it survives app restarts.
 */
export function useLoginLockout() {
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    (async () => {
      const stored = await SecureStore.getItemAsync(LOCKED_UNTIL_KEY);
      if (stored) setLockedUntil(Number(stored));
    })();
  }, []);

  // Countdown tick while locked. When not locked, remainingMs is already 0
  // (set wherever lockedUntil is cleared), so the effect just no-ops.
  useEffect(() => {
    if (!lockedUntil) return;
    const tick = () => {
      const left = lockedUntil - Date.now();
      if (left <= 0) {
        setLockedUntil(null);
        setRemainingMs(0);
        void SecureStore.deleteItemAsync(LOCKED_UNTIL_KEY);
        void SecureStore.deleteItemAsync(ATTEMPTS_KEY);
      } else {
        setRemainingMs(left);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const recordFailure = useCallback(async () => {
    const current = Number((await SecureStore.getItemAsync(ATTEMPTS_KEY)) ?? '0') + 1;
    if (current >= MAX_ATTEMPTS) {
      const until = Date.now() + LOCK_MS;
      await SecureStore.setItemAsync(LOCKED_UNTIL_KEY, String(until));
      await SecureStore.deleteItemAsync(ATTEMPTS_KEY);
      setLockedUntil(until);
    } else {
      await SecureStore.setItemAsync(ATTEMPTS_KEY, String(current));
    }
  }, []);

  const reset = useCallback(async () => {
    await SecureStore.deleteItemAsync(ATTEMPTS_KEY);
    await SecureStore.deleteItemAsync(LOCKED_UNTIL_KEY);
    setLockedUntil(null);
    setRemainingMs(0);
  }, []);

  const isLocked = remainingMs > 0;
  const remainingSeconds = Math.ceil(remainingMs / 1000);

  return { isLocked, remainingSeconds, recordFailure, reset };
}
