import { z } from "zod";

const dateSchema = z.iso.datetime();

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1).max(255),
    description: z.string().trim().max(5000).optional(),
    venue: z.string().trim().min(1).max(255),
    category: z.string().trim().min(1).max(100),
    dateTime: dateSchema,
    price: z.number().nonnegative(),
    seatsAvailable: z.number().int().positive(),
  })
  .superRefine((event, context) => {
    if (new Date(event.dateTime) <= new Date()) {
      context.addIssue({
        code: "custom",
        message: "dateTime must be in the future",
        path: ["dateTime"],
      });
    }
  })
  .transform((event) => ({
    ...event,
    dateTime: new Date(event.dateTime),
  }));

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().max(5000).optional(),
    venue: z.string().trim().min(1).max(255).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    dateTime: dateSchema.optional(),
    price: z.number().nonnegative().optional(),
    seatsAvailable: z.number().int().nonnegative().optional(),
  })
  .refine((event) => Object.keys(event).length > 0, {
    message: "At least one field is required",
  })
  .transform((event) => ({
    ...event,
    dateTime: event.dateTime ? new Date(event.dateTime) : undefined,
  }));

export const searchEventsSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
});

export const bookTicketsSchema = z.object({
  tickets: z.number().int().positive(),
});

export const addSeatsSchema = z.object({
  seats: z.number().int().positive(),
});
