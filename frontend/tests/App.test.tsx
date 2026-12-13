import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../src/App';
import { saveAuthSession } from '../src/utils/jwt';

vi.mock('../src/services/eventService', () => ({
  searchEvents: vi.fn().mockResolvedValue([]),
  bookEvent: vi.fn(),
  getUserBookings: vi.fn().mockResolvedValue([]),
  cancelBooking: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeatsToEvent: vi.fn(),
}));

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders HomePage as the home route', () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('form', { name: /login form/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors from /events back to HomePage', () => {
    window.history.pushState({}, '', '/events');
    render(<App />);

    expect(screen.getByRole('form', { name: /login form/i })).toBeInTheDocument();
  });

  it('renders EventsPage on /events when authenticated', async () => {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = btoa(JSON.stringify({ id: 'u1', email: 'a@b.com', role: 'USER' }));
    saveAuthSession(`${header}.${body}.sig`, {
      id: 'u1',
      name: 'Alice',
      email: 'a@b.com',
      role: 'USER',
    });

    window.history.pushState({}, '', '/events');
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /upcoming events/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('tab', { name: /bookings/i })).toBeInTheDocument();
  });
});
