import {
  findEventSeat,
  findEventSeats,
} from "./event-seats.repository.js";

export const eventSeatService = {
  list: findEventSeats,
  get: findEventSeat,
};
