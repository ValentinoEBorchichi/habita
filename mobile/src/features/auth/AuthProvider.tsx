import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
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
  signInAsGuest: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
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

  // Dedupe concurrent guest sign-ins (bootstrap + auth-failure can race).
  const guestInFlight = useRef<Promise<void> | null>(null);

  const loadProfile = useCallback(async () => {
    const me = await authService.me();
    setUser(me);
  }, []);

  const signInAsGuest = useCallback(async () => {
    if (guestInFlight.current) return guestInFlight.current;
    const run = (async () => {
      const auth = await authService.guest();
      await storeTokens(auth);
      await loadProfile();
    })().finally(() => {
      guestInFlight.current = null;
    });
    guestInFlight.current = run;
    return run;
  }, [loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const auth = await authService.login(email, password);
      await storeTokens(auth);
      await loadProfile();
    },
    [loadProfile],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const auth = await authService.register(input);
      await storeTokens(auth);
      await loadProfile();
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    // No auto-guest: a signed-out user returns to the entry decision (A4).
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

  // When a refresh ultimately fails, drop the session. The root navigator then
  // routes back to the entry decision (A4) — no automatic guest fallback.
  useEffect(() => {
    setOnAuthFailure(() => setUser(null));
    return () => setOnAuthFailure(null);
  }, []);

  // Bootstrap: only RESTORE an existing session. The guest session is opened
  // explicitly from onboarding A4 ("Reportar sin cuenta"), never automatically.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        // With a stored token, load the profile; on failure (expired/network)
        // stay unauthenticated → onboarding decision.
        if (token) await loadProfile();
      } catch {
        // No usable session; the entry flow (onboarding) takes over.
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
    signInAsGuest,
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
