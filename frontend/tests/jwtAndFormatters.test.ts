import { describe, it, expect, beforeEach } from 'vitest';
import {
  decodeJwtPayload,
  getRoleFromToken,
  isUserRole,
  isAdminRole,
  saveAuthSession,
  getStoredToken,
  getStoredUser,
  clearAuthSession,
} from '../src/utils/jwt';
import {
  truncateToSentences,
  formatEventDate,
  formatPrice,
  getAvailableSeatsCount,
  getSeatPrice,
} from '../src/utils/eventFormatters';

function createFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${body}.signature`;
}

describe('jwt utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('decodes role from valid JWT token and distinguishes USER vs ADMIN', () => {
    const userToken = createFakeJwt({ id: 'u1', email: 'u@test.com', role: 'USER' });
    const adminToken = createFakeJwt({ id: 'a1', email: 'a@test.com', role: 'ADMIN' });

    expect(decodeJwtPayload(userToken)).toMatchObject({ id: 'u1', role: 'USER' });
    expect(getRoleFromToken(userToken)).toBe('USER');
    expect(isUserRole(userToken)).toBe(true);
    expect(isAdminRole(userToken)).toBe(false);

    expect(getRoleFromToken(adminToken)).toBe('ADMIN');
    expect(isUserRole(adminToken)).toBe(false);
    expect(isAdminRole(adminToken)).toBe(true);
  });

  it('handles null or malformed tokens gracefully', () => {
    expect(decodeJwtPayload('')).toBeNull();
    expect(decodeJwtPayload('not-a-jwt')).toBeNull();
    expect(getRoleFromToken(null)).toBeNull();
    expect(isUserRole(null)).toBe(false);
  });

  it('persists and clears auth session in localStorage', () => {
    const token = createFakeJwt({ id: 'u1', email: 'alice@test.com', role: 'USER' });
    const user = { id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'USER' };

    saveAuthSession(token, user);
    expect(getStoredToken()).toBe(token);
    expect(getStoredUser()).toEqual(user);

    clearAuthSession();
    expect(getStoredToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });
});

describe('eventFormatters', () => {
  it('truncates description to the first 3 sentences followed by ... when longer', () => {
    const longDesc =
      'First sentence here. Second sentence follows! Third sentence ends? Fourth sentence should be hidden. Fifth sentence too.';
    expect(truncateToSentences(longDesc, 3)).toBe(
      'First sentence here. Second sentence follows! Third sentence ends?...',
    );

    const shortDesc = 'Only one sentence. And a second one.';
    expect(truncateToSentences(shortDesc, 3)).toBe(shortDesc);

    expect(truncateToSentences(null, 3)).toBe('No description available.');
  });

  it('formats event date and price cleanly', () => {
    const formattedDate = formatEventDate('2026-12-25T18:30:00.000Z');
    expect(formattedDate).toMatch(/2026/);
    expect(formattedDate).toMatch(/Dec/);

    expect(formatPrice(0)).toBe('Free');
    expect(formatPrice(49.5)).toBe('$49.50');
  });

  it('computes available seats and seat price from event or seats array', () => {
    expect(
      getAvailableSeatsCount({
        id: 'e1',
        title: 'Show',
        venue: 'Hall',
        date: '2026-12-25T18:00:00Z',
        price: 50,
        totalSeats: 100,
        availableSeats: 42,
      }),
    ).toBe(42);

    expect(
      getSeatPrice({
        id: 'e2',
        title: 'Show 2',
        venue: 'Hall',
        date: '2026-12-25T18:00:00Z',
        price: 0,
        totalSeats: 10,
        availableSeats: 5,
        seats: [{ id: 's1', seatNumber: 'A1', price: 75, status: 'AVAILABLE' }],
      }),
    ).toBe(75);
  });
});
