import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import {
  searchEvents,
  bookEvent,
  getUserBookings,
  cancelBooking,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeatsToEvent,
} from '../src/services/eventService';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    isAxiosError: (err: unknown): err is { isAxiosError: boolean; response?: { data?: unknown } } =>
      Boolean(err && typeof err === 'object' && 'isAxiosError' in err),
  },
}));

describe('eventService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('API_BASE_URL', 'http://localhost:4000/');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('fetches events from GET /api/events/search with non-empty filter params and bearer token', async () => {
    const events = [
      {
        id: 'evt-1',
        title: 'Kpop Night',
        description: 'Great concert.',
        venue: 'Seoul Arena',
        category: 'Music',
        date: '2026-12-25T19:00:00.000Z',
        price: 80,
        totalSeats: 100,
        availableSeats: 25,
      },
    ];
    vi.mocked(axios.get).mockResolvedValueOnce({ data: { events } });

    const result = await searchEvents(
      {
        name: 'Kpop',
        venue: '',
        category: 'Music',
        minPrice: '50',
        maxPrice: '',
      },
      'jwt-token-123',
    );

    expect(axios.get).toHaveBeenCalledWith('http://localhost:4000/api/events/search', {
      params: {
        name: 'Kpop',
        category: 'Music',
        minPrice: 50,
      },
      headers: {
        Authorization: 'Bearer jwt-token-123',
      },
    });
    expect(result).toEqual(events);
  });

  it('sends POST /api/events/:id/book with quantity and bearer token', async () => {
    const booking = {
      id: 'bk-1',
      userId: 'u-1',
      eventId: 'evt-1',
      quantity: 3,
      totalPrice: 240,
      status: 'CONFIRMED',
      createdAt: '2026-12-13T10:00:00.000Z',
    };
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { booking } });

    const result = await bookEvent('evt-1', 3, 'jwt-token-123');

    expect(axios.post).toHaveBeenCalledWith(
      'http://localhost:4000/api/events/evt-1/book',
      { quantity: 3 },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer jwt-token-123',
        },
      },
    );
    expect(result).toEqual(booking);
  });

  it('fetches user bookings from GET /api/bookings/me with bearer token', async () => {
    const bookings = [
      {
        id: 'bk-1',
        userId: 'u-1',
        eventId: 'evt-1',
        quantity: 2,
        totalPrice: 160,
        status: 'CONFIRMED',
        createdAt: '2026-12-13T10:00:00.000Z',
      },
    ];
    vi.mocked(axios.get).mockResolvedValueOnce({ data: { bookings } });

    const result = await getUserBookings('jwt-token-123');

    expect(axios.get).toHaveBeenCalledWith('http://localhost:4000/api/bookings/me', {
      headers: {
        Authorization: 'Bearer jwt-token-123',
      },
    });
    expect(result).toEqual(bookings);
  });

  it('sends POST /api/bookings/:id/cancel with bearer token and returns cancelled booking', async () => {
    const cancelledBooking = {
      id: 'bk-1',
      userId: 'u-1',
      eventId: 'evt-1',
      quantity: 2,
      totalPrice: 160,
      status: 'CANCELLED',
      createdAt: '2026-12-13T10:00:00.000Z',
    };
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { booking: cancelledBooking } });

    const result = await cancelBooking('bk-1', 'jwt-token-123');

    expect(axios.post).toHaveBeenCalledWith(
      'http://localhost:4000/api/bookings/bk-1/cancel',
      {},
      {
        headers: {
          Authorization: 'Bearer jwt-token-123',
        },
      },
    );
    expect(result).toEqual(cancelledBooking);
  });

  it('extracts backend error messages on failed requests', async () => {
    vi.mocked(axios.post).mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { message: 'Not enough available seats' } },
    });

    await expect(bookEvent('evt-1', 5, 'jwt-token-123')).rejects.toThrow(
      'Not enough available seats',
    );
  });

  it('creates an event via POST /api/events with bearer token', async () => {
    const payload = {
      title: 'Tech Summit',
      category: 'Conference',
      description: 'Annual developer summit.',
      venue: 'Convention Center',
      date: '2026-12-30T10:00:00.000Z',
      price: 99,
      totalSeats: 150,
    };
    const createdEvent = { id: 'evt-9', ...payload, availableSeats: 150 };
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { event: createdEvent } });

    const result = await createEvent(payload, 'admin-jwt');

    expect(axios.post).toHaveBeenCalledWith(
      'http://localhost:4000/api/events',
      payload,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer admin-jwt',
        },
      },
    );
    expect(result).toEqual(createdEvent);
  });

  it('updates an event via PUT /api/events/:id with bearer token', async () => {
    const payload = {
      title: 'Tech Summit Updated',
      venue: 'Grand Hall',
      date: '2026-12-30T12:00:00.000Z',
      price: 120,
      totalSeats: 200,
    };
    const updatedEvent = { id: 'evt-9', ...payload, availableSeats: 200 };
    vi.mocked(axios.put).mockResolvedValueOnce({ data: { event: updatedEvent } });

    const result = await updateEvent('evt-9', payload, 'admin-jwt');

    expect(axios.put).toHaveBeenCalledWith(
      'http://localhost:4000/api/events/evt-9',
      payload,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer admin-jwt',
        },
      },
    );
    expect(result).toEqual(updatedEvent);
  });

  it('deletes an event via DELETE /api/events/:id with bearer token', async () => {
    vi.mocked(axios.delete).mockResolvedValueOnce({ data: { message: 'Event deleted' } });

    await deleteEvent('evt-9', 'admin-jwt');

    expect(axios.delete).toHaveBeenCalledWith(
      'http://localhost:4000/api/events/evt-9',
      {
        headers: {
          Authorization: 'Bearer admin-jwt',
        },
      },
    );
  });

  it('adds seats via POST /api/events/:id/add-seats with bearer token', async () => {
    const updatedEvent = {
      id: 'evt-9',
      title: 'Tech Summit',
      venue: 'Hall',
      date: '2026-12-30T10:00:00.000Z',
      price: 99,
      totalSeats: 175,
      availableSeats: 75,
    };
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { event: updatedEvent } });

    const result = await addSeatsToEvent('evt-9', 25, 'admin-jwt');

    expect(axios.post).toHaveBeenCalledWith(
      'http://localhost:4000/api/events/evt-9/add-seats',
      { seats: 25 },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer admin-jwt',
        },
      },
    );
    expect(result).toEqual(updatedEvent);
  });
});
