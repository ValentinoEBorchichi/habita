import { env } from './env';

/**
 * Firebase client skeleton.
 *
 * Only the public web config lives here (used for Storage uploads and FCM
 * registration from the client). The Admin SDK / private key stays on the
 * backend. Initialization is wired up in a later phase.
 */
export const firebaseConfig = {
  apiKey: env.firebase.apiKey,
  projectId: env.firebase.projectId,
  storageBucket: env.firebase.storageBucket,
} as const;

export function initFirebase(): void {
  // Initialization (getApp/initializeApp) is implemented in a later phase.
}
