import { useEffect, useState, type FormEvent } from 'react';
import type { EventItem } from '../../services/eventService';
import { getAvailableSeatsCount } from '../../utils/eventFormatters';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';

export interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
}

/**
 * Modal dialog allowing an admin to add additional seats to an event.
 */
export function AddSeatsModal({
  event,
  onClose,
  onAddSeats,
}: AddSeatsModalProps) {
  const [seats, setSeats] = useState('10');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (keyboardEvent: globalThis.KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    setFormError(null);

    const parsedSeats = Number(seats);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setFormError('Additional seats must be a whole number of at least 1.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddSeats(event.id, parsedSeats);
      onClose();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to add seats.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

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
        aria-labelledby="add-seats-modal-title"
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white text-[#242565] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#ED4690] via-[#A229B8] to-[#5522CC] p-6 text-white">
          <h2 id="add-seats-modal-title" className="text-xl font-extrabold">
            Add Seats
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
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
          <div className="rounded-2xl bg-[#F2F4FF] p-4 text-sm">
            <p className="font-bold text-[#242565]">{event.title}</p>
            <p className="mt-1 text-xs text-slate-600">
              Current availability: {getAvailableSeatsCount(event)} / {event.totalSeats} seats
            </p>
          </div>

          {formError && (
            <div className="rounded-xl bg-[#242565] p-1">
              <AlertBanner
                type="error"
                message={formError}
                onDismiss={() => setFormError(null)}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="additional-seats"
              className="block text-xs font-semibold uppercase tracking-wider text-[#242565]/80"
            >
              Additional Seats
            </label>
            <input
              id="additional-seats"
              name="seats"
              type="number"
              min="1"
              step="1"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-[#F8F9FE] px-3.5 py-2.5 text-sm text-[#242565] transition focus:border-[#5522CC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5522CC]/25"
            />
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
              loadingText="Adding..."
            >
              Add
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
