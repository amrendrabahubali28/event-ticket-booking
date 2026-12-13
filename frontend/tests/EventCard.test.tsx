import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../src/components/events/EventCard';
import type { EventItem } from '../src/services/eventService';

const sampleEvent: EventItem = {
  id: 'evt-1',
  title: 'SBS MTV The Kpop Show',
  description:
    'Experience the biggest live K-pop performances. Enjoy world-class stage production. Meet top artists live. Backstage passes are limited.',
  venue: 'Seoul Olympic Hall',
  category: 'Concert',
  date: '2026-12-20T18:00:00.000Z',
  price: 120,
  totalSeats: 200,
  availableSeats: 45,
};

describe('EventCard', () => {
  it('renders title, 3-sentence truncated description, venue, date, and View button for non-admin without Book', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<EventCard event={sampleEvent} showBookButton={false} onOpenEvent={onSelect} />);

    expect(
      screen.getByRole('heading', { name: /sbs mtv the kpop show/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Experience the biggest live K-pop performances\. Enjoy world-class stage production\. Meet top artists live\.\.\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Backstage passes are limited/i)).not.toBeInTheDocument();
    expect(screen.getByText(/seoul olympic hall/i)).toBeInTheDocument();
    expect(screen.getByText(/dec/i)).toBeInTheDocument();

    const viewBtn = screen.getByRole('button', { name: /view/i });
    expect(viewBtn).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^book$/i })).not.toBeInTheDocument();

    await user.click(viewBtn);
    expect(onSelect).toHaveBeenCalledWith(sampleEvent);
  });

  it('shows Book button when showBookButton is true and opens popup on click', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<EventCard event={sampleEvent} showBookButton={true} onOpenEvent={onSelect} />);

    const bookBtn = screen.getByRole('button', { name: /^book/i });
    expect(bookBtn).toBeInTheDocument();

    await user.click(bookBtn);
    expect(onSelect).toHaveBeenCalledWith(sampleEvent);
  });

  it('shows Edit, Delete, and Add Seats buttons when isAdmin is true and triggers callbacks', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onAddSeats = vi.fn();

    render(
      <EventCard
        event={sampleEvent}
        showBookButton={false}
        isAdmin={true}
        onOpenEvent={vi.fn()}
        onEditEvent={onEdit}
        onDeleteEvent={onDelete}
        onAddSeats={onAddSeats}
      />,
    );

    expect(screen.queryByRole('button', { name: /^view$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^book$/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    expect(onEdit).toHaveBeenCalledWith(sampleEvent);

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    expect(onDelete).toHaveBeenCalledWith('evt-1');

    await user.click(screen.getByRole('button', { name: /add seats/i }));
    expect(onAddSeats).toHaveBeenCalledWith(sampleEvent);
  });
});
