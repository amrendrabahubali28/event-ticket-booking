import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingCard } from '../src/components/events/BookingCard';
import type { BookingItem } from '../src/services/eventService';

const baseBooking: BookingItem = {
  id: 'bk-1',
  userId: 'u-1',
  eventId: 'evt-1',
  quantity: 4,
  totalPrice: 320,
  status: 'CONFIRMED',
  createdAt: '2026-12-13T10:00:00.000Z',
  event: {
    id: 'evt-1',
    title: 'Jazz & Indie Live',
    description:
      'First sentence. Second sentence. Third sentence. Fourth hidden sentence.',
    venue: 'Jakarta Hall',
    date: '2026-12-22T20:00:00.000Z',
    price: 80,
    totalSeats: 100,
    availableSeats: 60,
  },
};

describe('BookingCard', () => {
  it('renders event name, short description, date, seats booked, and Cancel button for confirmed bookings', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(<BookingCard booking={baseBooking} onCancel={onCancel} />);

    expect(
      screen.getByRole('heading', { name: /jazz & indie live/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/First sentence\. Second sentence\. Third sentence\.\.\./),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Fourth hidden sentence/i)).not.toBeInTheDocument();
    expect(screen.getByText(/dec/i)).toBeInTheDocument();
    expect(screen.getByText(/4\s*seats?\s*booked/i)).toBeInTheDocument();

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    expect(cancelButton).toBeEnabled();
    await user.click(cancelButton);
    expect(onCancel).toHaveBeenCalledWith('bk-1');
  });

  it('shows cancelling loading state while cancellation is in progress', () => {
    render(<BookingCard booking={baseBooking} onCancel={vi.fn()} isCancelling />);

    const cancelButton = screen.getByRole('button', { name: /cancelling/i });
    expect(cancelButton).toBeDisabled();
    expect(cancelButton).toHaveAttribute('aria-busy', 'true');
  });

  it('displays a cancelled mark and hides the Cancel button when booking status is CANCELLED', () => {
    render(
      <BookingCard
        booking={{ ...baseBooking, status: 'CANCELLED' }}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });
});
