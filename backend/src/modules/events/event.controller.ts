import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  addSeatsToEvent, createEvent, deleteEvent, getUpcomingEvents, searchEvents, updateEvent} from './event.service';
import { AppError } from '../../middleware/error.middleware';

const futureDateSchema = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date format')
  .transform((val) => new Date(val))
  .refine((date) => date.getTime() > Date.now(), 'Event date must be in the future');

const createEventSchema = z.object({
  code: z.string().trim().min(1, 'Event code cannot be empty').optional(),
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional(),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1).optional(),
  date: futureDateSchema,
  price: z.coerce.number().min(0, 'Price must be >= 0').optional(),
  totalSeats: z.coerce
    .number()
    .int('Total seats must be an integer')
    .min(0, 'Total seats must be >= 0')
    .optional(),
});

const updateEventSchema = z
  .object({
    code: z.string().trim().min(1, 'Event code cannot be empty').optional(),
    title: z.string().trim().min(1, 'Title cannot be empty').optional(),
    description: z.string().trim().optional(),
    venue: z.string().trim().min(1, 'Venue cannot be empty').optional(),
    category: z.string().trim().min(1).optional(),
    date: futureDateSchema.optional(),
    price: z.coerce.number().min(0, 'Price must be >= 0').optional(),
    totalSeats: z.coerce
      .number()
      .int('Total seats must be an integer')
      .min(0, 'Total seats must be >= 0')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required');

const searchQuerySchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    startDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid startDate')
      .transform((val) => new Date(val))
      .optional(),
    endDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid endDate')
      .transform((val) => new Date(val))
      .optional(),
    minPrice: z.coerce.number().min(0, 'minPrice must be >= 0').optional(),
    maxPrice: z.coerce.number().min(0, 'maxPrice must be >= 0').optional(),
  })
  .refine(
    (q) => !(q.startDate && q.endDate && q.startDate > q.endDate),
    'startDate must be before or equal to endDate',
  )
  .refine(
    (q) => !(q.minPrice !== undefined && q.maxPrice !== undefined && q.minPrice > q.maxPrice),
    'minPrice must be less than or equal to maxPrice',
  );

export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid event data', 400);
    }

    const event = await createEvent(parsed.data);
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function getUpcomingEventsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const events = await getUpcomingEvents();
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function searchEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid search parameters', 400);
    }

    const events = await searchEvents(parsed.data);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = String(req.params.id);
    const parsed = updateEventSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid update payload', 400);
    }

    const event = await updateEvent(id, parsed.data);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteEvent(String(req.params.id));
    res.status(200).json({ message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
}

const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seat count must be a positive integer' })
    .int('Seat count must be an integer')
    .positive('Seat count must be at least 1'),
});

export async function addSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = addSeatsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? 'Invalid seat count', 400);
    }

    const event = await addSeatsToEvent(String(req.params.id), parsed.data.seats);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}