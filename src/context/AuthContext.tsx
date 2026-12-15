import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CmsUser, UserRole } from '../types/cms';
import { isStaticHostingMode } from '../lib/api';

export interface RoleCapability {
  label: string;
  summary: string;
  canCreate: boolean;
  canEditAny: boolean;
  canSubmitReview: boolean;
  canApprove: boolean;
  canPublish: boolean;
  canArchive: boolean;
  canRestoreVersion: boolean;
  canUploadMedia: boolean;
  canDeleteMedia: boolean;
  canManageUsers: boolean;
}

interface AuthContextValue {
  token: string | null;
  user: CmsUser | null;
  initialized: boolean | null;
  envConfigured: boolean;
  backendUnavailable: boolean;
  roleCapabilities: Record<UserRole, RoleCapability> | null;
  loadingStatus: boolean;
  refreshAuthStatus: () => Promise<void>;
  bootstrapAdmin: (payload: { name: string; email: string; password: string }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Holds verified CMS Bearer tokens strictly in React memory (never localStorage or sessionStorage).
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<CmsUser | null>(null);
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [backendUnavailable, setBackendUnavailable] = useState(() => isStaticHostingMode());
  const [roleCapabilities, setRoleCapabilities] = useState<Record<UserRole, RoleCapability> | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(() => !isStaticHostingMode());

  const refreshAuthStatus = useCallback(async () => {
    if (isStaticHostingMode()) {
      setBackendUnavailable(true);
      setLoadingStatus(false);
      return;
    }
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/auth/status');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        setBackendUnavailable(false);
        setInitialized(Boolean(data.initialized));
        setEnvConfigured(Boolean(data.envConfigured));
        setRoleCapabilities(data.roleCapabilities || null);
      } else {
        setBackendUnavailable(true);
      }
    } catch {
      setBackendUnavailable(true);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const bootstrapAdmin = useCallback(async (payload: { name: string; email: string; password: string }) => {
    const res = await fetch('/api/auth/bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to initialize administrator account.');
    }
    setToken(data.token);
    setUser(data.user);
    setInitialized(true);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Sign-in failed.');
    }
    setToken(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on sign-out
      }
    }
    setToken(null);
    setUser(null);
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        initialized,
        envConfigured,
        backendUnavailable,
        roleCapabilities,
        loadingStatus,
        refreshAuthStatus,
        bootstrapAdmin,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
