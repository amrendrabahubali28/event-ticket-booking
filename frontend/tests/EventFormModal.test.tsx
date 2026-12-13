import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventFormModal } from '../src/components/events/EventFormModal';
import type { EventItem } from '../src/services/eventService';

const existingEvent: EventItem = {
  id: 'evt-1',
  title: 'Jazz Night',
  category: 'Music',
  description: 'Smooth live jazz concert.',
  venue: 'Blue Note Hall',
  date: '2026-12-28T19:30:00.000Z',
  price: 65,
  totalSeats: 120,
  availableSeats: 80,
};

describe('EventFormModal', () => {
  it('renders Add Event form with all required fields and validates totalSeats > 0', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<EventFormModal onClose={vi.fn()} onSubmit={onSubmit} />);

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: /add event/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/title/i), 'Rock Fest');
    await user.type(screen.getByLabelText(/category/i), 'Concert');
    await user.type(screen.getByLabelText(/description/i), 'Loud rock show.');
    await user.type(screen.getByLabelText(/venue/i), 'City Stadium');
    await user.type(screen.getByLabelText(/date/i), '2026-12-30T20:00');
    await user.clear(screen.getByLabelText(/price/i));
    await user.type(screen.getByLabelText(/price/i), '75');
    await user.clear(screen.getByLabelText(/total seats/i));
    await user.type(screen.getByLabelText(/total seats/i), '0');

    await user.click(screen.getByRole('button', { name: /add event/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/greater than 0/i);
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/total seats/i));
    await user.type(screen.getByLabelText(/total seats/i), '250');
    await user.click(screen.getByRole('button', { name: /add event/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Rock Fest',
          category: 'Concert',
          description: 'Loud rock show.',
          venue: 'City Stadium',
          price: 75,
          totalSeats: 250,
        }),
      );
    });
  });

  it('prefills fields and shows Update Event button in edit mode', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValueOnce(undefined);

    render(
      <EventFormModal
        initialEvent={existingEvent}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByRole('heading', { name: /edit event/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/title/i)).toHaveValue('Jazz Night');
    expect(screen.getByLabelText(/venue/i)).toHaveValue('Blue Note Hall');
    expect(screen.getByLabelText(/total seats/i)).toHaveValue(120);

    const updateButton = screen.getByRole('button', { name: /update event/i });
    expect(updateButton).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/title/i), 'Jazz Night Deluxe');
    await user.click(updateButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Jazz Night Deluxe',
          venue: 'Blue Note Hall',
          totalSeats: 120,
        }),
      );
    });
  });
});
