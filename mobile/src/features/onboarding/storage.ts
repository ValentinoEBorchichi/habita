import * as SecureStore from 'expo-secure-store';

const KEY = 'habita.onboardingSeen';

// Copia en memoria para que el navegador raíz pueda decidir de forma síncrona
// (SecureStore es asíncrono).
let seen = false;

export function onboardingSeenSync(): boolean {
  return seen;
}

// Carga el flag persistido en memoria una vez al arrancar.
export async function loadOnboardingSeen(): Promise<boolean> {
  seen = (await SecureStore.getItemAsync(KEY)) === '1';
  return seen;
}

// Marca el onboarding como completado (persistido + en memoria).
export async function markOnboardingSeen(): Promise<void> {
  seen = true;
  await SecureStore.setItemAsync(KEY, '1');
}
