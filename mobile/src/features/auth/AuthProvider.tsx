import { createContext, useContext, type ReactNode } from 'react';

type Role = 'anonymous' | 'citizen' | 'authority';

interface AuthContextValue {
  role: Role | null;
  isAuthenticated: boolean;
}

// Placeholder: the real AuthProvider issues/stores the guest JWT, handles
// login/refresh and exposes the current role in a later phase.
const AuthContext = createContext<AuthContextValue>({
  role: null,
  isAuthenticated: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider value={{ role: null, isAuthenticated: false }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
