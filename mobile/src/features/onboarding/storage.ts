import * as SecureStore from 'expo-secure-store';

const KEY = 'habita.onboardingSeen';

// In-memory mirror so the root navigator can gate synchronously without a loop
// after onboarding completes (SecureStore is async).
let seen = false;

export function onboardingSeenSync(): boolean {
  return seen;
}

/** Loads the persisted flag into memory once at startup. */
export async function loadOnboardingSeen(): Promise<boolean> {
  seen = (await SecureStore.getItemAsync(KEY)) === '1';
  return seen;
}

/** Marks onboarding as completed (persisted + in-memory). */
export async function markOnboardingSeen(): Promise<void> {
  seen = true;
  await SecureStore.setItemAsync(KEY, '1');
}
