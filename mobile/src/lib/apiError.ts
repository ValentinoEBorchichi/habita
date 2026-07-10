import axios from 'axios';

import type { ProblemDetails } from '@/types/api';

// Obtiene el mejor mensaje para el usuario a partir de un error de axios con ProblemDetails.
export function getApiErrorMessage(error: unknown, fallback = 'Algo salió mal. Intentá de nuevo.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ProblemDetails | undefined;
    if (data?.errors) {
      const first = Object.values(data.errors)[0]?.[0];
      if (first) return first;
    }
    if (data?.detail) return data.detail;
    if (data?.title) return data.title;
    if (!error.response) return 'Sin conexión con el servidor.';
  }
  return fallback;
}
