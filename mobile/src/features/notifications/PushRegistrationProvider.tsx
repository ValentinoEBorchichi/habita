import * as Notifications from 'expo-notifications';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { PermissionRationaleModal } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';

import { registerDeviceToken } from './services/pushService';
import { loadPushPromptSeen, markPushPromptSeen, pushPromptSeenSync } from './storage';

export type PushPermissionStatus = 'unknown' | 'granted' | 'denied' | 'undetermined';

interface PushRegistrationContextValue {
  status: PushPermissionStatus;
  // Reintenta el pedido a mano (ej. botón "Activar" del banner). Ignora el flag de "ya se pidió".
  requestNow: () => void;
  // Ciudadano: pide permiso solo la primera vez que pasa algo relevante; no repite después.
  requestOnce: () => void;
}

const PushRegistrationContext = createContext<PushRegistrationContextValue | null>(null);

function toStatus(perm: Notifications.NotificationPermissionsStatus): PushPermissionStatus {
  if (perm.granted) return 'granted';
  if (perm.status === 'undetermined' && perm.canAskAgain) return 'undetermined';
  return 'denied';
}

// Orquesta permiso → token nativo → registro en el backend. Autoridad lo dispara apenas
// resuelve su rol (sin esperar ninguna acción); ciudadano lo dispara a mano una vez, la
// primera vez que pasa algo relevante (ver requestOnce).
export function PushRegistrationProvider({ children }: { children: ReactNode }) {
  const { role } = useAuth();
  const [status, setStatus] = useState<PushPermissionStatus>('unknown');
  const [rationaleVisible, setRationaleVisible] = useState(false);
  const promptedForAuthority = useRef(false);

  const refreshStatus = useCallback(async () => {
    const perm = await Notifications.getPermissionsAsync();
    setStatus(toStatus(perm));
    return perm;
  }, []);

  const requestNow = useCallback(() => {
    void (async () => {
      const perm = await refreshStatus();
      if (perm.granted) {
        await registerDeviceToken();
        return;
      }
      if (!perm.canAskAgain) return; // denegado del todo: el SO ya no vuelve a preguntar
      setRationaleVisible(true);
    })();
  }, [refreshStatus]);

  const requestOnce = useCallback(() => {
    void (async () => {
      const seen = pushPromptSeenSync() || (await loadPushPromptSeen());
      if (seen) return;
      await markPushPromptSeen();
      requestNow();
    })();
  }, [requestNow]);

  // Autoridad: se pide apenas se resuelve el rol, una sola vez por sesión de la app.
  useEffect(() => {
    if (role === 'authority' && !promptedForAuthority.current) {
      promptedForAuthority.current = true;
      requestNow();
    }
  }, [role, requestNow]);

  const onAllow = useCallback(() => {
    setRationaleVisible(false);
    void (async () => {
      const perm = await Notifications.requestPermissionsAsync();
      setStatus(toStatus(perm));
      if (perm.granted) await registerDeviceToken();
    })();
  }, []);

  const onDismiss = useCallback(() => {
    setRationaleVisible(false);
    setStatus('denied');
  }, []);

  return (
    <PushRegistrationContext.Provider value={{ status, requestNow, requestOnce }}>
      {children}
      <PermissionRationaleModal
        visible={rationaleVisible}
        kind="notifications"
        onAllow={onAllow}
        onDismiss={onDismiss}
      />
    </PushRegistrationContext.Provider>
  );
}

export function usePushRegistration(): PushRegistrationContextValue {
  const ctx = useContext(PushRegistrationContext);
  if (!ctx) throw new Error('usePushRegistration must be used within a PushRegistrationProvider');
  return ctx;
}
