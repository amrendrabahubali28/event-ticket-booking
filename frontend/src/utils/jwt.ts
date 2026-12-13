import type { AuthUser } from '../services/authService';

export interface DecodedJwtPayload {
  id?: string;
  sub?: string;
  email?: string;
  role?: string;
  exp?: number;
}

const TOKEN_STORAGE_KEY = 'eventora_auth_token';
const USER_STORAGE_KEY = 'eventora_auth_user';

/**
 * Decodes the payload segment of a JWT without verifying the signature.
 */
export function decodeJwtPayload(token: string): DecodedJwtPayload | null {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const parsed = JSON.parse(json) as DecodedJwtPayload;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Extracts the uppercase user role ('USER' | 'ADMIN') from a JWT string.
 */
export function getRoleFromToken(token: string | null): string | null {
  if (!token) {
    return null;
  }
  const payload = decodeJwtPayload(token);
  if (typeof payload?.role !== 'string' || !payload.role.trim()) {
    return null;
  }
  return payload.role.trim().toUpperCase();
}

/**
 * Returns true if the token identifies a regular 'USER' account.
 */
export function isUserRole(token: string | null): boolean {
  return getRoleFromToken(token) === 'USER';
}

/**
 * Returns true if the token identifies an 'ADMIN' account.
 */
export function isAdminRole(token: string | null): boolean {
  return getRoleFromToken(token) === 'ADMIN';
}

export function saveAuthSession(token: string, user?: AuthUser | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}
