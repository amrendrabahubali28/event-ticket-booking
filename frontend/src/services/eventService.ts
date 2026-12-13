import axios from 'axios';
import { getApiBaseUrl } from '../config/env';
import { extractApiErrorMessage } from '../utils/apiError';

export interface EventSeat {
  id: string;
  seatNumber: string;
  price: number;
  status: 'AVAILABLE' | 'BOOKED';
}

export interface EventItem {
  id: string;
  code?: string | null;
  title: string;
  category?: string | null;
  description?: string | null;
  venue: string;
  date: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
  seats?: EventSeat[];
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  quantity: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED' | string;
  createdAt: string;
  event?: EventItem;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface EventMutationPayload {
  title: string;
  category?: string;
  description?: string;
  venue: string;
  date: string;
  price: number;
  totalSeats: number;
}

function buildAuthHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
  };
}

function buildSearchParams(filters: EventSearchFilters): Record<string, string | number> {
  const params: Record<string, string | number> = {};

  if (filters.name?.trim()) params.name = filters.name.trim();
  if (filters.venue?.trim()) params.venue = filters.venue.trim();
  if (filters.category?.trim()) params.category = filters.category.trim();
  if (filters.startDate?.trim()) params.startDate = filters.startDate.trim();
  if (filters.endDate?.trim()) params.endDate = filters.endDate.trim();
  if (filters.minPrice !== undefined && filters.minPrice.trim() !== '') {
    params.minPrice = Number(filters.minPrice);
  }
  if (filters.maxPrice !== undefined && filters.maxPrice.trim() !== '') {
    params.maxPrice = Number(filters.maxPrice);
  }

  return params;
}

/**
 * Searches upcoming events via GET /api/events/search.
 */
export async function searchEvents(
  filters: EventSearchFilters,
  token: string,
): Promise<EventItem[]> {
  const endpoint = `${getApiBaseUrl()}/api/events/search`;
  try {
    const response = await axios.get<{ events: EventItem[] }>(endpoint, {
      params: buildSearchParams(filters),
      headers: buildAuthHeaders(token),
    });
    return response.data.events ?? [];
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to load upcoming events. Please try again.'),
      { cause: error },
    );
  }
}

/**
 * Books seats for an event via POST /api/events/:id/book.
 */
export async function bookEvent(
  eventId: string,
  quantity: number,
  token: string,
): Promise<BookingItem> {
  const endpoint = `${getApiBaseUrl()}/api/events/${encodeURIComponent(eventId)}/book`;
  try {
    const response = await axios.post<{ booking: BookingItem }>(
      endpoint,
      { quantity },
      {
        headers: {
          'Content-Type': 'application/json',
          ...buildAuthHeaders(token),
        },
      },
    );
    return response.data.booking;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to complete booking. Please try again.'),
      { cause: error },
    );
  }
}

/**
 * Retrieves bookings for the authenticated user via GET /api/bookings/me.
 */
export async function getUserBookings(token: string): Promise<BookingItem[]> {
  const endpoint = `${getApiBaseUrl()}/api/bookings/me`;
  try {
    const response = await axios.get<{ bookings: BookingItem[] }>(endpoint, {
      headers: buildAuthHeaders(token),
    });
    return response.data.bookings ?? [];
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to load your bookings. Please try again.'),
      { cause: error },
    );
  }
}

/**
 * Cancels an existing booking via POST /api/bookings/:id/cancel.
 */
export async function cancelBooking(
  bookingId: string,
  token: string,
): Promise<BookingItem> {
  const endpoint = `${getApiBaseUrl()}/api/bookings/${encodeURIComponent(bookingId)}/cancel`;
  try {
    const response = await axios.post<{ booking: BookingItem }>(
      endpoint,
      {},
      {
        headers: buildAuthHeaders(token),
      },
    );
    return response.data.booking;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to cancel booking. Please try again.'),
      { cause: error },
    );
  }
}

/**
 * Creates a new event via POST /api/events (Admin only).
 */
export async function createEvent(
  payload: EventMutationPayload,
  token: string,
): Promise<EventItem> {
  const endpoint = `${getApiBaseUrl()}/api/events`;
  try {
    const response = await axios.post<{ event: EventItem }>(endpoint, payload, {
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
    });
    return response.data.event;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to create event. Please try again.'),
      { cause: error },
    );
  }
}

/**
 * Updates an existing event via PUT /api/events/:id (Admin only).
 */
export async function updateEvent(
  eventId: string,
  payload: EventMutationPayload,
  token: string,
): Promise<EventItem> {
  const endpoint = `${getApiBaseUrl()}/api/events/${encodeURIComponent(eventId)}`;
  try {
    const response = await axios.put<{ event: EventItem }>(endpoint, payload, {
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
    });
    return response.data.event;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to update event. Please try again.'),
      { cause: error },
    );
  }
}

/**
 * Deletes an event via DELETE /api/events/:id (Admin only).
 */
export async function deleteEvent(eventId: string, token: string): Promise<void> {
  const endpoint = `${getApiBaseUrl()}/api/events/${encodeURIComponent(eventId)}`;
  try {
    await axios.delete(endpoint, {
      headers: buildAuthHeaders(token),
    });
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to delete event. Please try again.'),
      { cause: error },
    );
  }
}

/**
 * Adds additional seats to an event via POST /api/events/:id/add-seats (Admin only).
 */
export async function addSeatsToEvent(
  eventId: string,
  seats: number,
  token: string,
): Promise<EventItem> {
  const endpoint = `${getApiBaseUrl()}/api/events/${encodeURIComponent(eventId)}/add-seats`;
  try {
    const response = await axios.post<{ event: EventItem }>(
      endpoint,
      { seats },
      {
        headers: {
          'Content-Type': 'application/json',
          ...buildAuthHeaders(token),
        },
      },
    );
    return response.data.event;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, 'Unable to add seats. Please try again.'),
      { cause: error },
    );
  }
}
