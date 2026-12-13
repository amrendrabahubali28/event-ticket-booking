import jwt, { type SignOptions } from 'jsonwebtoken';

export interface JwtUserPayload {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

export function signToken(
  payload: JwtUserPayload,
  expiresIn: SignOptions['expiresIn'] = '1h',
): string {
  return jwt.sign(
    {
      sub: payload.id,
      id: payload.id,
      email: payload.email,
      role: payload.role,
    },
    getSecret(),
    { expiresIn },
  );
}

export function verifyToken(token: string): JwtUserPayload {
  const decoded = jwt.verify(token, getSecret()) as jwt.JwtPayload;

  if (!decoded?.id || !decoded?.email || !decoded?.role) {
    throw new Error('Invalid token payload');
  }

  return {
    id: String(decoded.id),
    email: String(decoded.email),
    role: decoded.role === 'ADMIN' ? 'ADMIN' : 'USER',
  };
}