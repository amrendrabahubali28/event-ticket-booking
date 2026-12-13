import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventDetailModal } from '../src/components/events/EventDetailModal';
import type { EventItem } from '../src/services/eventService';

const sampleEvent: EventItem = {
  id: 'evt-1',
  title: 'SBS MTV The Kpop Show',
  description:
    'First sentence. Second sentence. Third sentence. Fourth sentence with full details.',
  venue: 'Seoul Olympic Hall',
  category: 'Concert',
  date: '2026-12-20T18:00:00.000Z',
  price: 120,
  totalSeats: 200,
  availableSeats: 3,
};

describe('EventDetailModal', () => {
  it('renders full event details inside an accessible dialog', () => {
    render(
      <EventDetailModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBook={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: /sbs mtv the kpop show/i })).toBeInTheDocument();
    expect(screen.getByText(/fourth sentence with full details/i)).toBeInTheDocument();
    expect(screen.getByText(/seoul olympic hall/i)).toBeInTheDocument();
    expect(screen.getByText(/3 seats available/i)).toBeInTheDocument();
    expect(screen.getAllByText(/\$120\.00/).length).toBeGreaterThanOrEqual(1);
  });

  it('allows selecting seat quantity with + and - buttons and submits booking', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn().mockResolvedValueOnce(undefined);

    render(
      <EventDetailModal
        event={sampleEvent}
        onClose={vi.fn()}
        onBook={onBook}
      />,
    );

    const minusBtn = screen.getByRole('button', { name: /decrease number of seats/i });
    const plusBtn = screen.getByRole('button', { name: /increase number of seats/i });

    expect(minusBtn).toBeDisabled();
    expect(screen.getByTestId('seat-quantity')).toHaveTextContent('1');

    await user.click(plusBtn);
    expect(screen.getByTestId('seat-quantity')).toHaveTextContent('2');
    expect(minusBtn).toBeEnabled();

    await user.click(plusBtn);
    expect(screen.getByTestId('seat-quantity')).toHaveTextContent('3');
    expect(plusBtn).toBeDisabled();

    await user.click(minusBtn);
    expect(screen.getByTestId('seat-quantity')).toHaveTextContent('2');

    await user.click(screen.getByRole('button', { name: /^book$/i }));

    await waitFor(() => {
      expect(onBook).toHaveBeenCalledWith('evt-1', 2);
    });
    expect(screen.getByRole('status')).toHaveTextContent(/booked 2 seat/i);
  });

  it('disables booking when no seats are available', () => {
    render(
      <EventDetailModal
        event={{ ...sampleEvent, availableSeats: 0 }}
        onClose={vi.fn()}
        onBook={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/sold out — no seats remaining for this event/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^book$/i })).not.toBeInTheDocument();
  });

  it('closes when Close button or Escape key is pressed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <EventDetailModal
        event={sampleEvent}
        onClose={onClose}
        onBook={vi.fn()}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /close event details/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
