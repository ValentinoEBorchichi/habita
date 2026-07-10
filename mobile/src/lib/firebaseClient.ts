import { env } from './env';

// Solo la config pública de Firebase (para subir a Storage y registrar FCM desde el
// cliente). El Admin SDK / clave privada quedan en el backend.
export const firebaseConfig = {
  apiKey: env.firebase.apiKey,
  projectId: env.firebase.projectId,
  storageBucket: env.firebase.storageBucket,
} as const;

export function initFirebase(): void {
  // La inicialización se implementa en una fase posterior.
}
