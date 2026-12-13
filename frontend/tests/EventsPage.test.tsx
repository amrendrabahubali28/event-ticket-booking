import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { EventsPage } from '../src/pages/EventsPage';
import * as eventService from '../src/services/eventService';
import { saveAuthSession } from '../src/utils/jwt';

vi.mock('../src/services/eventService', () => ({
  searchEvents: vi.fn(),
  bookEvent: vi.fn(),
  getUserBookings: vi.fn(),
  cancelBooking: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeatsToEvent: vi.fn(),
}));

function createFakeJwt(role: 'USER' | 'ADMIN'): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify({ id: 'u-1', email: 'test@example.com', role }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${body}.sig`;
}

const mockEvents: eventService.EventItem[] = [
  {
    id: 'evt-1',
    title: 'Kpop Live Arena',
    description:
      'Amazing live concert. Incredible sound. Top artists performing. VIP seats available.',
    venue: 'Seoul Hall',
    category: 'Music',
    date: '2026-12-24T19:00:00.000Z',
    price: 90,
    totalSeats: 100,
    availableSeats: 10,
  },
];

const mockBookings: eventService.BookingItem[] = [
  {
    id: 'bk-1',
    userId: 'u-1',
    eventId: 'evt-1',
    quantity: 2,
    totalPrice: 180,
    status: 'CONFIRMED',
    createdAt: '2026-12-13T10:00:00.000Z',
    event: mockEvents[0],
  },
];

describe('EventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(eventService.searchEvents).mockResolvedValue(mockEvents);
    vi.mocked(eventService.getUserBookings).mockResolvedValue(mockBookings);
    vi.mocked(eventService.bookEvent).mockResolvedValue(mockBookings[0]);
    vi.mocked(eventService.cancelBooking).mockResolvedValue({
      ...mockBookings[0],
      event: undefined,
      status: 'CANCELLED',
    });
    vi.mocked(eventService.createEvent).mockResolvedValue({
      id: 'evt-new',
      title: 'New Tech Conf',
      category: 'Tech',
      description: 'Future conference.',
      venue: 'Tech Center',
      date: '2026-12-29T10:00:00.000Z',
      price: 50,
      totalSeats: 100,
      availableSeats: 100,
    });
    vi.mocked(eventService.updateEvent).mockResolvedValue({
      ...mockEvents[0],
      title: 'Kpop Live Updated',
    });
    vi.mocked(eventService.deleteEvent).mockResolvedValue(undefined);
    vi.mocked(eventService.addSeatsToEvent).mockResolvedValue({
      ...mockEvents[0],
      totalSeats: 120,
      availableSeats: 30,
    });
  });

  function renderEventsPage() {
    return render(
      <MemoryRouter initialEntries={['/events']}>
        <EventsPage />
      </MemoryRouter>,
    );
  }

  it('fetches events on mount and shows View + Book buttons when JWT role is USER', async () => {
    saveAuthSession(createFakeJwt('USER'), {
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /kpop live arena/i })).toBeInTheDocument();
    });

    expect(eventService.searchEvents).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /^view$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^book$/i })).toBeInTheDocument();
  });

  it('renders admin controls (Add Event, Edit, Delete, Add Seats) and hides Bookings tab when JWT role is ADMIN', async () => {
    saveAuthSession(createFakeJwt('ADMIN'), {
      id: 'a-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /kpop live arena/i })).toBeInTheDocument();
    });

    expect(screen.queryByRole('tab', { name: /bookings/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add event/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^edit$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^delete$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^view$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^book$/i })).not.toBeInTheDocument();
  });

  it('allows ADMIN to create a new event via Add Event modal', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('ADMIN'), {
      id: 'a-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /kpop live arena/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /add event/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/title/i), 'New Tech Conf');
    await user.type(within(dialog).getByLabelText(/venue/i), 'Tech Center');
    await user.type(within(dialog).getByLabelText(/date/i), '2026-12-29T10:00');
    await user.clear(within(dialog).getByLabelText(/total seats/i));
    await user.type(within(dialog).getByLabelText(/total seats/i), '100');
    await user.click(within(dialog).getByRole('button', { name: /add event/i }));

    await waitFor(() => {
      expect(eventService.createEvent).toHaveBeenCalled();
    });
    expect(screen.getByRole('heading', { name: /new tech conf/i })).toBeInTheDocument();
  });

  it('allows ADMIN to edit an existing event via Edit modal', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('ADMIN'), {
      id: 'a-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^edit$/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    const dialog = screen.getByRole('dialog');
    await user.clear(within(dialog).getByLabelText(/title/i));
    await user.type(within(dialog).getByLabelText(/title/i), 'Kpop Live Updated');
    await user.click(within(dialog).getByRole('button', { name: /update event/i }));

    await waitFor(() => {
      expect(eventService.updateEvent).toHaveBeenCalledWith(
        'evt-1',
        expect.objectContaining({ title: 'Kpop Live Updated' }),
        expect.any(String),
      );
    });
    expect(screen.getByRole('heading', { name: /kpop live updated/i })).toBeInTheDocument();
  });

  it('allows ADMIN to add seats to an event via Add Seats modal', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('ADMIN'), {
      id: 'a-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /add seats/i }));
    const dialog = screen.getByRole('dialog');
    await user.clear(within(dialog).getByLabelText(/additional seats/i));
    await user.type(within(dialog).getByLabelText(/additional seats/i), '20');
    await user.click(within(dialog).getByRole('button', { name: /^add$/i }));

    await waitFor(() => {
      expect(eventService.addSeatsToEvent).toHaveBeenCalledWith(
        'evt-1',
        20,
        expect.any(String),
      );
    });
    expect(screen.getByText(/30 seats left/i)).toBeInTheDocument();
  });

  it('allows ADMIN to delete an event from the list', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('ADMIN'), {
      id: 'a-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^delete$/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(eventService.deleteEvent).toHaveBeenCalledWith('evt-1', expect.any(String));
    });
    expect(screen.queryByRole('heading', { name: /kpop live arena/i })).not.toBeInTheDocument();
  });

  it('submits search filters via GET /api/events/search', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('USER'), {
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /kpop live arena/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event name/i), 'Kpop');
    await user.type(screen.getByLabelText(/venue/i), 'Seoul');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenLastCalledWith(
        expect.objectContaining({
          name: 'Kpop',
          venue: 'Seoul',
        }),
        expect.any(String),
      );
    });
  });

  it('opens popup on View/Book click, adjusts seat count, and books event via POST', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('USER'), {
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^book$/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^book$/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/VIP seats available/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /increase number of seats/i }));
    await user.click(within(dialog).getByRole('button', { name: /^book$/i }));

    await waitFor(() => {
      expect(eventService.bookEvent).toHaveBeenCalledWith('evt-1', 2, expect.any(String));
    });
    expect(within(dialog).getByText(/8 seats available/i)).toBeInTheDocument();
  });

  it('switches to Bookings tab and displays user booking cards', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('USER'), {
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });

    renderEventsPage();

    const bookingsTab = screen.getByRole('tab', { name: /bookings/i });
    await user.click(bookingsTab);

    expect(bookingsTab).toHaveAttribute('aria-selected', 'true');

    await waitFor(() => {
      expect(eventService.getUserBookings).toHaveBeenCalled();
    });
    expect(screen.getByRole('heading', { name: /kpop live arena/i })).toBeInTheDocument();
    expect(screen.getByText(/2\s*seats?\s*booked/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('cancels a booking via POST /api/bookings/:id/cancel, marks it cancelled, and hides Cancel button', async () => {
    const user = userEvent.setup();
    saveAuthSession(createFakeJwt('USER'), {
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });

    renderEventsPage();

    await user.click(screen.getByRole('tab', { name: /bookings/i }));

    const cancelButton = await screen.findByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(eventService.cancelBooking).toHaveBeenCalledWith('bk-1', expect.any(String));
    });

    expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    // Preserves event title even when cancel endpoint omits nested event object
    expect(screen.getByRole('heading', { name: /kpop live arena/i })).toBeInTheDocument();
  });
});
