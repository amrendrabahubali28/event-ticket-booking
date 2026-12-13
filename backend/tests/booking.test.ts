import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import prisma from '../src/config/database';
import { extractToken, signTestJwt } from './helpers/testUtils';

function extractBooking(body: unknown): Record<string, unknown> | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const obj = body as Record<string, unknown>;
  if (obj.booking && typeof obj.booking === 'object') {
    return obj.booking as Record<string, unknown>;
  }
  if (obj.data && typeof obj.data === 'object') {
    return obj.data as Record<string, unknown>;
  }
  if (typeof obj.id === 'string') return obj;
  return undefined;
}

describe('Booking API — POST /api/events/:id/book', () => {
  let userToken: string;
  let user2Token: string;
  let userId: string;
  let upcomingEventId: string;
  let pastEventId: string;

  const ticketPrice = 100;
  const initialSeats = 10;

  const futureDate = (days: number) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pastDate = (days: number) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.seat.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('StrongPassword1!', 10);

    const user1 = await prisma.user.create({
      data: {
        name: 'Buyer One',
        email: 'buyer1@example.com',
        passwordHash,
        role: 'USER',
      },
    });
    userId = user1.id;

    const user2 = await prisma.user.create({
      data: {
        name: 'Buyer Two',
        email: 'buyer2@example.com',
        passwordHash,
        role: 'USER',
      },
    });

    const login1 = await request(app)
      .post('/api/auth/login')
      .send({ email: 'buyer1@example.com', password: 'StrongPassword1!' });
    userToken =
      extractToken(login1.body) ??
      signTestJwt({ id: user1.id, email: user1.email, role: 'USER' });

    const login2 = await request(app)
      .post('/api/auth/login')
      .send({ email: 'buyer2@example.com', password: 'StrongPassword1!' });
    user2Token =
      extractToken(login2.body) ??
      signTestJwt({ id: user2.id, email: user2.email, role: 'USER' });

    const upcomingEvent = await prisma.event.create({
      data: {
        title: 'Live Rock Concert',
        venue: 'Main Arena',
        date: futureDate(10),
        price: ticketPrice,
        totalSeats: initialSeats,
        availableSeats: initialSeats,
      } as never,
    });
    upcomingEventId = upcomingEvent.id;

    const pastEvent = await prisma.event.create({
      data: {
        title: 'Past Concert',
        venue: 'Old Hall',
        date: pastDate(3),
        price: ticketPrice,
        totalSeats: initialSeats,
        availableSeats: initialSeats,
      } as never,
    });
    pastEventId = pastEvent.id;
  });

  describe('Positive scenarios', () => {
    it('successfully books one ticket with correct fields and decrements available seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(201);

      const booking = extractBooking(res.body);
      expect(booking).toBeDefined();
      expect(booking?.userId).toBe(userId);
      expect(booking?.eventId).toBe(upcomingEventId);
      expect(booking?.quantity).toBe(1);
      expect(booking?.totalPrice).toBe(ticketPrice * 1);
      expect(booking?.status).toBe('CONFIRMED');
      expect(booking?.createdAt ?? booking?.bookedAt).toBeDefined();

      const updatedEvent = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(updatedEvent?.availableSeats).toBe(initialSeats - 1);
    });

    it('successfully books multiple tickets and computes total price accurately', async () => {
      const quantity = 4;
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity });

      expect(res.status).toBe(201);

      const booking = extractBooking(res.body);
      expect(booking?.userId).toBe(userId);
      expect(booking?.eventId).toBe(upcomingEventId);
      expect(booking?.quantity).toBe(quantity);
      expect(booking?.totalPrice).toBe(ticketPrice * quantity);
      expect(booking?.status).toBe('CONFIRMED');
      expect(new Date(String(booking?.createdAt ?? booking?.bookedAt)).toString()).not.toBe(
        'Invalid Date',
      );

      const updatedEvent = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(updatedEvent?.availableSeats).toBe(initialSeats - quantity);
    });
  });

  describe('Negative scenarios', () => {
    it.each([
      { label: 'zero tickets', payload: { quantity: 0 } },
      { label: 'negative tickets', payload: { quantity: -2 } },
      { label: 'decimal ticket quantity', payload: { quantity: 1.5 } },
      { label: 'string ticket quantity', payload: { quantity: '2' } },
      { label: 'missing ticket quantity', payload: {} },
    ])('rejects $label with 400 without changing seats or creating bookings', async ({ payload }) => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);

      expect(res.status).toBe(400);

      const event = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(event?.availableSeats).toBe(initialSeats);

      const bookingCount = await prisma.booking.count({
        where: { eventId: upcomingEventId },
      });
      expect(bookingCount).toBe(0);
    });

    it('rejects booking more tickets than available', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: initialSeats + 1 });

      expect([400, 409]).toContain(res.status);

      const event = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(event?.availableSeats).toBe(initialSeats);
      expect(await prisma.booking.count({ where: { eventId: upcomingEventId } })).toBe(0);
    });

    it('rejects booking for a nonexistent event with 404', async () => {
      const res = await request(app)
        .post('/api/events/00000000-0000-0000-0000-000000000000/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(404);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('rejects booking for a past event with 400', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(400);
      expect(await prisma.booking.count({ where: { eventId: pastEventId } })).toBe(0);
    });

    it('rejects unauthenticated booking attempts with 401', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .send({ quantity: 1 });

      expect(res.status).toBe(401);
      expect(await prisma.booking.count()).toBe(0);
    });
  });

  describe('Boundary scenarios', () => {
    it('successfully books the last available ticket and leaves 0 seats', async () => {
      await prisma.event.update({
        where: { id: upcomingEventId },
        data: { availableSeats: 1 } as never,
      });

      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(201);

      const event = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(event?.availableSeats).toBe(0);
    });

    it('rejects booking when zero seats remain', async () => {
      await prisma.event.update({
        where: { id: upcomingEventId },
        data: { availableSeats: 0 } as never,
      });

      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 });

      expect([400, 409]).toContain(res.status);
      expect(await prisma.booking.count({ where: { eventId: upcomingEventId } })).toBe(0);
    });

    it('successfully books exactly all remaining available seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: initialSeats });

      expect(res.status).toBe(201);

      const event = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(event?.availableSeats).toBe(0);
    });
  });

  describe('Concurrency & Transaction Rollback scenarios', () => {
    it('allows only one user to book the final available seat when two users race', async () => {
      await prisma.event.update({
        where: { id: upcomingEventId },
        data: { availableSeats: 1 } as never,
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ quantity: 1 }),
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${user2Token}`)
          .send({ quantity: 1 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses[0]).toBe(201);
      expect([400, 409]).toContain(statuses[1]);

      const confirmedBookings = await prisma.booking.findMany({
        where: { eventId: upcomingEventId, status: 'CONFIRMED' },
      });
      expect(confirmedBookings).toHaveLength(1);

      const event = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(event?.availableSeats).toBe(0);
    });

    it('never exceeds event capacity across multiple concurrent requests', async () => {
      await prisma.event.update({
        where: { id: upcomingEventId },
        data: { totalSeats: 5, availableSeats: 5 } as never,
      });

      const requests = Array.from({ length: 6 }, (_, idx) =>
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${idx % 2 === 0 ? userToken : user2Token}`)
          .send({ quantity: 2 }),
      );

      const responses = await Promise.all(requests);
      const successes = responses.filter((r) => r.status === 201);
      const failures = responses.filter((r) => r.status !== 201);

      expect(successes.length).toBeLessThanOrEqual(2);
      expect(failures.length).toBeGreaterThanOrEqual(4);

      const confirmed = (await prisma.booking.findMany({
        where: { eventId: upcomingEventId, status: 'CONFIRMED' },
      })) as Array<Record<string, unknown>>;

      const totalConfirmedQty = confirmed.reduce(
        (sum, b) => sum + Number(b.quantity ?? 0),
        0,
      );
      expect(totalConfirmedQty).toBeLessThanOrEqual(5);

      const event = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(event?.availableSeats).toBe(5 - totalConfirmedQty);
    });

    it('rolls back seat decrement if booking creation fails inside transaction', async () => {
      const originalTx = prisma.$transaction.bind(prisma);
      const spy = vi
        .spyOn(prisma, '$transaction')
        .mockImplementationOnce(async (fn: never) =>
          originalTx(async (tx: typeof prisma) => {
            vi.spyOn(tx.booking, 'create').mockRejectedValueOnce(
              new Error('Simulated DB failure during booking creation'),
            );
            return (fn as (client: typeof prisma) => Promise<unknown>)(tx);
          }),
        );

      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 3 });

      expect(res.status).toBeGreaterThanOrEqual(500);
      spy.mockRestore();

      const event = (await prisma.event.findUnique({
        where: { id: upcomingEventId },
      })) as Record<string, unknown> | null;
      expect(event?.availableSeats).toBe(initialSeats);
      expect(await prisma.booking.count({ where: { eventId: upcomingEventId } })).toBe(0);
    });
  });
});
