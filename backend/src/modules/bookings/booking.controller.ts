import type { Response, NextFunction } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { AppError } from '../../middleware/error.middleware';
import {bookEventTickets, cancelBooking, getBookingById, getUserBookings} from './booking.service';

const bookTicketsSchema = z.object({
  quantity: z
    .number({ error: 'Quantity must be a positive integer' })
    .int('Quantity must be an integer')
    .positive('Quantity must be at least 1'),
});

export async function bookEventHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const parsed = bookTicketsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid quantity', 400);
    }

    const booking = await bookEventTickets(
      req.user.id,
      String(req.params.id),
      parsed.data.quantity,
    );

    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const booking = await cancelBooking(req.user.id, String(req.params.id));
    res.status(200).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function getUserBookingsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const bookings = await getUserBookings(req.user.id);
    res.status(200).json({ bookings });
  } catch (err) {
    next(err);
  }
}

export async function getBookingByIdHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const booking = await getBookingById(req.user.id, String(req.params.id));
    res.status(200).json({ booking });
  } catch (err) {
    next(err);
  }
}
