import {
  createVenue,
  findVenueById,
  findVenues,
  updateVenue,
  type VenueInput,
  type VenueUpdate,
} from "./venues.repository.js";

export const venueService = {
  list: findVenues,
  get: findVenueById,
  create: (input: VenueInput) => createVenue(input),
  update: (id: string, input: VenueUpdate) => updateVenue(id, input),
};
