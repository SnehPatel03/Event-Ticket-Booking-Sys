import {
  createSeats,
  findSeats,
  type PhysicalSeatInput,
} from "./seats.repository.js";

export const seatService = {
  list: findSeats,
  create: (sectionId: string, seats: Omit<PhysicalSeatInput, "sectionId">[]) =>
    createSeats(
      seats.map((seat) => ({
        ...seat,
        sectionId,
      })),
    ),
};
