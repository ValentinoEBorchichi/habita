/**
 * Centralized access to public environment variables.
 * All client-exposed vars use the EXPO_PUBLIC_ prefix (see .env.example).
 */
export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5000',
  signalrUrl:
    process.env.EXPO_PUBLIC_SIGNALR_URL ?? 'http://localhost:5000/hubs/alerts',
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  },
} as const;
