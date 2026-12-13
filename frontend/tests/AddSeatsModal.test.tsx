import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddSeatsModal } from '../src/components/events/AddSeatsModal';
import type { EventItem } from '../src/services/eventService';

const sampleEvent: EventItem = {
  id: 'evt-1',
  title: 'Jazz Night',
  venue: 'Blue Note Hall',
  date: '2026-12-28T19:30:00.000Z',
  price: 65,
  totalSeats: 100,
  availableSeats: 40,
};

describe('AddSeatsModal', () => {
  it('validates positive seat count and submits additional seats', async () => {
    const user = userEvent.setup();
    const onAddSeats = vi.fn().mockResolvedValueOnce(undefined);

    render(
      <AddSeatsModal
        event={sampleEvent}
        onClose={vi.fn()}
        onAddSeats={onAddSeats}
      />,
    );

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByText(/jazz night/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/additional seats/i);
    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 1/i);
    expect(onAddSeats).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, '25');
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    await waitFor(() => {
      expect(onAddSeats).toHaveBeenCalledWith('evt-1', 25);
    });
  });

  it('closes when Escape key is pressed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <AddSeatsModal
        event={sampleEvent}
        onClose={onClose}
        onAddSeats={vi.fn()}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
