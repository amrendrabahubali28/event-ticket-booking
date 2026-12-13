import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import prisma from '../src/config/database';
import { extractToken, signTestJwt } from './helpers/testUtils';

function extractEventsList(body: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(body)) return body as Array<Record<string, unknown>>;
  if (body && typeof body === 'object') {
    const obj = body as Record<string, unknown>;
    if (Array.isArray(obj.events)) return obj.events as Array<Record<string, unknown>>;
    if (Array.isArray(obj.data)) return obj.data as Array<Record<string, unknown>>;
  }
  return [];
}

function extractEventObject(body: unknown): Record<string, unknown> | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const obj = body as Record<string, unknown>;
  if (obj.event && typeof obj.event === 'object') {
    return obj.event as Record<string, unknown>;
  }
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    return obj.data as Record<string, unknown>;
  }
  if (typeof obj.id === 'string') return obj;
  return undefined;
}

describe('Events API (Protected)', () => {
  let adminToken: string;
  let userToken: string;
  let upcomingEventId: string;

  const futureDate = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.seat.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('StrongPassword1!', 10);

    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@events.test',
        passwordHash,
        role: 'ADMIN',
      },
    });

    const normalUser = await prisma.user.create({
      data: {
        name: 'Normal User',
        email: 'user@events.test',
        passwordHash,
        role: 'USER',
      },
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@events.test', password: 'StrongPassword1!' });
    adminToken =
      extractToken(adminLogin.body) ??
      signTestJwt({ id: admin.id, email: admin.email, role: 'ADMIN' });

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@events.test', password: 'StrongPassword1!' });
    userToken =
      extractToken(userLogin.body) ??
      signTestJwt({ id: normalUser.id, email: normalUser.email, role: 'USER' });

    // Seed upcoming & past events
    const upcomingRock = await prisma.event.create({
      data: {
        title: 'Rock Music Festival',
        description: 'Live outdoor rock concert',
        venue: 'National Stadium',
        date: futureDate(10),
      },
    });
    upcomingEventId = upcomingRock.id;

    await prisma.seat.create({
      data: {
        eventId: upcomingRock.id,
        seatNumber: 'R1',
        price: 150,
        status: 'AVAILABLE',
      },
    });

    const upcomingTech = await prisma.event.create({
      data: {
        title: 'TypeScript Summit',
        description: 'Backend & architecture conference',
        venue: 'City Convention Center',
        date: futureDate(20),
      },
    });

    await prisma.seat.create({
      data: {
        eventId: upcomingTech.id,
        seatNumber: 'T1',
        price: 50,
        status: 'AVAILABLE',
      },
    });

    await prisma.event.create({
      data: {
        title: 'Past Jazz Night',
        description: 'Already happened',
        venue: 'Blue Note Club',
        date: pastDate(5),
      },
    });
  });

  describe('POST /api/events (Admin only)', () => {
    it('allows an admin to create a new event and returns 201', async () => {
      const payload = {
        title: 'Indie Film Screening',
        description: 'Premiere night',
        venue: 'Grand Cinema',
        category: 'Cinema',
        date: futureDate(15).toISOString(),
        price: 75,
        totalSeats: 120,
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      const created = extractEventObject(res.body);
      expect(created).toBeDefined();
      expect(created?.id).toBeDefined();
      expect(created?.title).toBe(payload.title);
      expect(created?.venue).toBe(payload.venue);
      expect(created?.category).toBe(payload.category);
      expect(created?.price).toBe(75);
      expect(created?.totalSeats).toBe(120);
      expect(created?.availableSeats).toBe(120);
    });

    it('rejects negative price or invalid totalSeats with 400', async () => {
      const badPriceRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Bad Price Event',
          venue: 'Hall A',
          date: futureDate(5).toISOString(),
          price: -10,
          totalSeats: 50,
        });
      expect(badPriceRes.status).toBe(400);

      const badSeatsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Bad Seats Event',
          venue: 'Hall A',
          date: futureDate(5).toISOString(),
          price: 25,
          totalSeats: -5,
        });
      expect(badSeatsRes.status).toBe(400);
    });

    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app)
        .post('/api/events')
        .send({
          title: 'Unauth Event',
          venue: 'Hall A',
          date: futureDate(5).toISOString(),
        });

      expect(res.status).toBe(401);
    });

    it('rejects normal users with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'User Event',
          venue: 'Hall A',
          date: futureDate(5).toISOString(),
        });

      expect(res.status).toBe(403);
    });

    it.each([
      { venue: 'Hall A', date: futureDate(5).toISOString() }, // missing title
      { title: 'No Venue', date: futureDate(5).toISOString() }, // missing venue
      { title: 'No Date', venue: 'Hall A' }, // missing date
      {}, // empty body
    ])('rejects missing required fields with 400: %o', async (payload) => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(400);
    });

    it('rejects empty or whitespace-only title/venue with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: '   ',
          venue: '   ',
          date: futureDate(5).toISOString(),
        });

      expect(res.status).toBe(400);
    });

    it('rejects invalid date format or past event date with 400', async () => {
      const invalidDateRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Bad Date Event',
          venue: 'Hall A',
          date: 'not-a-valid-date',
        });
      expect(invalidDateRes.status).toBe(400);

      const pastDateRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Past Event',
          venue: 'Hall A',
          date: pastDate(2).toISOString(),
        });
      expect(pastDateRes.status).toBe(400);
    });
  });

  describe('GET /api/events (Protected)', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns only upcoming events for authenticated users', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(events.length).toBe(2);

      const titles = events.map((e) => e.title);
      expect(titles).toContain('Rock Music Festival');
      expect(titles).toContain('TypeScript Summit');
      expect(titles).not.toContain('Past Jazz Night');
    });

    it('returns an empty list when there are no upcoming events', async () => {
      await prisma.event.deleteMany({
        where: { date: { gte: new Date() } },
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(events).toEqual([]);
    });
  });

  describe('GET /api/events/search (Protected)', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events/search?name=Rock');
      expect(res.status).toBe(401);
    });

    it('searches events by name/title (case-insensitive)', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ name: 'rock' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(events.length).toBe(1);
      expect(events[0]?.title).toBe('Rock Music Festival');
    });

    it('searches events by venue', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ venue: 'Convention' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(events.length).toBe(1);
      expect(events[0]?.title).toBe('TypeScript Summit');
    });

    it('searches events by date range', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({
          startDate: futureDate(8).toISOString(),
          endDate: futureDate(12).toISOString(),
        })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(events.length).toBe(1);
      expect(events[0]?.title).toBe('Rock Music Festival');
    });

    it('searches events by price range', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 40, maxPrice: 80 })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(events.length).toBe(1);
      expect(events[0]?.title).toBe('TypeScript Summit');
    });

    it('searches events created with event.price by price range', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Comedy Club Night',
          venue: 'Laugh House',
          category: 'Comedy',
          date: futureDate(18).toISOString(),
          price: 65,
          totalSeats: 40,
        });

      const res = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 60, maxPrice: 70 })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(events.some((e) => e.title === 'Comedy Club Night')).toBe(true);
    });

    it('searches events by category when supported', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ category: 'Music' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsList(res.body);
      expect(Array.isArray(events)).toBe(true);
    });

    it('returns empty array when no events match search criteria', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ name: 'NonExistentEventXYZ' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(extractEventsList(res.body)).toEqual([]);
    });

    it('rejects invalid date range or price range with 400', async () => {
      const badDateRange = await request(app)
        .get('/api/events/search')
        .query({
          startDate: futureDate(20).toISOString(),
          endDate: futureDate(5).toISOString(),
        })
        .set('Authorization', `Bearer ${userToken}`);
      expect(badDateRange.status).toBe(400);

      const badPriceRange = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 200, maxPrice: 50 })
        .set('Authorization', `Bearer ${userToken}`);
      expect(badPriceRange.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id (Admin only)', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .send({ title: 'Updated Title' });

      expect(res.status).toBe(401);
    });

    it('rejects normal users with 403', async () => {
      const res = await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ title: 'Updated Title' });

      expect(res.status).toBe(403);
    });

    it('allows an admin to update event details and persists changes', async () => {
      const updatedPayload = {
        title: 'Rock Music Festival — Deluxe Edition',
        description: 'Updated lineup and stage',
        venue: 'Olympic Arena',
        category: 'Festival',
        date: futureDate(12).toISOString(),
        price: 199,
        totalSeats: 300,
      };

      const res = await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updatedPayload);

      expect(res.status).toBe(200);
      const updated = extractEventObject(res.body);
      expect(updated?.title).toBe(updatedPayload.title);
      expect(updated?.venue).toBe(updatedPayload.venue);
      expect(updated?.category).toBe(updatedPayload.category);
      expect(updated?.price).toBe(199);
      expect(updated?.totalSeats).toBe(300);
      expect(updated?.availableSeats).toBe(300);

      const inDb = await prisma.event.findUnique({
        where: { id: upcomingEventId },
      });
      expect(inDb?.title).toBe(updatedPayload.title);
      expect(inDb?.venue).toBe(updatedPayload.venue);
      expect(inDb?.price).toBe(199);
      expect(inDb?.totalSeats).toBe(300);
    });

    it('returns 404 when updating a non-existent event', async () => {
      const res = await request(app)
        .put('/api/events/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Ghost Event',
          venue: 'Nowhere',
          date: futureDate(5).toISOString(),
        });

      expect(res.status).toBe(404);
    });

    it('rejects invalid update payload with 400', async () => {
      const res = await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: '',
          date: 'invalid-date',
        });

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/events/:id (Admin only)', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).delete(`/api/events/${upcomingEventId}`);
      expect(res.status).toBe(401);
    });

    it('rejects normal users with 403', async () => {
      const res = await request(app)
        .delete(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });

    it('allows an admin to delete an event and removes it from DB', async () => {
      const res = await request(app)
        .delete(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect([200, 204]).toContain(res.status);

      const inDb = await prisma.event.findUnique({
        where: { id: upcomingEventId },
      });
      expect(inDb).toBeNull();
    });

    it('returns 404 when deleting a non-existent or already-deleted event', async () => {
      const firstDelete = await request(app)
        .delete(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect([200, 204]).toContain(firstDelete.status);

      const secondDelete = await request(app)
        .delete(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(secondDelete.status).toBe(404);
    });
  });

  describe('Unique event code enforcement', () => {
    it('creates an event with a unique code and returns it', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Unique Code Concert',
          code: 'EVT-2026-001',
          venue: 'Grand Arena',
          date: futureDate(15).toISOString(),
        });

      expect(res.status).toBe(201);
      const created = extractEventObject(res.body);
      expect(created?.code).toBe('EVT-2026-001');
    });

    it('rejects creating an event with a duplicate code (including case/whitespace variations)', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'First Coded Event',
          code: 'EVT-UNIQUE-1',
          venue: 'Arena A',
          date: futureDate(10).toISOString(),
        });
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Second Coded Event',
          code: ' evt-unique-1 ',
          venue: 'Arena B',
          date: futureDate(12).toISOString(),
        });

      expect([400, 409]).toContain(duplicate.status);
      expect(String(duplicate.body?.message ?? '')).toMatch(/code/i);
    });

    it('rejects updating an event to a code already used by another event', async () => {
      const eventA = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Event A',
          code: 'CODE-A',
          venue: 'Hall A',
          date: futureDate(10).toISOString(),
        });
      expect(eventA.status).toBe(201);

      const eventB = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Event B',
          code: 'CODE-B',
          venue: 'Hall B',
          date: futureDate(11).toISOString(),
        });
      expect(eventB.status).toBe(201);

      const eventBId = extractEventObject(eventB.body)?.id as string;

      const conflictUpdate = await request(app)
        .put(`/api/events/${eventBId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'CODE-A',
        });

      expect([400, 409]).toContain(conflictUpdate.status);
      expect(String(conflictUpdate.body?.message ?? '')).toMatch(/code/i);
    });

    it('allows updating an event while keeping its own existing code', async () => {
      const eventRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Self Code Event',
          code: 'SELF-001',
          venue: 'Hall C',
          date: futureDate(10).toISOString(),
        });
      expect(eventRes.status).toBe(201);

      const eventId = extractEventObject(eventRes.body)?.id as string;

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Self Code Event Updated',
          code: 'SELF-001',
        });

      expect(updateRes.status).toBe(200);
      expect(extractEventObject(updateRes.body)?.code).toBe('SELF-001');
    });
  });
});
