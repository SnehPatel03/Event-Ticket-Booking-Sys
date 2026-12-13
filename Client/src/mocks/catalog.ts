import booking from "./booking.json";
import events from "./events.json";
import hold from "./hold.json";
import seatsBySection from "./seats-by-section.json";
import type { Booking, EventDetail, Hold, Seat } from "../lib/api-schemas";
import type { VenueType } from "../three/venueSceneRegistry";

const mockEvents = events as EventDetail[];
const mockSeatsBySection = seatsBySection as Record<string, Seat[]>;

export function listMockEvents(): EventDetail[] {
  return mockEvents;
}

export function getMockEvent(eventId: string): EventDetail | undefined {
  return mockEvents.find((event) => event.id === eventId) ?? mockEvents[0];
}

export function getMockEventByVenueType(venueType: VenueType): EventDetail {
  return (
    mockEvents.find((event) => event.venueDetails.venueType === venueType) ??
    mockEvents[0]
  );
}

export function getMockSeats(sectionId: string): Seat[] {
  return mockSeatsBySection[sectionId] ?? [];
}

export function getMockSeat(eventSeatId: string): Seat | undefined {
  return Object.values(mockSeatsBySection)
    .flat()
    .find((seat) => seat.eventSeatId === eventSeatId);
}

export function getMockHold(): Hold {
  return hold;
}

export function getMockBooking(bookingId?: string): Booking {
  return bookingId ? { ...booking, id: bookingId } : booking;
}
