// Acceso centralizado a las variables de entorno públicas (prefijo EXPO_PUBLIC_).
export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5000',
  signalrUrl:
    process.env.EXPO_PUBLIC_SIGNALR_URL ?? 'http://localhost:5000/hubs/reports',
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  },
} as const;
