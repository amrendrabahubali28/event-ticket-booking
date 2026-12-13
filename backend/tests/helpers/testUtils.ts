import jwt from 'jsonwebtoken';
import { expect } from 'vitest';

export interface TestTokenPayload {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

const getJwtSecret = (): string => process.env.JWT_SECRET || 'test-jwt-secret';

/**
 * Generates a signed JWT for test requests (e.g., admin, user, or expired tokens).
 */
export function signTestJwt(
  payload: TestTokenPayload,
  options: jwt.SignOptions = { expiresIn: '1h' },
  secret: string = getJwtSecret(),
): string {
  return jwt.sign(
    {
      sub: payload.id,
      userId: payload.id,
      id: payload.id,
      email: payload.email,
      role: payload.role,
    },
    secret,
    options,
  );
}

/**
 * Generates an expired JWT for negative authentication tests.
 */
export function signExpiredJwt(payload: TestTokenPayload): string {
  return signTestJwt(payload, { expiresIn: '-10s' });
}

/**
 * Extracts a JWT string from common login/register response shapes.
 */
export function extractToken(body: Record<string, unknown>): string | undefined {
  if (typeof body.token === 'string') return body.token;
  if (typeof body.accessToken === 'string') return body.accessToken;
  const data = body.data as Record<string, unknown> | undefined;
  if (data && typeof data.token === 'string') return data.token;
  if (data && typeof data.accessToken === 'string') return data.accessToken;
  return undefined;
}

/**
 * Extracts a user object from common login/register response shapes.
 */
export function extractUser(body: Record<string, unknown>): Record<string, unknown> | undefined {
  if (body.user && typeof body.user === 'object') {
    return body.user as Record<string, unknown>;
  }
  const data = body.data as Record<string, unknown> | undefined;
  if (data?.user && typeof data.user === 'object') {
    return data.user as Record<string, unknown>;
  }
  if (typeof body.email === 'string' && typeof body.id === 'string') {
    return body;
  }
  return undefined;
}

/**
 * Recursively checks that sensitive password fields are absent from an API response payload.
 */
export function expectNoPasswordLeak(payload: unknown): void {
  const serialized = JSON.stringify(payload);
  expect(serialized).not.toMatch(/"password"\s*:/i);
  expect(serialized).not.toMatch(/"passwordHash"\s*:/i);
  expect(serialized).not.toMatch(/"hash"\s*:/i);
}
