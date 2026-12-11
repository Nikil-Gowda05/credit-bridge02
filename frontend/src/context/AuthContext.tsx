import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { Business, ConsentState, User } from '../types';

interface AuthContextValue {
  user: User | null;
  business: Business | null;
  consent: ConsentState | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: Record<string, string>) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  setConsentState: (consent: ConsentState) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setBusiness(null);
      setConsent(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.get<{ user: User; business: Business; consent: ConsentState }>('/auth/me');
      setUser(data.user);
      setBusiness(data.business);
      setConsent(data.consent);
    } catch {
      setStoredToken(null);
      setUser(null);
      setBusiness(null);
      setConsent(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string) => {
    const data = await api.post<{
      token: string;
      user: User;
      business: Business;
      consent: ConsentState;
    }>('/auth/login', { email, password });
    setStoredToken(data.token);
    setUser(data.user);
    setBusiness(data.business);
    setConsent(data.consent);
  };

  const register = async (payload: Record<string, string>) => {
    const data = await api.post<{
      token: string;
      user: User;
      business: Business;
      consent: ConsentState;
    }>('/auth/register', payload);
    setStoredToken(data.token);
    setUser(data.user);
    setBusiness(data.business);
    setConsent(data.consent);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on stateless logout
    }
    setStoredToken(null);
    setUser(null);
    setBusiness(null);
    setConsent(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        consent,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshSession,
        setConsentState: setConsent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
