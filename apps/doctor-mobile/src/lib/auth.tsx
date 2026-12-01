import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearTokens, getToken, saveTokens } from './api';
import type { Me } from './types';

interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  user: { id: string; fullName: string; email: string };
}

interface AuthState {
  ready: boolean;
  authenticated: boolean;
  me: Me | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [me, setMe] = useState<Me | null>(null);

  const reload = useCallback(async () => {
    const profile = await api.get<Me>('/auth/me', { scoped: true });
    setMe(profile);
  }, []);

  useEffect(() => {
    void (async () => {
      const token = await getToken();
      if (token) {
        try {
          await reload();
          setAuthenticated(true);
        } catch {
          await clearTokens();
        }
      }
      setReady(true);
    })();
  }, [reload]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await api.post<LoginResponse>('/auth/login', { email, password });
      await saveTokens(result.accessToken, result.refreshToken);
      await reload();
      setAuthenticated(true);
    },
    [reload],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Offline logout still clears local credentials.
    }
    await clearTokens();
    setAuthenticated(false);
    setMe(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ ready, authenticated, me, signIn, signOut, reload }),
    [ready, authenticated, me, signIn, signOut, reload],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
