import prisma from '../../config/database';
import { AppError } from '../../middleware/error.middleware';

export interface CreateEventInput {
  title: string;
  description?: string | undefined;
  venue: string;
  category?: string | undefined;
  date: Date;
}

export interface UpdateEventInput {
  title?: string | undefined;
  description?: string | undefined;
  venue?: string | undefined;
  category?: string | undefined;
  date?: Date | undefined;
}

export interface SearchEventsInput {
  name?: string | undefined;
  venue?: string | undefined;
  category?: string | undefined;
  startDate?: Date | undefined;
  endDate?: Date | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
}

export async function createEvent(input: CreateEventInput) {
  return prisma.event.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      venue: input.venue,
      ...(input.category !== undefined ? { category: input.category } : {}),
      date: input.date,
    },
  });
}

export async function getUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      date: { gte: new Date() },
    },
    orderBy: { date: 'asc' },
    include: { seats: true },
  });
}

export async function searchEvents(filters: SearchEventsInput) {
  const where: Record<string, unknown> = {
    date: { gte: new Date() },
  };

  if (filters.name) {
    where.title = { contains: filters.name, mode: 'insensitive' };
  }

  if (filters.venue) {
    where.venue = { contains: filters.venue, mode: 'insensitive' };
  }

  if (filters.category) {
    where.category = { equals: filters.category, mode: 'insensitive' };
  }

  if (filters.startDate || filters.endDate) {
    where.date = {
      ...(filters.startDate ? { gte: filters.startDate } : { gte: new Date() }),
      ...(filters.endDate ? { lte: filters.endDate } : {}),
    };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.seats = {
      some: {
        price: {
          ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
          ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
        },
      },
    };
  }

  return prisma.event.findMany({
    where,
    orderBy: { date: 'asc' },
    include: { seats: true },
  });
}

export async function updateEvent(id: string, input: UpdateEventInput) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  return prisma.event.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.date !== undefined ? { date: input.date } : {}),
    },
  });
}

export async function deleteEvent(id: string) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  await prisma.event.delete({ where: { id } });
}

export async function addSeatsToEvent(id: string, seats: number) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  if (existing.date.getTime() <= Date.now()) {
    throw new AppError('Cannot add seats to a past or ended event', 400);
  }

  return prisma.event.update({
    where: { id },
    data: {
      totalSeats: { increment: seats },
      availableSeats: { increment: seats },
    },
  });
}