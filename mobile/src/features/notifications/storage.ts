import * as SecureStore from 'expo-secure-store';

const KEY = 'habita.pushPromptSeen';

// Copia en memoria para lectura síncrona (SecureStore es asíncrono).
let seen = false;

export function pushPromptSeenSync(): boolean {
  return seen;
}

export async function loadPushPromptSeen(): Promise<boolean> {
  seen = (await SecureStore.getItemAsync(KEY)) === '1';
  return seen;
}

// El ciudadano ya vio el pedido de permiso (aceptó o lo descartó) tras su primera acción
// relevante: no se lo vuelve a interrumpir en la próxima.
export async function markPushPromptSeen(): Promise<void> {
  seen = true;
  await SecureStore.setItemAsync(KEY, '1');
}
