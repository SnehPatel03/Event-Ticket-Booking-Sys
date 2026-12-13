import {
  createVenue,
  findVenueById,
  findVenues,
  updateVenue,
  type VenueInput,
  type VenueUpdate,
} from "./venues.repository.js";

export async function getVenues() {
  return findVenues();
}

export async function getVenue(id: string) {
  return findVenueById(id);
}

export async function createVenueService(input: VenueInput) {
  return createVenue(input);
}

export async function updateVenueService(
  id: string,
  input: VenueUpdate,
) {
  return updateVenue(id, input);
}
