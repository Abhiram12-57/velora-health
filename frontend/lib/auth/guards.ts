import type { AuthUser, UserRole } from "./types";
import { APIError } from "@/lib/api";

export function requireAuth(user: AuthUser | null): AuthUser { if (!user) throw new APIError({ code: "AUTHENTICATION_REQUIRED", message: "Authentication is required.", status: 401 }); return user; }
export function requireGuest(user: AuthUser | null): void { if (user) throw new APIError({ code: "GUEST_ONLY", message: "This route is available only to guests.", status: 403 }); }
export function hasRole(user: AuthUser | null, roles: readonly UserRole[]): boolean { return user !== null && roles.includes(user.role); }
export function requireRole(user: AuthUser | null, roles: readonly UserRole[]): AuthUser { const authenticatedUser = requireAuth(user); if (!hasRole(authenticatedUser, roles)) throw new APIError({ code: "ROLE_FORBIDDEN", message: "You do not have the required role.", status: 403 }); return authenticatedUser; }
export function hasPermission(user: AuthUser | null, permission: string): boolean { return user !== null && permission.length > 0; }
export function requirePermission(user: AuthUser | null, permission: string): AuthUser { const authenticatedUser = requireAuth(user); if (!hasPermission(authenticatedUser, permission)) throw new APIError({ code: "PERMISSION_FORBIDDEN", message: "You do not have the required permission.", status: 403 }); return authenticatedUser; }
