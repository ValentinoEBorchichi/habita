import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import * as SecureStore from 'expo-secure-store';

import type { AuthResponse } from '@/types/api';

import { env } from './env';

const ACCESS_TOKEN_KEY = 'habita.accessToken';
const REFRESH_TOKEN_KEY = 'habita.refreshToken';

export const apiClient: AxiosInstance = axios.create({
  baseURL: `${env.apiUrl}/api`,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function setAccessToken(token: string | null): Promise<void> {
  if (token) await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
  else await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function setRefreshToken(token: string | null): Promise<void> {
  if (token) await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  else await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}

// Guarda el par de tokens que devuelve cualquier endpoint de /auth.
export async function storeTokens(auth: AuthResponse): Promise<void> {
  await setAccessToken(auth.accessToken);
  await setRefreshToken(auth.refreshToken);
}

export async function clearTokens(): Promise<void> {
  await setAccessToken(null);
  await setRefreshToken(null);
}

// El AuthProvider registra un callback para cerrar la sesión cuando el refresh
// token deja de ser válido.
let onAuthFailure: (() => void) | null = null;
export function setOnAuthFailure(handler: (() => void) | null): void {
  onAuthFailure = handler;
}

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Un único refresh en curso, compartido por todas las peticiones encoladas.
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    // Llamada axios pelada (sin interceptores) para que un 401 acá no recurra.
    const { data } = await axios.post<AuthResponse>(
      `${env.apiUrl}/api/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 15000 },
    );
    await storeTokens(data);
    return data.accessToken;
  } catch {
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as
      | (AxiosRequestConfig & { _retry?: boolean })
      | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';

    const isAuthCall = url.includes('/auth/');
    if (status !== 401 || !original || original._retry || isAuthCall) {
      return Promise.reject(error);
    }

    original._retry = true;

    refreshPromise ??= refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
    const newToken = await refreshPromise;

    if (!newToken) {
      await clearTokens();
      onAuthFailure?.();
      return Promise.reject(error);
    }

    const headers = (original.headers ??= {}) as Record<string, string>;
    headers.Authorization = `Bearer ${newToken}`;
    return apiClient(original as InternalAxiosRequestConfig);
  },
);
