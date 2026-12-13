import prisma from '../../config/database';
import { AppError } from '../../middleware/error.middleware';

export interface CreateEventInput {
  code?: string | undefined;
  title: string;
  description?: string | undefined;
  venue: string;
  category?: string | undefined;
  date: Date;
  price?: number | undefined;
  totalSeats?: number | undefined;
}

export interface UpdateEventInput {
  code?: string | undefined;
  title?: string | undefined;
  description?: string | undefined;
  venue?: string | undefined;
  category?: string | undefined;
  date?: Date | undefined;
  price?: number | undefined;
  totalSeats?: number | undefined;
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

async function ensureUniqueEventCode(code: string, excludeEventId?: string): Promise<string> {
  const normalizedCode = code.trim();
  const conflict = await prisma.event.findFirst({
    where: {
      code: { equals: normalizedCode, mode: 'insensitive' },
      ...(excludeEventId ? { id: { not: excludeEventId } } : {}),
    },
  });

  if (conflict) {
    throw new AppError('Event code already exists', 409);
  }

  return normalizedCode;
}

export async function createEvent(input: CreateEventInput) {
  const code = input.code !== undefined ? await ensureUniqueEventCode(input.code) : undefined;
  const totalSeats = input.totalSeats ?? 0;

  return prisma.event.create({
    data: {
      ...(code !== undefined ? { code } : {}),
      title: input.title,
      description: input.description ?? null,
      venue: input.venue,
      ...(input.category !== undefined ? { category: input.category } : {}),
      date: input.date,
      ...(input.price !== undefined ? { price: input.price } : {}),
      totalSeats,
      availableSeats: totalSeats,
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
    const priceFilter = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
    where.OR = [
      { seats: { some: { price: priceFilter } } },
      { AND: [{ seats: { none: {} } }, { price: priceFilter }] },
    ];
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

  const code =
    input.code !== undefined ? await ensureUniqueEventCode(input.code, id) : undefined;
  const seatUpdates =
    input.totalSeats !== undefined
      ? {
          totalSeats: input.totalSeats,
          availableSeats: Math.max(
            0,
            existing.availableSeats + (input.totalSeats - existing.totalSeats),
          ),
        }
      : {};

  return prisma.event.update({
    where: { id },
    data: {
      ...(code !== undefined ? { code } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.date !== undefined ? { date: input.date } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...seatUpdates,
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