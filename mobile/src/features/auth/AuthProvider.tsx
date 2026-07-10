import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setOnAuthFailure,
  storeTokens,
} from '@/lib/apiClient';
import type { UserMe } from '@/types/api';

import { authService, type SignUpInput } from './services/authService';

type Role = 'anonymous' | 'citizen' | 'authority';

interface AuthContextValue {
  user: UserMe | null;
  role: Role | null;
  isAnonymous: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  // Abre una sesión de invitado verificando el código del teléfono.
  verifyGuestPhone: (phone: string, code: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  // Crea una cuenta de ciudadano una vez verificado el código del email.
  signUp: (input: SignUpInput, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toRole(role: UserMe['role']): Role {
  return role.toLowerCase() as Role;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserMe | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    const me = await authService.me();
    setUser(me);
  }, []);

  const verifyGuestPhone = useCallback(
    async (phone: string, code: string) => {
      const auth = await authService.verifyGuestCode(phone, code);
      await storeTokens(auth);
      await loadProfile();
    },
    [loadProfile],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const auth = await authService.login(email, password);
      await storeTokens(auth);
      await loadProfile();
    },
    [loadProfile],
  );

  const signUp = useCallback(
    async (input: SignUpInput, code: string) => {
      const auth = await authService.verifyRegister(input, code);
      await storeTokens(auth);
      await loadProfile();
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    // Sin invitado automático: al cerrar sesión se vuelve a la pantalla de entrada.
    await clearTokens();
    setUser(null);
  }, []);

  const refreshToken = useCallback(async (): Promise<boolean> => {
    const stored = await getRefreshToken();
    if (!stored) return false;
    try {
      const auth = await authService.refresh(stored);
      await storeTokens(auth);
      await loadProfile();
      return true;
    } catch {
      return false;
    }
  }, [loadProfile]);

  // Si el refresh falla definitivamente, se cierra la sesión y se vuelve a la entrada.
  useEffect(() => {
    setOnAuthFailure(() => setUser(null));
    return () => setOnAuthFailure(null);
  }, []);

  // Arranque: solo restaura una sesión existente. La de invitado se abre a mano
  // desde el onboarding ("Reportar sin cuenta"), nunca de forma automática.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (token) await loadProfile();
      } catch {
        // Sin sesión usable; toma el control el flujo de onboarding.
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadProfile]);

  const role = user ? toRole(user.role) : null;

  const value: AuthContextValue = {
    user,
    role,
    isAnonymous: role === 'anonymous',
    isAuthenticated: role === 'citizen' || role === 'authority',
    isLoading,
    verifyGuestPhone,
    signIn,
    signUp,
    signOut,
    refreshToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
