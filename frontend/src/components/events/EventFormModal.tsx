import { useEffect, useState, type FormEvent } from 'react';
import type { EventItem, EventMutationPayload } from '../../services/eventService';
import { getSeatPrice } from '../../utils/eventFormatters';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';

export interface EventFormModalProps {
  initialEvent?: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventMutationPayload) => Promise<void>;
}

function toDateTimeLocal(isoDate?: string): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Modal dialog for creating or editing an event (Admin workflow).
 */
export function EventFormModal({
  initialEvent,
  onClose,
  onSubmit,
}: EventFormModalProps) {
  const isEditMode = Boolean(initialEvent);

  const [title, setTitle] = useState(initialEvent?.title ?? '');
  const [category, setCategory] = useState(initialEvent?.category ?? '');
  const [description, setDescription] = useState(initialEvent?.description ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [date, setDate] = useState(toDateTimeLocal(initialEvent?.date));
  const [price, setPrice] = useState(
    initialEvent ? String(getSeatPrice(initialEvent)) : '0',
  );
  const [totalSeats, setTotalSeats] = useState(
    initialEvent ? String(initialEvent.totalSeats) : '1',
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Event title is required.');
      return;
    }
    if (!venue.trim()) {
      setFormError('Venue is required.');
      return;
    }
    if (!date || Number.isNaN(Date.parse(date))) {
      setFormError('Please provide a valid event date and time.');
      return;
    }

    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Price must be 0 or greater.');
      return;
    }

    const parsedSeats = Number(totalSeats);
    if (!Number.isInteger(parsedSeats) || parsedSeats <= 0) {
      setFormError('Total seats must be greater than 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        ...(category.trim() ? { category: category.trim() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        venue: venue.trim(),
        date: new Date(date).toISOString(),
        price: parsedPrice,
        totalSeats: parsedSeats,
      });
      onClose();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to save event.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelClass =
    'block text-xs font-semibold uppercase tracking-wider text-[#242565]/80';
  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-[#F8F9FE] px-3.5 py-2.5 text-sm text-[#242565] placeholder:text-slate-400 transition focus:border-[#5522CC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5522CC]/25';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A075F]/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-modal-title"
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white text-[#242565] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#ED4690] via-[#A229B8] to-[#5522CC] p-6 text-white">
          <h2 id="event-form-modal-title" className="text-xl font-extrabold sm:text-2xl">
            {isEditMode ? 'Edit Event' : 'Add Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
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

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {formError && (
            <div className="rounded-xl bg-[#242565] p-1">
              <AlertBanner
                type="error"
                message={formError}
                onDismiss={() => setFormError(null)}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="event-title" className={labelClass}>
                Title
              </label>
              <input
                id="event-title"
                name="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SBS MTV The Kpop Show"
                required
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-category" className={labelClass}>
                Category
              </label>
              <input
                id="event-category"
                name="category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Music, Tech"
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-venue" className={labelClass}>
                Venue
              </label>
              <input
                id="event-venue"
                name="venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Seoul Olympic Hall"
                required
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="event-description" className={labelClass}>
                Description
              </label>
              <textarea
                id="event-description"
                name="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the event experience..."
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="event-date" className={labelClass}>
                Date &amp; Time
              </label>
              <input
                id="event-date"
                name="date"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-price" className={labelClass}>
                Price
              </label>
              <input
                id="event-price"
                name="price"
                type="number"
                min="0"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="event-total-seats" className={labelClass}>
                Total Seats
              </label>
              <input
                id="event-total-seats"
                name="totalSeats"
                type="number"
                min="1"
                step="1"
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                required
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              loadingText={isEditMode ? 'Updating...' : 'Adding...'}
            >
              {isEditMode ? 'Update Event' : 'Add Event'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
