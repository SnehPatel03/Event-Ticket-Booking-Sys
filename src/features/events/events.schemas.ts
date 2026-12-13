import { z } from "zod";

const dateSchema = z.iso.datetime();

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1).max(255),
    description: z.string().trim().max(5000).optional(),
    venue: z.string().trim().min(1).max(255),
    category: z.string().trim().min(1).max(100),
    startsAt: dateSchema,
    endsAt: dateSchema,
    price: z.number().nonnegative(),
    availableSeats: z.number().int().positive(),
  })
  .superRefine((event, context) => {
    if (new Date(event.endsAt) <= new Date(event.startsAt)) {
      context.addIssue({
        code: "custom",
        message: "endsAt must be after startsAt",
        path: ["endsAt"],
      });
    }
  })
  .transform((event) => ({
    ...event,
    startsAt: new Date(event.startsAt),
    endsAt: new Date(event.endsAt),
  }));

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().max(5000).optional(),
    venue: z.string().trim().min(1).max(255).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    startsAt: dateSchema.optional(),
    endsAt: dateSchema.optional(),
    price: z.number().nonnegative().optional(),
    availableSeats: z.number().int().nonnegative().optional(),
  })
  .refine((event) => Object.keys(event).length > 0, {
    message: "At least one field is required",
  })
  .transform((event) => ({
    ...event,
    startsAt: event.startsAt ? new Date(event.startsAt) : undefined,
    endsAt: event.endsAt ? new Date(event.endsAt) : undefined,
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
