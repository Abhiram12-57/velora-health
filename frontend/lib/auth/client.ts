import { apiClient } from "@/lib/api";
import type { AuthSession, LoginCredentials, RegisterCredentials } from "./types";
export const register = (credentials: RegisterCredentials) => apiClient.post<AuthSession, RegisterCredentials>("auth/register", credentials);
export const login = (credentials: LoginCredentials) => apiClient.post<AuthSession, LoginCredentials>("auth/login", credentials);
export const logout = () => apiClient.post<void, undefined>("auth/logout", undefined);
export const refreshSession = () => apiClient.post<AuthSession, undefined>("auth/refresh", undefined, { skipAuthRecovery: true });
export const getSession = () => apiClient.get<AuthSession>("auth/me");
