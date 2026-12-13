import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import {
  extractToken,
  signExpiredJwt,
  signTestJwt,
} from './helpers/testUtils';

describe('Authorization & RBAC API', () => {
  let adminToken: string;
  let userAToken: string;
  let userBToken: string;
  let adminId: string;
  let userAId: string;
  let userBId: string;
  let eventId: string;
  let seatId: string;
  let userABookingId: string;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.seat.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('StrongPassword1!', 10);

    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash,
        role: 'ADMIN',
      },
    });
    adminId = admin.id;

    const userA = await prisma.user.create({
      data: {
        name: 'User A',
        email: 'usera@example.com',
        passwordHash,
        role: 'USER',
      },
    });
    userAId = userA.id;

    const userB = await prisma.user.create({
      data: {
        name: 'User B',
        email: 'userb@example.com',
        passwordHash,
        role: 'USER',
      },
    });
    userBId = userB.id;

    // Obtain tokens via login endpoint to ensure real auth flow compatibility
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'StrongPassword1!' });
    adminToken = extractToken(adminLogin.body) ?? signTestJwt({
      id: adminId,
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    const userALogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'usera@example.com', password: 'StrongPassword1!' });
    userAToken = extractToken(userALogin.body) ?? signTestJwt({
      id: userAId,
      email: 'usera@example.com',
      role: 'USER',
    });

    const userBLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'userb@example.com', password: 'StrongPassword1!' });
    userBToken = extractToken(userBLogin.body) ?? signTestJwt({
      id: userBId,
      email: 'userb@example.com',
      role: 'USER',
    });

    // Seed an event, a seat, and a booking belonging to User A
    const event = await prisma.event.create({
      data: {
        title: 'Tech Conference 2026',
        description: 'Annual engineering summit',
        venue: 'Main Auditorium',
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    eventId = event.id;

    const seat = await prisma.seat.create({
      data: {
        eventId,
        seatNumber: 'A1',
        price: 100,
        status: 'BOOKED',
      },
    });
    seatId = seat.id;

    const booking = await prisma.booking.create({
      data: {
        userId: userAId,
        eventId,
        seatId,
        status: 'CONFIRMED',
      },
    });
    userABookingId = booking.id;
  });

  describe('Unauthenticated & Invalid JWT handling', () => {
    it('rejects unauthenticated requests to protected endpoints with 401', async () => {
      const endpoints = [
        request(app).get('/api/bookings'),
        request(app).get(`/api/bookings/${userABookingId}`),
        request(app).post('/api/bookings').send({ eventId, seatId }),
        request(app).delete(`/api/bookings/${userABookingId}`),
        request(app).post('/api/events').send({
          title: 'Unauthorized Event',
          venue: 'Hall B',
          date: new Date(Date.now() + 86400000).toISOString(),
        }),
        request(app).patch(`/api/events/${eventId}`).send({ title: 'Updated' }),
        request(app).delete(`/api/events/${eventId}`),
        request(app).post(`/api/events/${eventId}/seats`).send({
          seatNumber: 'B1',
          price: 50,
        }),
      ];

      const responses = await Promise.all(endpoints);
      for (const res of responses) {
        expect(res.status).toBe(401);
      }
    });

    it('rejects malformed or missing-Bearer Authorization headers with 401', async () => {
      const malformedHeaders = [
        'invalid.jwt.token',
        'Bearer ',
        'Bearer not-a-valid-jwt',
        `Basic ${Buffer.from('user:pass').toString('base64')}`,
      ];

      for (const header of malformedHeaders) {
        const res = await request(app)
          .get('/api/bookings')
          .set('Authorization', header);

        expect(res.status).toBe(401);
      }
    });

    it('rejects a JWT signed with an invalid secret with 401', async () => {
      const forgedToken = signTestJwt(
        { id: adminId, email: 'admin@example.com', role: 'ADMIN' },
        { expiresIn: '1h' },
        'wrong-secret-key',
      );

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${forgedToken}`)
        .send({
          title: 'Forged Event',
          venue: 'Hall C',
          date: new Date(Date.now() + 86400000).toISOString(),
        });

      expect(res.status).toBe(401);
    });

    it('rejects an expired JWT with 401', async () => {
      const expiredToken = signExpiredJwt({
        id: userAId,
        email: 'usera@example.com',
        role: 'USER',
      });

      const res = await request(app)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
    });
  });

  describe('Role-Based Access Control (USER vs ADMIN)', () => {
    it('prevents normal users from creating events (403)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          title: 'User Created Event',
          description: 'Should fail',
          venue: 'Room 101',
          date: new Date(Date.now() + 86400000).toISOString(),
        });

      expect(res.status).toBe(403);
    });

    it('prevents normal users from updating events (403)', async () => {
      const patchRes = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ title: 'Hacked Title' });

      expect(patchRes.status).toBe(403);
    });

    it('prevents normal users from deleting events (403)', async () => {
      const res = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(403);
    });

    it('prevents normal users from adding seats to an event (403)', async () => {
      const res = await request(app)
        .post(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          seatNumber: 'A2',
          price: 120,
        });

      expect(res.status).toBe(403);
    });

    it('allows admins to create, update, add seats to, and delete events', async () => {
      // Create event
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Admin Concert',
          description: 'Live music',
          venue: 'Arena',
          date: new Date(Date.now() + 14 * 86400000).toISOString(),
        });
      expect(createRes.status).toBe(201);

      const createdEventId = createRes.body.id ?? createRes.body.event?.id ?? createRes.body.data?.id;
      expect(createdEventId).toBeDefined();

      // Update event
      const updateRes = await request(app)
        .patch(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Admin Concert Updated' });
      expect(updateRes.status).toBe(200);

      // Add seat
      const addSeatRes = await request(app)
        .post(`/api/events/${createdEventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          seatNumber: 'VIP-1',
          price: 250,
        });
      expect(addSeatRes.status).toBe(201);

      // Delete event
      const deleteRes = await request(app)
        .delete(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect([200, 204]).toContain(deleteRes.status);
    });
  });

  describe('Resource Ownership (Bookings)', () => {
    it('allows a user to list and view their own bookings', async () => {
      const listRes = await request(app)
        .get('/api/bookings')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(listRes.status).toBe(200);
      const bookings = Array.isArray(listRes.body)
        ? listRes.body
        : (listRes.body.bookings ?? listRes.body.data ?? []);
      expect(bookings.length).toBeGreaterThanOrEqual(1);

      const detailRes = await request(app)
        .get(`/api/bookings/${userABookingId}`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect(detailRes.status).toBe(200);
    });

    it('allows a user to cancel their own booking', async () => {
      const cancelRes = await request(app)
        .delete(`/api/bookings/${userABookingId}`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect([200, 204]).toContain(cancelRes.status);
    });

    it("prevents a user from viewing another user's booking", async () => {
      const res = await request(app)
        .get(`/api/bookings/${userABookingId}`)
        .set('Authorization', `Bearer ${userBToken}`);

      expect([403, 404]).toContain(res.status);
    });

    it("prevents a user from cancelling another user's booking", async () => {
      const res = await request(app)
        .delete(`/api/bookings/${userABookingId}`)
        .set('Authorization', `Bearer ${userBToken}`);

      expect([403, 404]).toContain(res.status);

      // Verify the booking was NOT cancelled or deleted
      const existing = await prisma.booking.findUnique({
        where: { id: userABookingId },
      });
      expect(existing).not.toBeNull();
      expect(existing?.status).toBe('CONFIRMED');
    });
  });
});
