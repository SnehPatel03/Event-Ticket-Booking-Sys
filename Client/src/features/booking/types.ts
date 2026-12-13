import type { Vec3 } from "../events/types";

export type SeatStatus = "AVAILABLE" | "HELD" | "SOLD";

export interface SeatViewMetadata {
  eyeHeight: number;
  lookAt: Vec3;
}

export interface Seat {
  eventSeatId: string;
  rowLabel: string;
  seatNumber: string;
  posX: number;
  posY: number;
  posZ: number;
  rotation: number;
  status: SeatStatus;
  price: number;
  heldByMe: boolean;
  viewMetadata: SeatViewMetadata;
}

export interface Hold {
  eventSeatIds: string[];
  expiresAt: string;
}

export interface BookingSeat {
  eventSeatId: string;
  section: string;
  rowLabel: string;
  seatNumber: string;
  price: number;
}

export interface Booking {
  id: string;
  reference: string;
  status: "CONFIRMED" | "CANCELLED";
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  canCancel: boolean;
  event: {
    id: string;
    name: string;
    eventCode: string;
    dateTime: string;
    category: string;
  };
  venue: {
    name: string;
    city: string;
    address: string;
  };
  seats: BookingSeat[];
}
