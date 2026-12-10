"use client";

import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setAuthenticationRecoveryHandler } from "@/lib/api";
import { getSession, login as loginRequest, logout as logoutRequest, refreshSession as refreshRequest, register as registerRequest } from "@/lib/auth/client";
import type { AuthContextValue, AuthUser, LoginCredentials, RegisterCredentials } from "@/lib/auth/types";

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(null); const [loading, setLoading] = useState(true);
  const authGeneration = useRef(0);
  const refreshSession = useCallback(async () => {
    const generation = authGeneration.current;
    try {
      const session = await refreshRequest();
      if (generation === authGeneration.current) setUser(session.user);
      return true;
    } catch {
      if (generation === authGeneration.current) setUser(null);
      return false;
    }
  }, []);
  const login = useCallback(async (credentials: LoginCredentials) => {
    const generation = ++authGeneration.current;
    try {
      const session = await loginRequest(credentials);
      if (generation === authGeneration.current) setUser(session.user);
      return session.user;
    } finally {
      if (generation === authGeneration.current) setLoading(false);
    }
  }, []);
  const register = useCallback(async (credentials: RegisterCredentials) => {
    const generation = ++authGeneration.current;
    try {
      const session = await registerRequest(credentials);
      if (generation === authGeneration.current) setUser(session.user);
      return session.user;
    } finally {
      if (generation === authGeneration.current) setLoading(false);
    }
  }, []);
  const logout = useCallback(async () => {
    const generation = ++authGeneration.current;
    try {
      await logoutRequest();
    } finally {
      if (generation === authGeneration.current) setUser(null);
    }
  }, []);
  useEffect(() => { setAuthenticationRecoveryHandler(refreshSession); return () => setAuthenticationRecoveryHandler(undefined); }, [refreshSession]);
  useEffect(() => {
    const generation = authGeneration.current;
    let mounted = true;
    getSession()
      .then((session) => { if (mounted && generation === authGeneration.current) setUser(session.user); })
      .catch(() => { if (mounted && generation === authGeneration.current) setUser(null); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);
  const value = useMemo(() => ({ authenticated: user !== null, loading, user, login, register, logout, refreshSession }), [loading, user, login, register, logout, refreshSession]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
