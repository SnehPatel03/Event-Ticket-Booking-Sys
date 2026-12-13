import {
  createEventSeatInventory,
  updateEventSeatPricing,
  type SectionPrice,
} from "./event-inventory.repository.js";

export const eventInventoryService = {
  create: createEventSeatInventory,
  price: (eventId: string, prices: SectionPrice[]) =>
    updateEventSeatPricing(eventId, prices),
};
