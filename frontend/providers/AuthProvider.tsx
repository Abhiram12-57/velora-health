"use client";

import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { setAuthenticationRecoveryHandler } from "@/lib/api";
import { getSession, login as loginRequest, logout as logoutRequest, refreshSession as refreshRequest, register as registerRequest } from "@/lib/auth/client";
import type { AuthContextValue, AuthUser, LoginCredentials, RegisterCredentials } from "@/lib/auth/types";

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(null); const [loading, setLoading] = useState(true);
  const refreshSession = useCallback(async () => { try { const session = await refreshRequest(); setUser(session.user); return true; } catch { setUser(null); return false; } }, []);
  const login = useCallback(async (credentials: LoginCredentials) => { const session = await loginRequest(credentials); setUser(session.user); }, []);
  const register = useCallback(async (credentials: RegisterCredentials) => { const session = await registerRequest(credentials); setUser(session.user); }, []);
  const logout = useCallback(async () => { await logoutRequest(); setUser(null); }, []);
  useEffect(() => { setAuthenticationRecoveryHandler(refreshSession); return () => setAuthenticationRecoveryHandler(undefined); }, [refreshSession]);
  useEffect(() => { getSession().then((session) => setUser(session.user)).catch(() => setUser(null)).finally(() => setLoading(false)); }, []);
  const value = useMemo(() => ({ authenticated: user !== null, loading, user, login, register, logout, refreshSession }), [loading, user, login, register, logout, refreshSession]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
