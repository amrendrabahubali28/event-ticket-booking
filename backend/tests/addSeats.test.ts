import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import prisma from '../src/config/database';
import { extractToken, signTestJwt } from './helpers/testUtils';

describe('Add Seats API — POST /api/events/:id/add-seats', () => {
  let adminToken: string;
  let userToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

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

    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin-seats@example.com',
        passwordHash,
        role: 'ADMIN',
      },
    });

    const normalUser = await prisma.user.create({
      data: {
        name: 'Normal User',
        email: 'user-seats@example.com',
        passwordHash,
        role: 'USER',
      },
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin-seats@example.com', password: 'StrongPassword1!' });
    adminToken =
      extractToken(adminLogin.body) ??
      signTestJwt({ id: admin.id, email: admin.email, role: 'ADMIN' });

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user-seats@example.com', password: 'StrongPassword1!' });
    userToken =
      extractToken(userLogin.body) ??
      signTestJwt({ id: normalUser.id, email: normalUser.email, role: 'USER' });

    const upcomingEvent = await prisma.event.create({
      data: {
        title: 'Expandable Venue Show',
        venue: 'Grand Hall',
        date: futureDate(10),
        price: 120,
        totalSeats: initialSeats,
        availableSeats: initialSeats,
      } as never,
    });
    upcomingEventId = upcomingEvent.id;

    const pastEvent = await prisma.event.create({
      data: {
        title: 'Ended Show',
        venue: 'Grand Hall',
        date: pastDate(2),
        price: 120,
        totalSeats: initialSeats,
        availableSeats: initialSeats,
      } as never,
    });
    pastEventId = pastEvent.id;
  });

  it('allows an admin to add seats and increases available seats correctly', async () => {
    const seatsToAdd = 25;
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: seatsToAdd });

    expect([200, 201]).toContain(res.status);

    const updatedEvent = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(updatedEvent?.availableSeats).toBe(initialSeats + seatsToAdd);
    expect(updatedEvent?.totalSeats).toBe(initialSeats + seatsToAdd);
  });

  it.each([
    { label: 'zero seats', payload: { seats: 0 } },
    { label: 'negative seats', payload: { seats: -5 } },
    { label: 'decimal seats', payload: { seats: 2.5 } },
    { label: 'missing seat count', payload: {} },
  ])('rejects $label with 400 without modifying seat count', async ({ payload }) => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.status).toBe(400);

    const event = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialSeats);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .send({ seats: 10 });

    expect(res.status).toBe(401);
  });

  it('rejects normal user access with 403', async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });

    expect(res.status).toBe(403);

    const event = (await prisma.event.findUnique({
      where: { id: upcomingEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialSeats);
  });

  it('returns 404 when adding seats to a nonexistent event', async () => {
    const res = await request(app)
      .post('/api/events/00000000-0000-0000-0000-000000000000/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });

    expect(res.status).toBe(404);
  });

  it('rejects adding seats to a past/ended event per business policy', async () => {
    const res = await request(app)
      .post(`/api/events/${pastEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });

    expect(res.status).toBe(400);

    const event = (await prisma.event.findUnique({
      where: { id: pastEventId },
    })) as Record<string, unknown> | null;
    expect(event?.availableSeats).toBe(initialSeats);
  });
});
