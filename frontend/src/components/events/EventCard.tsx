import type { EventItem } from '../../services/eventService';
import {
  formatEventDate,
  formatPrice,
  getAvailableSeatsCount,
  getSeatPrice,
  truncateToSentences,
} from '../../utils/eventFormatters';
import { Button } from '../ui/Button';

export interface EventCardProps {
  event: EventItem;
  showBookButton: boolean;
  isAdmin?: boolean;
  isDeleting?: boolean;
  onOpenEvent: (event: EventItem) => void;
  onEditEvent?: (event: EventItem) => void;
  onDeleteEvent?: (eventId: string) => void;
  onAddSeats?: (event: EventItem) => void;
}

/**
 * Upcoming event summary card displaying title, 3-sentence description,
 * venue, date, and role-specific action buttons (User: View/Book, Admin: Edit/Delete/Add Seats).
 */
export function EventCard({
  event,
  showBookButton,
  isAdmin = false,
  isDeleting = false,
  onOpenEvent,
  onEditEvent,
  onDeleteEvent,
  onAddSeats,
}: EventCardProps) {
  const shortDescription = truncateToSentences(event.description, 3);
  const formattedDate = formatEventDate(event.date);
  const availableSeats = getAvailableSeatsCount(event);
  const seatPrice = getSeatPrice(event);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-md shadow-indigo-950/5 transition hover:-translate-y-0.5 hover:shadow-xl">
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#ED4690] via-[#A229B8] to-[#5522CC] px-5 py-3.5 text-white">
        <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
          {event.category?.trim() || 'Live Event'}
        </span>
        <span className="text-xs font-semibold text-white/95">
          {formatPrice(seatPrice)}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-3">
          <h3 className="text-lg font-bold leading-snug text-[#242565]">
            {event.title}
          </h3>

          <p className="text-sm leading-relaxed text-[#6A6A6A]">
            {shortDescription}
          </p>

          <dl className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <div className="flex items-center justify-between gap-2">
              <dt className="font-semibold text-[#242565]">Venue</dt>
              <dd className="truncate text-right">{event.venue}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-semibold text-[#242565]">Date</dt>
              <dd className="text-right">{formattedDate}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="font-semibold text-[#242565]">Availability</dt>
              <dd
                className={
                  availableSeats > 0
                    ? 'font-semibold text-emerald-700'
                    : 'font-semibold text-rose-600'
                }
              >
                {availableSeats > 0 ? `${availableSeats} seats left` : 'Sold Out'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 pt-1">
          {isAdmin ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onEditEvent?.(event)}
                className="flex-1"
              >
                Edit
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => onAddSeats?.(event)}
                className="flex-1"
              >
                Add Seats
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={isDeleting}
                loadingText="Deleting..."
                onClick={() => onDeleteEvent?.(event.id)}
                className="flex-1 bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-600"
              >
                Delete
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onOpenEvent(event)}
                className="flex-1"
              >
                View
              </Button>

              {showBookButton && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenEvent(event)}
                  className="flex-1"
                >
                  Book
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
