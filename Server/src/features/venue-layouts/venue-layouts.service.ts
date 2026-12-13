import {
  createVenueLayout,
  findVenueLayout,
  findVenueLayouts,
  type VenueLayoutInput,
} from "./venue-layouts.repository.js";

export const venueLayoutService = {
  list: findVenueLayouts,
  get: findVenueLayout,
  create: (input: VenueLayoutInput) => createVenueLayout(input),
};
