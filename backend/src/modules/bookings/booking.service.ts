import prisma from '../../config/database';
import { AppError } from '../../middleware/error.middleware';

export async function bookEventTickets(
  userId: string,
  eventId: string,
  quantity: number,
) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    if (event.date.getTime() <= Date.now()) {
      throw new AppError('Cannot book tickets for a past event', 400);
    }

    // Atomic conditional decrement prevents overbooking under concurrent requests
    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        availableSeats: { gte: quantity },
      },
      data: {
        availableSeats: { decrement: quantity },
      },
    });

    if (updated.count === 0) {
      throw new AppError('Not enough available seats', 409);
    }

    const totalPrice = event.price * quantity;

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        quantity,
        totalPrice,
        status: 'CONFIRMED',
      },
    });

    return booking;
  });
}

export async function cancelBooking(userId: string, bookingId: string) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.userId !== userId) {
      throw new AppError('You are not authorized to cancel this booking', 403);
    }

    if (booking.event.date.getTime() <= Date.now()) {
      throw new AppError('Cannot cancel booking after the event has started', 400);
    }

    // Atomic conditional status transition prevents double seat restoration
    const updated = await tx.booking.updateMany({
      where: {
        id: bookingId,
        status: 'CONFIRMED',
      },
      data: {
        status: 'CANCELLED',
      },
    });

    if (updated.count === 0) {
      throw new AppError('Booking is already cancelled', 409);
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        availableSeats: { increment: booking.quantity },
      },
    });

    return tx.booking.findUnique({ where: { id: bookingId } });
  });
}

export async function getUserBookings(userId: string) {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getBookingById(userId: string, bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { event: true },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.userId !== userId) {
    throw new AppError('You are not authorized to view this booking', 403);
  }

  return booking;
}
