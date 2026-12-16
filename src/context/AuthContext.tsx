import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CmsUser, RoleCapabilities } from '../types/cms';
import { apiFetch } from '../lib/api';

interface AuthContextValue {
  user: CmsUser | null;
  token: string | null;
  capabilities: RoleCapabilities | null;
  allRoleCapabilities: Record<string, RoleCapabilities> | null;
  initialized: boolean | null;
  loading: boolean;
  refreshStatus: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  bootstrapAdmin: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Token kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<CmsUser | null>(null);
  const [capabilities, setCapabilities] = useState<RoleCapabilities | null>(null);
  const [allRoleCapabilities, setAllRoleCapabilities] = useState<Record<string, RoleCapabilities> | null>(null);
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    try {
      localStorage.removeItem('ts_cms_token');
      localStorage.removeItem('cms_token');
      localStorage.removeItem('auth_token');
    } catch {
      // ignore
    }
  }, []);

  const refreshStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{
        initialized: boolean;
        roleCapabilities: Record<string, RoleCapabilities>;
      }>('/api/auth/status');
      setInitialized(data.initialized);
      setAllRoleCapabilities(data.roleCapabilities);
    } catch {
      setInitialized(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: CmsUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    if (allRoleCapabilities && allRoleCapabilities[res.user.role]) {
      setCapabilities(allRoleCapabilities[res.user.role]);
    } else {
      const me = await apiFetch<{ user: CmsUser; roleCapabilities: RoleCapabilities }>('/api/auth/me', {
        token: res.token,
      });
      setCapabilities(me.roleCapabilities);
    }
  };

  const bootstrapAdmin = async (name: string, email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: CmsUser }>('/api/auth/bootstrap', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    setInitialized(true);
    if (allRoleCapabilities && allRoleCapabilities[res.user.role]) {
      setCapabilities(allRoleCapabilities[res.user.role]);
    }
  };

  const logout = async () => {
    if (token) {
      try {
        await apiFetch('/api/auth/logout', { method: 'POST', token });
      } catch {
        // ignore
      }
    }
    setToken(null);
    setUser(null);
    setCapabilities(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        capabilities,
        allRoleCapabilities,
        initialized,
        loading,
        refreshStatus,
        login,
        bootstrapAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
