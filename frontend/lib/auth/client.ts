import { apiClient } from "@/lib/api";
import type { AuthSession, LoginCredentials, RegisterCredentials } from "./types";
export const register = (credentials: RegisterCredentials) => apiClient.post<AuthSession, RegisterCredentials>("auth/register", credentials);
export const login = (credentials: LoginCredentials) => apiClient.post<AuthSession, LoginCredentials>("auth/login", credentials);
export const logout = () => apiClient.post<void, undefined>("auth/logout", undefined);
export const refreshSession = () => apiClient.post<AuthSession, undefined>("auth/refresh", undefined, { skipAuthRecovery: true });
export const getSession = () => apiClient.get<AuthSession>("auth/me");

export const requestForgotPassword = (email: string) =>
  apiClient.post<{ message: string }, { email: string }>("auth/forgot-password", { email });

export const submitResetPassword = (token: string, new_password: string) =>
  apiClient.post<{ message: string }, { token: string; new_password: string }>("auth/reset-password", { token, new_password });

