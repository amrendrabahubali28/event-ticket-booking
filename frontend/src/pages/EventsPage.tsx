import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AddSeatsModal } from '../components/events/AddSeatsModal';
import { BookingCard } from '../components/events/BookingCard';
import { EventCard } from '../components/events/EventCard';
import { EventDetailModal } from '../components/events/EventDetailModal';
import { EventFilters } from '../components/events/EventFilters';
import { EventFormModal } from '../components/events/EventFormModal';
import { Navbar } from '../components/layout/Navbar';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import {
  addSeatsToEvent,
  bookEvent,
  cancelBooking,
  createEvent,
  deleteEvent,
  getUserBookings,
  searchEvents,
  updateEvent,
  type BookingItem,
  type EventItem,
  type EventMutationPayload,
  type EventSearchFilters,
} from '../services/eventService';
import {
  clearAuthSession,
  decodeJwtPayload,
  getStoredToken,
  getStoredUser,
  isAdminRole,
  isUserRole,
} from '../utils/jwt';

type DashboardTab = 'events' | 'bookings';

/**
 * Authenticated events and bookings page with role-aware controls:
 * - USER: Upcoming Events + Bookings tabs, View/Book modal, Cancel booking
 * - ADMIN: Upcoming Events management (Add Event, Edit, Delete, Add Seats), no Bookings section
 */
export function EventsPage() {
  const navigate = useNavigate();
  const token = getStoredToken() ?? '';
  const storedUser = getStoredUser();
  const decodedToken = decodeJwtPayload(token);

  const activeUser = storedUser ?? {
    id: decodedToken?.id ?? 'user',
    name: decodedToken?.email ?? 'Eventora Member',
    email: decodedToken?.email ?? '',
    role: decodedToken?.role,
  };

  const isAdmin = isAdminRole(token);
  const canBookFromCard = isUserRole(token);

  const [activeTab, setActiveTab] = useState<DashboardTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(Boolean(token));
  const [eventsError, setEventsError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventItem | null>(null);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  const eventsTabRef = useRef<HTMLButtonElement>(null);
  const bookingsTabRef = useRef<HTMLButtonElement>(null);

  const fetchEvents = useCallback(
    async (filters: EventSearchFilters = {}) => {
      if (!token) return;
      setEventsLoading(true);
      setEventsError(null);
      try {
        const result = await searchEvents(filters, token);
        setEvents(result);
      } catch (error) {
        setEventsError(
          error instanceof Error ? error.message : 'Unable to load upcoming events.',
        );
      } finally {
        setEventsLoading(false);
      }
    },
    [token],
  );

  const fetchBookings = useCallback(async () => {
    if (!token || isAdmin) return;
    setBookingsLoading(true);
    setBookingsError(null);
    try {
      const result = await getUserBookings(token);
      setBookings(result);
    } catch (error) {
      setBookingsError(
        error instanceof Error ? error.message : 'Unable to load your bookings.',
      );
    } finally {
      setBookingsLoading(false);
    }
  }, [token, isAdmin]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    searchEvents({}, token)
      .then((result) => {
        if (!cancelled) {
          setEvents(result);
          setEventsError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setEventsError(
            error instanceof Error ? error.message : 'Unable to load upcoming events.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setEventsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const switchToTab = (tab: DashboardTab) => {
    if (isAdmin && tab === 'bookings') return;
    setActiveTab(tab);
    if (tab === 'bookings') {
      void fetchBookings();
    }
  };

  const handleBookEvent = async (eventId: string, quantity: number) => {
    await bookEvent(eventId, quantity, token);

    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId
          ? { ...evt, availableSeats: Math.max(0, evt.availableSeats - quantity) }
          : evt,
      ),
    );

    setSelectedEvent((prev) =>
      prev && prev.id === eventId
        ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - quantity) }
        : prev,
    );

    void fetchBookings();
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!token) return;
    setCancellingBookingId(bookingId);
    setBookingsError(null);

    try {
      const cancelled = await cancelBooking(bookingId, token);
      const targetBooking = bookings.find((b) => b.id === bookingId);

      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId
            ? {
                ...item,
                ...cancelled,
                status: cancelled?.status ?? 'CANCELLED',
                event: cancelled?.event ?? item.event,
              }
            : item,
        ),
      );

      if (targetBooking) {
        setEvents((prev) =>
          prev.map((evt) =>
            evt.id === targetBooking.eventId
              ? { ...evt, availableSeats: evt.availableSeats + targetBooking.quantity }
              : evt,
          ),
        );
      }
    } catch (error) {
      setBookingsError(
        error instanceof Error ? error.message : 'Unable to cancel booking.',
      );
    } finally {
      setCancellingBookingId(null);
    }
  };

  const handleCreateOrUpdateEvent = async (payload: EventMutationPayload) => {
    if (editingEvent) {
      const updated = await updateEvent(editingEvent.id, payload, token);
      setEvents((prev) =>
        prev.map((evt) =>
          evt.id === editingEvent.id ? { ...evt, ...updated } : evt,
        ),
      );
    } else {
      const created = await createEvent(payload, token);
      setEvents((prev) => [created, ...prev]);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!token) return;
    setDeletingEventId(eventId);
    setEventsError(null);
    try {
      await deleteEvent(eventId, token);
      setEvents((prev) => prev.filter((evt) => evt.id !== eventId));
    } catch (error) {
      setEventsError(
        error instanceof Error ? error.message : 'Unable to delete event.',
      );
    } finally {
      setDeletingEventId(null);
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    const updated = await addSeatsToEvent(eventId, seats, token);
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId
          ? {
              ...evt,
              ...updated,
              totalSeats: updated?.totalSeats ?? evt.totalSeats + seats,
              availableSeats: updated?.availableSeats ?? evt.availableSeats + seats,
            }
          : evt,
      ),
    );
  };

  const handleLogout = () => {
    clearAuthSession();
    navigate('/', { replace: true });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextTab: DashboardTab = activeTab === 'events' ? 'bookings' : 'events';
      switchToTab(nextTab);
      if (nextTab === 'events') {
        eventsTabRef.current?.focus();
      } else {
        bookingsTabRef.current?.focus();
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      switchToTab('events');
      eventsTabRef.current?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      switchToTab('bookings');
      bookingsTabRef.current?.focus();
    }
  };

  const showEventsTab = isAdmin || activeTab === 'events';

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#F8F9FE] text-[#242565]">
      <div className="bg-gradient-to-r from-[#ED4690] via-[#A229B8] to-[#5522CC] pb-10 text-white">
        <Navbar user={activeUser} onLogout={handleLogout} />

        <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
                Discover Events. Book Tickets. Create Memories.
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Eventora Events Portal
              </h1>
            </div>

            {isAdmin ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => {
                  setEditingEvent(null);
                  setIsAddModalOpen(true);
                }}
              >
                Add Event
              </Button>
            ) : (
              <div
                role="tablist"
                aria-label="Events and bookings sections"
                className="inline-grid grid-cols-2 rounded-full bg-[#242565]/80 p-1 backdrop-blur-sm"
              >
                <button
                  ref={eventsTabRef}
                  id="events-tab"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'events'}
                  aria-controls="events-tabpanel"
                  tabIndex={activeTab === 'events' ? 0 : -1}
                  onClick={() => switchToTab('events')}
                  onKeyDown={handleTabKeyDown}
                  className={`rounded-full px-5 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    activeTab === 'events'
                      ? 'bg-[#F5167E] text-white shadow-md shadow-[#F5167E]/30'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  Upcoming Events
                </button>

                <button
                  ref={bookingsTabRef}
                  id="bookings-tab"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'bookings'}
                  aria-controls="bookings-tabpanel"
                  tabIndex={activeTab === 'bookings' ? 0 : -1}
                  onClick={() => switchToTab('bookings')}
                  onKeyDown={handleTabKeyDown}
                  className={`rounded-full px-5 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    activeTab === 'bookings'
                      ? 'bg-[#F5167E] text-white shadow-md shadow-[#F5167E]/30'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  Bookings
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {showEventsTab ? (
          <section
            id="events-tabpanel"
            role={isAdmin ? undefined : 'tabpanel'}
            aria-labelledby={isAdmin ? undefined : 'events-tab'}
            className="space-y-6"
          >
            <EventFilters
              onSearch={(filters) => {
                void fetchEvents(filters);
              }}
              isLoading={eventsLoading}
            />

            {eventsError && (
              <div className="rounded-xl bg-[#242565] p-1">
                <AlertBanner
                  type="error"
                  message={eventsError}
                  onDismiss={() => setEventsError(null)}
                />
              </div>
            )}

            {eventsLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl bg-white p-12 text-center text-sm font-medium text-slate-500 shadow-sm"
              >
                Loading upcoming events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-indigo-200 bg-white p-12 text-center">
                <p className="text-base font-semibold text-[#242565]">
                  No upcoming events matched your search.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing or adjusting your filters above.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((eventItem) => (
                  <EventCard
                    key={eventItem.id}
                    event={eventItem}
                    showBookButton={canBookFromCard}
                    isAdmin={isAdmin}
                    isDeleting={deletingEventId === eventItem.id}
                    onOpenEvent={(item) => setSelectedEvent(item)}
                    onEditEvent={(item) => {
                      setEditingEvent(item);
                      setIsAddModalOpen(true);
                    }}
                    onDeleteEvent={(id) => {
                      void handleDeleteEvent(id);
                    }}
                    onAddSeats={(item) => setAddSeatsTarget(item)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <section
            id="bookings-tabpanel"
            role="tabpanel"
            aria-labelledby="bookings-tab"
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-extrabold text-[#242565]">Your Bookings</h2>
              <span className="rounded-full bg-[#F2F4FF] px-4 py-1.5 text-xs font-semibold text-[#5522CC]">
                {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
              </span>
            </div>

            {bookingsError && (
              <div className="rounded-xl bg-[#242565] p-1">
                <AlertBanner
                  type="error"
                  message={bookingsError}
                  onDismiss={() => setBookingsError(null)}
                />
              </div>
            )}

            {bookingsLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl bg-white p-12 text-center text-sm font-medium text-slate-500 shadow-sm"
              >
                Loading your bookings...
              </div>
            ) : bookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-indigo-200 bg-white p-12 text-center">
                <p className="text-base font-semibold text-[#242565]">
                  You have no bookings yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Switch to Upcoming Events to discover and book tickets.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {bookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onCancel={(id) => {
                      void handleCancelBooking(id);
                    }}
                    isCancelling={cancellingBookingId === booking.id}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {selectedEvent && (
        <EventDetailModal
          key={selectedEvent.id}
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBook={handleBookEvent}
        />
      )}

      {isAddModalOpen && (
        <EventFormModal
          key={editingEvent?.id ?? 'new-event'}
          initialEvent={editingEvent}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingEvent(null);
          }}
          onSubmit={handleCreateOrUpdateEvent}
        />
      )}

      {addSeatsTarget && (
        <AddSeatsModal
          key={addSeatsTarget.id}
          event={addSeatsTarget}
          onClose={() => setAddSeatsTarget(null)}
          onAddSeats={handleAddSeats}
        />
      )}

      <footer className="bg-[#0A075F] py-5 text-center text-xs text-indigo-200/80">
        <p>&copy; {new Date().getFullYear()} Eventora. All rights reserved.</p>
      </footer>
    </div>
  );
}
