import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { AuthUser, TenantInfo } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  tenant: TenantInfo | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  registerTenant: (data: {
    companyName: string;
    ownerName: string;
    email: string;
    password: string;
    location?: string;
  }) => Promise<void>;
  logout: () => void;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem('fm_token');
    if (!token) {
      // No login screen: auto sign in as the demo owner account.
      try {
        const { data } = await api.post('/auth/login', {
          email: 'owner@factorymind.ai',
          password: 'FactoryMind@2026',
        });
        localStorage.setItem('fm_token', data.accessToken);
        setUser(data.user);
        setTenant(data.tenant);
      } catch {
        // fall back to the login page if auto sign-in fails
      } finally {
        setLoading(false);
      }
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setTenant(data.tenant);
    } catch {
      localStorage.removeItem('fm_token');
      setUser(null);
      setTenant(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
    const handler = () => {
      setUser(null);
      setTenant(null);
    };
    window.addEventListener('fm:unauthorized', handler);
    return () => window.removeEventListener('fm:unauthorized', handler);
  }, [loadMe]);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('fm_token', data.accessToken);
    setUser(data.user);
    setTenant(data.tenant);
  };

  const registerTenant = async (payload: {
    companyName: string;
    ownerName: string;
    email: string;
    password: string;
    location?: string;
  }) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('fm_token', data.accessToken);
    setUser(data.user);
    setTenant(data.tenant);
  };

  const logout = () => {
    localStorage.removeItem('fm_token');
    setUser(null);
    setTenant(null);
  };

  const hasPermission = (perm: string) => {
    return Boolean(user?.permissions?.includes(perm));
  };

  return (
    <AuthContext.Provider
      value={{ user, tenant, loading, login, registerTenant, logout, hasPermission }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
