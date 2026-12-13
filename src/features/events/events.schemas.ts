import { z } from "zod";

const dateSchema = z.iso.datetime();

const baseEventFields = {
  eventCode: z.string().trim().min(1).max(32).optional(),
  name: z.string().trim().min(1).max(255).optional(),
  title: z.string().trim().min(1).max(255).optional(),
  description: z.string().trim().max(5000).optional(),
  venue: z.string().trim().min(1).max(255),
  category: z.string().trim().min(1).max(100),
  dateTime: dateSchema.optional(),
  startsAt: dateSchema.optional(),
  ticketPrice: z.number().nonnegative().optional(),
  price: z.number().nonnegative().optional(),
  seatsAvailable: z.number().int().positive().optional(),
  availableSeats: z.number().int().positive().optional(),
  venueId: z.uuid().optional(),
  layoutId: z.uuid().optional(),
  seatingMode: z.enum(["GENERAL_ADMISSION", "ASSIGNED"]).optional(),
};

export const createEventSchema = z
  .object({
    ...baseEventFields,
  })
  .superRefine((event, context) => {
    if (!event.name && !event.title) {
      context.addIssue({
        code: "custom",
        message: "name is required",
        path: ["name"],
      });
    }
    if (!event.dateTime && !event.startsAt) {
      context.addIssue({
        code: "custom",
        message: "dateTime is required",
        path: ["dateTime"],
      });
    }
    if (event.ticketPrice === undefined && event.price === undefined) {
      context.addIssue({
        code: "custom",
        message: "ticketPrice is required",
        path: ["ticketPrice"],
      });
    }
    if (
      event.seatsAvailable === undefined &&
      event.availableSeats === undefined
    ) {
      context.addIssue({
        code: "custom",
        message: "seatsAvailable is required",
        path: ["seatsAvailable"],
      });
    }
  })
  .transform((event) => ({
    eventCode: event.eventCode,
    name: event.name ?? event.title!,
    description: event.description,
    venue: event.venue,
    category: event.category,
    dateTime: new Date(event.dateTime ?? event.startsAt!),
    ticketPrice: event.ticketPrice ?? event.price!,
    seatsAvailable:
      event.seatsAvailable ?? event.availableSeats!,
    venueId: event.venueId,
    layoutId: event.layoutId,
    seatingMode: event.seatingMode ?? "GENERAL_ADMISSION",
  }));

export const updateEventSchema = z
  .object({
    eventCode: baseEventFields.eventCode,
    name: baseEventFields.name,
    title: baseEventFields.title,
    description: baseEventFields.description,
    venue: baseEventFields.venue.optional(),
    category: baseEventFields.category.optional(),
    dateTime: baseEventFields.dateTime,
    startsAt: baseEventFields.startsAt,
    ticketPrice: baseEventFields.ticketPrice,
    price: baseEventFields.price,
    seatsAvailable: z.number().int().nonnegative().optional(),
    availableSeats: z.number().int().nonnegative().optional(),
    venueId: baseEventFields.venueId,
    layoutId: baseEventFields.layoutId,
    seatingMode: baseEventFields.seatingMode,
    published: z.boolean().optional(),
  })
  .refine((event) => Object.keys(event).length > 0, {
    message: "At least one field is required",
  })
  .transform((event) => ({
    eventCode: event.eventCode,
    name: event.name ?? event.title,
    description: event.description,
    venue: event.venue,
    category: event.category,
    dateTime:
      event.dateTime || event.startsAt
        ? new Date(event.dateTime ?? event.startsAt!)
        : undefined,
    ticketPrice: event.ticketPrice ?? event.price,
    seatsAvailable:
      event.seatsAvailable ?? event.availableSeats,
    venueId: event.venueId,
    layoutId: event.layoutId,
    seatingMode: event.seatingMode,
    published: event.published,
  }));

export const searchEventsSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  dateFrom: dateSchema.optional(),
  dateTo: dateSchema.optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
}).transform((filters) => ({
  name: filters.name,
  venue: filters.venue,
  category: filters.category,
  dateFrom: filters.dateFrom ?? filters.from,
  dateTo: filters.dateTo ?? filters.to,
  minPrice: filters.minPrice,
  maxPrice: filters.maxPrice,
}));

export const bookTicketsSchema = z.object({
  tickets: z.number().int().positive(),
});

export const addSeatsSchema = z.object({
  seats: z.number().int().positive(),
});

export const eventIdParamSchema = z.object({
  id: z.uuid(),
});
