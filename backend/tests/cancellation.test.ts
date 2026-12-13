import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import prisma from '../src/config/database';
import { extractToken, signTestJwt } from './helpers/testUtils';

describe('Cancellation API — POST /api/bookings/:id/cancel', () => {
  let ownerToken: string;
  let otherUserToken: string;
  let ownerId: string;
  let upcomingEventId: string;
  let startedEventId: string;
  let confirmedBookingId: string;
  let startedEventBookingId: string;

  const bookedQuantity = 3;
  const initialAvailableSeats = 7; // 10 total - 3 booked

  const futureDate = (days: number) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pastDate = (hoursAgo: number) =>
    new Date(Date.now() - hoursAgo * 60 * 60 * 1000);

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.seat.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('StrongPassword1!', 10);

    const owner = await prisma.user.create({
      data: {
        name: 'Booking Owner',
        email: 'owner@example.com',
        passwordHash,
        role: 'USER',
      },
    });
    ownerId = owner.id;

    const otherUser = await prisma.user.create({
      data: {
        name: 'Other User',
        email: 'other@example.com',
        passwordHash,
        role: 'USER',
      },
    });

    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'StrongPassword1!' });
    ownerToken =
      extractToken(ownerLogin.body) ??
      signTestJwt({ id: owner.id, email: owner.email, role: 'USER' });

    const otherLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'other@example.com', password: 'StrongPassword1!' });
    otherUserToken =
      extractToken(otherLogin.body) ??
      signTestJwt({ id: otherUser.id, email: otherUser.email, role: 'USER' });

    const upcomingEvent = await prisma.event.create({
      data: {
        title: 'Future Theater Show',
        venue: 'City Theater',
        date: futureDate(7),
        price: 80,
        totalSeats: 10,
        availableSeats: initialAvailableSeats,
      } as never,
    });
    upcomingEventId = upcomingEvent.id;

    const startedEvent = await prisma.event.create({
      data: {
        title: 'Already Started Concert',
        venue: 'Downtown Club',
        date: pastDate(2),
        price: 80,
        totalSeats: 10,
        availableSeats: initialAvailableSeats,
      } as never,
    });
    startedEventId = startedEvent.id;

    const booking = await prisma.booking.create({
      data: {
        userId: ownerId,
        eventId: upcomingEventId,
        quantity: bookedQuantity,
        totalPrice: bookedQuantity * 80,
        status: 'CONFIRMED',
      } as never,
    });
    confirmedBookingId = booking.id;

    const startedBooking = await prisma.booking.create({
      data: {
        userId: ownerId,
        eventId: startedEventId,
        quantity: 2,
        totalPrice: 160,
        status: 'CONFIRMED',
      } as never,
    });
    startedEventBookingId = startedBooking.id;
  });

  it('allows a user to cancel their own booking and restores available seats', async () => {
    const res = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);

    const updatedBooking = await prisma.booking.findUnique({
      where: { id: confirmedBookingId },
    });
    expect(updatedBooking?.status).toBe('CANCELLED');

    const updatedEvent = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(updatedEvent?.availableSeats).toBe(initialAvailableSeats + bookedQuantity);
  });

  it('prevents another user from cancelling someone else’s booking', async () => {
    const res = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);

    expect([403, 404]).toContain(res.status);

    const booking = await prisma.booking.findUnique({
      where: { id: confirmedBookingId },
    });
    expect(booking?.status).toBe('CONFIRMED');

    const event = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialAvailableSeats);
  });

  it('rejects cancelling an already cancelled booking without altering seats', async () => {
    const first = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(first.status).toBe(200);

    const second = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect([400, 409]).toContain(second.status);

    const event = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialAvailableSeats + bookedQuantity);
  });

  it('rejects cancelling a booking after the event has started', async () => {
    const res = await request(app)
      .post(`/api/bookings/${startedEventBookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(400);

    const booking = await prisma.booking.findUnique({
      where: { id: startedEventBookingId },
    });
    expect(booking?.status).toBe('CONFIRMED');

    const event = (await prisma.event.findUnique({
      where: { id: startedEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialAvailableSeats);
  });

  it('returns 404 when cancelling a nonexistent booking', async () => {
    const res = await request(app)
      .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(404);
  });

  it('rejects unauthenticated cancellation requests with 401', async () => {
    const res = await request(app).post(`/api/bookings/${confirmedBookingId}/cancel`);
    expect(res.status).toBe(401);

    const booking = await prisma.booking.findUnique({
      where: { id: confirmedBookingId },
    });
    expect(booking?.status).toBe('CONFIRMED');

    const event = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialAvailableSeats);
  });

  it('restores seats only once under concurrent cancellation requests', async () => {
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/bookings/${confirmedBookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`),
      request(app)
        .post(`/api/bookings/${confirmedBookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses[0]).toBe(200);
    expect([400, 409]).toContain(statuses[1]);

    const event = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialAvailableSeats + bookedQuantity);
  });

  it('rolls back booking status and seat restoration if cancellation fails midway', async () => {
    const originalTx = prisma.$transaction.bind(prisma);
    const spy = vi
      .spyOn(prisma, '$transaction')
      .mockImplementationOnce(async (fn: never) =>
        originalTx(async (tx: typeof prisma) => {
          vi.spyOn(tx.event, 'update').mockRejectedValueOnce(
            new Error('Simulated DB failure during seat restoration'),
          );
          return (fn as (client: typeof prisma) => Promise<unknown>)(tx);
        }),
      );

    const res = await request(app)
      .post(`/api/bookings/${confirmedBookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBeGreaterThanOrEqual(500);
    spy.mockRestore();

    const booking = await prisma.booking.findUnique({
      where: { id: confirmedBookingId },
    });
    expect(booking?.status).toBe('CONFIRMED');

    const event = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialAvailableSeats);
  });
});
