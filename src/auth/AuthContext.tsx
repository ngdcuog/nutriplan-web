import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiClient, tokenStore } from '../api/client';
import { AuthMessageResponse, AuthUser } from '../api/types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: (idToken: string) => Promise<AuthUser>;
  register: (email: string, password: string, fullName: string) => Promise<AuthMessageResponse>;
  logout: () => Promise<void>;
  deleteAccount: (request: { currentPassword?: string; confirmationText: string }) => Promise<AuthMessageResponse>;
  refreshMe: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    if (!tokenStore.getAccessToken()) {
      setUser(null);
      return null;
    }

    try {
      const me = await apiClient.getMe();
      setUser(me);
      return me;
    } catch {
      tokenStore.clear();
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    refreshMe().finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    login: async (email, password) => {
      const response = await apiClient.login({ email, password });
      setUser(response.user);
      return response.user;
    },
    loginWithGoogle: async (idToken) => {
      const response = await apiClient.loginWithGoogle(idToken);
      setUser(response.user);
      return response.user;
    },
    register: async (email, password, fullName) => {
      return apiClient.register({ email, password, fullName });
    },
    logout: async () => {
      await apiClient.logout();
      setUser(null);
    },
    deleteAccount: async (request) => {
      const response = await apiClient.deleteMyAccount(request);
      setUser(null);
      return response;
    },
    refreshMe
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
