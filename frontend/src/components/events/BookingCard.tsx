import type { BookingItem } from '../../services/eventService';
import {
  formatEventDate,
  truncateToSentences,
} from '../../utils/eventFormatters';
import { Button } from '../ui/Button';

export interface BookingCardProps {
  booking: BookingItem;
  onCancel?: (bookingId: string) => void;
  isCancelling?: boolean;
}

/**
 * Displays a user's event booking summary card with cancel support
 * for active bookings and a cancelled mark once cancelled.
 */
export function BookingCard({
  booking,
  onCancel,
  isCancelling = false,
}: BookingCardProps) {
  const eventTitle = booking.event?.title ?? 'Event Booking';
  const shortDescription = truncateToSentences(booking.event?.description, 3);
  const eventDate = formatEventDate(booking.event?.date ?? booking.createdAt);
  const seatLabel = booking.quantity === 1 ? 'seat' : 'seats';
  const isCancelled = booking.status.toUpperCase() === 'CANCELLED';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-indigo-100 bg-white p-5 shadow-md shadow-indigo-950/5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-snug text-[#242565]">
            {eventTitle}
          </h3>
          <span
            aria-label={isCancelled ? 'Booking cancelled' : `Booking status: ${booking.status}`}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
              isCancelled
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {isCancelled && <span aria-hidden="true">✕</span>}
            <span>{booking.status}</span>
          </span>
        </div>

        <p className="text-sm leading-relaxed text-[#6A6A6A]">
          {shortDescription}
        </p>
      </div>

      <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
        <dl className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div>
            <dt className="sr-only">Event Date</dt>
            <dd className="font-medium text-[#242565]">{eventDate}</dd>
          </div>
          <div>
            <dt className="sr-only">Seats Booked</dt>
            <dd className="rounded-full bg-[#F2F4FF] px-3 py-1 font-bold text-[#5522CC]">
              {booking.quantity} {seatLabel} booked
            </dd>
          </div>
        </dl>

        {!isCancelled && onCancel && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            fullWidth
            isLoading={isCancelling}
            loadingText="Cancelling..."
            aria-label={
              isCancelling
                ? `Cancelling booking for ${eventTitle}`
                : `Cancel booking for ${eventTitle}`
            }
            onClick={() => onCancel(booking.id)}
          >
            Cancel Booking
          </Button>
        )}
      </div>
    </article>
  );
}
