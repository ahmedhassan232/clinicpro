import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearTokens, getToken, saveTokens } from './api';
import type { AuthSession, PatientProfile } from './types';

interface AuthState {
  ready: boolean;
  session: AuthSession | null;
  profile: PatientProfile | null;
  signIn: (email: string, password: string) => Promise<void>;
  register: (input: { fullName: string; email: string; phone: string; password: string }) => Promise<void>;
  linkRecord: (mrn: string, phone: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  user: { id: string; fullName: string; email: string };
}

export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<PatientProfile | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const profiles = await api.get<PatientProfile[]>('/portal/me');
      setProfile(profiles[0] ?? null);
    } catch {
      // The account may not be linked yet (403) — the link screen handles it.
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const token = await getToken();
      if (token) {
        await loadProfile();
        setSession({ accessToken: token, user: { id: '', fullName: '', email: '' } });
      }
      setReady(true);
    })();
  }, [loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await api.post<LoginResponse>('/auth/login', { email, password });
      await saveTokens(result.accessToken, result.refreshToken);
      setSession({ accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user });
      await loadProfile();
    },
    [loadProfile],
  );

  const register = useCallback(
    async (input: { fullName: string; email: string; phone: string; password: string }) => {
      const result = await api.post<LoginResponse>('/auth/register', input);
      await saveTokens(result.accessToken, result.refreshToken);
      setSession({ accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user });
      await loadProfile();
    },
    [loadProfile],
  );

  const linkRecord = useCallback(
    async (mrn: string, phone: string) => {
      await api.post<PatientProfile>('/portal/link', { mrn, phone });
      await loadProfile();
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network failures on logout; local tokens are cleared regardless.
    }
    await clearTokens();
    setSession(null);
    setProfile(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ ready, session, profile, signIn, register, linkRecord, refreshProfile: loadProfile, signOut }),
    [ready, session, profile, signIn, register, linkRecord, loadProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
