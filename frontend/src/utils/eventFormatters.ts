import type { EventItem } from '../services/eventService';

/**
 * Truncates text to the first `maxSentences` sentences followed by '...'.
 */
export function truncateToSentences(
  text: string | null | undefined,
  maxSentences = 3,
): string {
  const trimmed = text?.trim();
  if (!trimmed) {
    return 'No description available.';
  }

  const sentences = trimmed.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
  if (!sentences || sentences.length <= maxSentences) {
    return trimmed;
  }

  return `${sentences
    .slice(0, maxSentences)
    .map((s) => s.trim())
    .join(' ')}...`;
}

/**
 * Formats an ISO date string into a readable date and time.
 */
export function formatEventDate(dateInput: string): string {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return dateInput;
  }

  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Formats a seat price as USD currency or 'Free'.
 */
export function formatPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) {
    return 'Free';
  }
  return `$${price.toFixed(2)}`;
}

/**
 * Resolves the available seat count from an event record or its seats array.
 */
export function getAvailableSeatsCount(event: EventItem): number {
  if (typeof event.availableSeats === 'number') {
    return Math.max(0, event.availableSeats);
  }
  if (Array.isArray(event.seats)) {
    return event.seats.filter((seat) => seat.status === 'AVAILABLE').length;
  }
  return 0;
}

/**
 * Resolves the per-seat price from the event or its seats array.
 */
export function getSeatPrice(event: EventItem): number {
  if (typeof event.price === 'number' && event.price > 0) {
    return event.price;
  }
  if (Array.isArray(event.seats) && event.seats.length > 0) {
    return event.seats[0].price ?? 0;
  }
  return event.price ?? 0;
}
