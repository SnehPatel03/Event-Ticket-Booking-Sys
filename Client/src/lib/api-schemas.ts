import { z } from "zod";

const vec3Schema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

export const venueTypeSchema = z.enum(["STADIUM", "AUDITORIUM", "THEATRE"]);
export const seatingModeSchema = z.enum(["GENERAL_ADMISSION", "ASSIGNED"]);
export const seatStatusSchema = z.enum(["AVAILABLE", "HELD", "SOLD"]);

export const sectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  order: z.number().int(),
  cameraPosition: vec3Schema,
  cameraTarget: vec3Schema,
  priceFrom: z.number(),
});

export const eventDetailSchema = z.object({
  id: z.string().min(1),
  eventCode: z.string().min(1),
  name: z.string().min(1),
  venue: z.string().min(1),
  category: z.string().min(1),
  dateTime: z.string().min(1),
  ticketPrice: z.number(),
  seatsAvailable: z.number().int(),
  seatingMode: seatingModeSchema,
  imageUrl: z.string().nullable().optional(),
  venueDetails: z.object({
    name: z.string().min(1),
    city: z.string().min(1),
    address: z.string().min(1),
    venueType: venueTypeSchema,
  }),
  layout: z.object({
    modelUrl: z.string(),
  }),
  sections: z.array(sectionSchema).min(1),
});

export const seatSchema = z.object({
  eventSeatId: z.string().min(1),
  rowLabel: z.string().min(1),
  seatNumber: z.string().min(1),
  posX: z.number(),
  posY: z.number(),
  posZ: z.number(),
  rotation: z.number(),
  status: seatStatusSchema,
  price: z.number(),
  heldByMe: z.boolean(),
  viewMetadata: z.object({
    eyeHeight: z.number(),
    lookAt: vec3Schema,
  }),
});

export const holdSchema = z.object({
  eventSeatIds: z.array(z.string().min(1)).min(1),
  expiresAt: z.string().min(1),
});

export const bookingSchema = z.object({
  id: z.string().min(1),
  reference: z.string().min(1),
  status: z.string().min(1),
  tickets: z.number().int(),
  totalPrice: z.number(),
  bookedAt: z.string().min(1),
  canCancel: z.boolean(),
  event: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    venue: z.string().min(1),
    dateTime: z.string().min(1),
  }),
  venue: z.object({
    name: z.string().min(1),
    city: z.string().optional(),
    address: z.string().optional(),
  }),
  seats: z.array(
    z.object({
      eventSeatId: z.string().min(1),
      sectionName: z.string().min(1),
      rowLabel: z.string().min(1),
      seatNumber: z.string().min(1),
      price: z.number(),
    }),
  ),
});

export type EventDetail = z.infer<typeof eventDetailSchema>;
export type Seat = z.infer<typeof seatSchema>;
export type Hold = z.infer<typeof holdSchema>;
export type Booking = z.infer<typeof bookingSchema>;
