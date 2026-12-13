import { z } from "zod";

const venueFields = {
  name: z.string().trim().min(1).max(255),
  address: z.string().trim().min(1).max(255),
  city: z.string().trim().min(1).max(100),
  country: z.string().trim().min(1).max(100),
};

export const createVenueSchema = z.object(venueFields);

export const updateVenueSchema = z
  .object({
    name: venueFields.name.optional(),
    address: venueFields.address.optional(),
    city: venueFields.city.optional(),
    country: venueFields.country.optional(),
  })
  .refine((venue) => Object.keys(venue).length > 0, {
    message: "At least one field is required",
  });
