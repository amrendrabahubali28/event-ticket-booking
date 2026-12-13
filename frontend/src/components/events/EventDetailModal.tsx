import { useEffect, useState } from 'react';
import type { EventItem } from '../../services/eventService';
import {
  formatEventDate,
  formatPrice,
  getAvailableSeatsCount,
  getSeatPrice,
} from '../../utils/eventFormatters';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';

export interface EventDetailModalProps {
  event: EventItem;
  onClose: () => void;
  onBook: (eventId: string, quantity: number) => Promise<void>;
}

/**
 * Large accessible popup showing complete event details, available seats,
 * price per seat, +/- quantity selector, and Book action.
 */
export function EventDetailModal({
  event,
  onClose,
  onBook,
}: EventDetailModalProps) {
  const availableSeats = getAvailableSeatsCount(event);
  const seatPrice = getSeatPrice(event);

  const [quantity, setQuantity] = useState(1);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  const selectedQuantity =
    availableSeats > 0 ? Math.min(Math.max(1, quantity), availableSeats) : 0;

  useEffect(() => {
    const handleKeyDown = (keyboardEvent: globalThis.KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleDecrease = () => {
    setQuantity((prev) => Math.max(1, Math.min(prev, availableSeats) - 1));
  };

  const handleIncrease = () => {
    setQuantity((prev) => Math.min(availableSeats, prev + 1));
  };

  const handleBookClick = async () => {
    if (availableSeats <= 0 || selectedQuantity < 1) {
      return;
    }

    setBookingError(null);
    setBookingSuccess(null);
    setIsBooking(true);

    try {
      await onBook(event.id, selectedQuantity);
      setBookingSuccess(
        `Successfully booked ${selectedQuantity} ${selectedQuantity === 1 ? 'seat' : 'seats'} for ${event.title}!`,
      );
      setQuantity(1);
    } catch (error) {
      setBookingError(
        error instanceof Error
          ? error.message
          : 'Unable to complete booking. Please try again.',
      );
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A075F]/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        aria-describedby="event-modal-description"
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white text-[#242565] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#ED4690] via-[#A229B8] to-[#5522CC] p-6 text-white sm:p-8">
          <div className="space-y-2">
            <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              {event.category?.trim() || 'Live Event'}
            </span>
            <h2 id="event-modal-title" className="text-2xl font-extrabold sm:text-3xl">
              {event.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Event Description
            </h3>
            <p
              id="event-modal-description"
              className="text-sm leading-relaxed text-[#4A4B7C] sm:text-base"
            >
              {event.description?.trim() || 'No description provided for this event.'}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-4 rounded-2xl bg-[#F2F4FF] p-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Venue
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#242565]">
                {event.venue}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Date &amp; Time
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#242565]">
                {formatEventDate(event.date)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Seats Available
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#242565]">
                {availableSeats > 0
                  ? `${availableSeats} seats available`
                  : 'Sold Out (0 seats available)'}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Price Per Seat
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#F5167E]">
                {formatPrice(seatPrice)}
              </dd>
            </div>
          </dl>

          {bookingError && (
            <div className="rounded-xl bg-[#242565] p-1">
              <AlertBanner
                type="error"
                message={bookingError}
                onDismiss={() => setBookingError(null)}
              />
            </div>
          )}

          {bookingSuccess && (
            <div className="rounded-xl bg-[#242565] p-1">
              <AlertBanner
                type="success"
                message={bookingSuccess}
                onDismiss={() => setBookingSuccess(null)}
              />
            </div>
          )}

          {availableSeats > 0 ? (
            <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-[#242565]">Seats:</span>
                <div className="inline-flex items-center gap-3 rounded-full border border-indigo-200 bg-[#F8F9FE] px-2 py-1">
                  <button
                    type="button"
                    onClick={handleDecrease}
                    disabled={selectedQuantity <= 1 || isBooking}
                    aria-label="Decrease number of seats"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-base font-bold text-[#242565] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5522CC]"
                  >
                    -
                  </button>
                  <span
                    data-testid="seat-quantity"
                    aria-live="polite"
                    className="min-w-[1.5rem] text-center text-base font-bold text-[#242565]"
                  >
                    {selectedQuantity}
                  </span>
                  <button
                    type="button"
                    onClick={handleIncrease}
                    disabled={selectedQuantity >= availableSeats || isBooking}
                    aria-label="Increase number of seats"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-base font-bold text-[#242565] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5522CC]"
                  >
                    +
                  </button>
                </div>
                <span className="text-sm font-semibold text-slate-600">
                  Total:{' '}
                  <strong className="text-[#242565]">
                    {formatPrice(seatPrice * selectedQuantity)}
                  </strong>
                </span>
              </div>

              <Button
                type="button"
                variant="primary"
                size="lg"
                isLoading={isBooking}
                loadingText="Booking..."
                onClick={handleBookClick}
              >
                Book
              </Button>
            </div>
          ) : (
            <div className="border-t border-slate-200 pt-5 text-center">
              <p className="inline-block rounded-full bg-rose-50 px-5 py-2 text-sm font-semibold text-rose-700">
                Sold Out — No seats remaining for this event
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
