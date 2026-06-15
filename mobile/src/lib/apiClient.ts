import axios, { type AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';

import { env } from './env';

const ACCESS_TOKEN_KEY = 'habita.accessToken';

export const apiClient: AxiosInstance = axios.create({
  baseURL: `${env.apiUrl}/api`,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the stored JWT (guest or permanent) to every request.
apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function setAccessToken(token: string | null): Promise<void> {
  if (token) {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  }
}
