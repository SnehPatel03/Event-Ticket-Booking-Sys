import { createApiError } from "../lib/apiError";
import { HOLD_MINUTES, MAX_TICKETS_PER_BOOKING } from "../lib/constants";
import type { EventSection, EventSummary, VenueType } from "../features/events/types";
import type { Booking, Hold, Seat } from "../features/booking/types";
import {
  buildSectionsFromDrafts,
  defaultSectionDrafts,
  deriveSeatingPlan,
  validateSectionDrafts,
  layoutSectionSeats,
  layoutVenue,
  sectionCameraPlacement,
  type SectionArcGeometry,
  type SectionDraft,
  type SeatingPlan,
} from "../lib/venueGeometry";

/**
 * In-memory mock backend. Shapes are identical to the real API (section 4 of
 * the spec) so `VITE_USE_MOCKS=true` and the real backend are interchangeable.
 * Everything is deterministic: seat positions, prices and pre-sold seats are
 * derived from stable hashes, never from randomness.
 */

type Listener = (event: string, payload: unknown) => void;

interface StoredSeat extends Seat {
  sectionId: string;
  sectionName: string;
}

interface StoredEvent {
  event: EventSummary;
  published: boolean;
  archived: boolean;
  sections: Array<{ section: EventSection; geometry: SectionArcGeometry }>;
  seats: Map<string, StoredSeat[]>; // sectionId -> seats
  seatsAvailableLive: number;
}

const LATENCY_MS = import.meta.env.MODE === "test" ? 0 : 140;

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), LATENCY_MS));
}

/** Stable hash → 0..m-1. Used for deterministic pre-sold seats. */
function hash(mod: number, ...parts: number[]): number {
  let h = 2166136261;
  parts.forEach((p) => {
    h ^= p + 0x9e3779b9;
    h = Math.imul(h, 16777619);
  });
  return Math.abs(h) % mod;
}

function buildSections(
  eventId: string,
  venueType: VenueType,
  names: string[],
  priceFor: (order: number, centerAngle: number) => number,
  plan?: SeatingPlan,
): Array<{ section: EventSection; geometry: SectionArcGeometry }> {
  const sections: EventSection[] = names.map((name, index) => ({
    id: `${eventId}-sec-${index + 1}`,
    name,
    order: index + 1,
    cameraPosition: { x: 0, y: 0, z: 0 },
    cameraTarget: { x: 0, y: 0, z: 0 },
    priceFrom: 0,
  }));
  const layout = layoutVenue(venueType, sections, plan);
  return sections.map((section) => {
    const geometry = layout.sections.get(section.id)!;
    const camera = sectionCameraPlacement(geometry, venueType);
    const priced: EventSection = {
      ...section,
      cameraPosition: camera.position,
      cameraTarget: camera.target,
      priceFrom: priceFor(section.order, geometry.centerAngle),
    };
    return { section: priced, geometry };
  });
}

function buildSeats(
  event: StoredEvent,
  entry: { section: EventSection; geometry: SectionArcGeometry },
): StoredSeat[] {
  const placements = layoutSectionSeats(entry.geometry);
  return placements.map((placement) => {
    const h = hash(29, entry.section.order, placement.index);
    const status = h === 0 ? "SOLD" : h === 6 ? "HELD" : "AVAILABLE";
    const rowPremium = Math.max(0, entry.geometry.rows - 1 - Math.floor(placement.index / entry.geometry.seatsPerRow)) * 60;
    const seat: StoredSeat = {
      eventSeatId: `${entry.section.id}-r${placement.index}`,
      sectionId: entry.section.id,
      sectionName: entry.section.name,
      rowLabel: placement.rowLabel,
      seatNumber: placement.seatNumber,
      posX: Number(placement.x.toFixed(3)),
      posY: Number(placement.y.toFixed(3)),
      posZ: Number(placement.z.toFixed(3)),
      rotation: Number(placement.rotation.toFixed(3)),
      status,
      price: entry.section.priceFrom + rowPremium,
      heldByMe: false,
      viewMetadata: {
        eyeHeight: 1.15,
        lookAt: entry.geometry.focusPoint,
      },
    };
    return seat;
  });
}

function stadiumPrice(order: number, centerAngle: number): number {
  const premium = Math.abs(Math.cos(centerAngle));
  return order <= 12 ? 2200 + Math.round(premium * 1800) : 1200 + Math.round(premium * 1100);
}

function makeEvent(seed: {
  id: string;
  eventCode: string;
  name: string;
  venue: { id: string; name: string; city: string; address: string; venueType: VenueType };
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatingMode: "GENERAL_ADMISSION" | "ASSIGNED";
  sectionNames?: string[];
  priceFor?: (order: number, centerAngle: number) => number;
  modelUrl?: string | null;
  plan?: SeatingPlan;
  prebuiltSections?: EventSection[];
}): StoredEvent {
  const sections = seed.prebuiltSections
    ? (() => {
        const layout = layoutVenue(seed.venue.venueType, seed.prebuiltSections);
        return seed.prebuiltSections.map((section) => ({
          section,
          geometry: layout.sections.get(section.id)!,
        }));
      })()
    : seed.sectionNames
      ? buildSections(seed.id, seed.venue.venueType, seed.sectionNames, seed.priceFor ?? (() => seed.ticketPrice), seed.plan)
      : [];
  const event: EventSummary = {
    id: seed.id,
    eventCode: seed.eventCode,
    name: seed.name,
    venue: seed.venue.name,
    category: seed.category,
    dateTime: seed.dateTime,
    ticketPrice: seed.ticketPrice,
    seatsAvailable: 0,
    seatingMode: seed.seatingMode,
    imageUrl: "",
    venueDetails: { id: seed.venue.id, name: seed.venue.name, city: seed.venue.city, address: seed.venue.address, venueType: seed.venue.venueType },
    layout: { modelUrl: seed.modelUrl ?? null },
    sections: sections.map((s) => s.section),
  };
  const stored: StoredEvent = {
    event,
    published: true,
    archived: false,
    sections,
    seats: new Map(),
    seatsAvailableLive: 0,
  };
  sections.forEach((entry) => {
    const seats = buildSeats(stored, entry);
    stored.seats.set(entry.section.id, seats);
  });
  stored.seatsAvailableLive = countAvailable(stored);
  event.seatsAvailable = stored.seatsAvailableLive;
  return stored;
}

function countAvailable(stored: StoredEvent): number {
  let count = 0;
  stored.seats.forEach((seats) => {
    seats.forEach((seat) => {
      if (seat.status === "AVAILABLE") count += 1;
    });
  });
  return count;
}

function gaSeatsAvailable(total: number, soldRatio: number): number {
  return Math.max(1, Math.round(total * (1 - soldRatio)));
}

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

const events = new Map<string, StoredEvent>();

const stadiumVenue = {
  id: "venue-1",
  name: "VenuX Arena",
  city: "Mumbai",
  address: "1 Future Avenue, Bandra Kurla Complex",
  venueType: "STADIUM" as const,
};
const auditoriumVenue = {
  id: "venue-2",
  name: "VenuX Forum",
  city: "Bengaluru",
  address: "18 Silicon Ring Road, Whitefield",
  venueType: "AUDITORIUM" as const,
};
const theatreVenue = {
  id: "venue-3",
  name: "Candlelight Playhouse",
  city: "Mumbai",
  address: "7 Lantern Lane, Kala Ghoda",
  venueType: "THEATRE" as const,
};

const stadiumSections = [
  "Section 101", "Section 102", "Section 103", "Section 104", "Section 105", "Section 106",
  "Section 107", "Section 108", "Section 109", "Section 110", "Section 111", "Section 112",
  "Section 201", "Section 202", "Section 203", "Section 204", "Section 205", "Section 206",
  "Section 207", "Section 208",
];
const auditoriumSections = ["Left Wing", "Centre", "Right Wing"];
const theatreSections = [
  "Stalls Left", "Stalls Centre", "Stalls Right", "Box Left", "Box Right",
  "Balcony Left", "Balcony Centre", "Balcony Right",
];

const seedEvents: StoredEvent[] = [
  makeEvent({
    id: "event-1",
    eventCode: "EVT-VENUX-001",
    name: "VenuX Arena Show",
    venue: stadiumVenue,
    category: "concert",
    dateTime: "2030-07-18T14:00:00Z",
    ticketPrice: 2200,
    seatingMode: "ASSIGNED",
    sectionNames: stadiumSections,
    priceFor: stadiumPrice,
    modelUrl: "/models/venux-arena.glb",
  }),
  makeEvent({
    id: "event-2",
    eventCode: "EVT-VENUX-002",
    name: "Frontier AI Summit 2030",
    venue: auditoriumVenue,
    category: "conference",
    dateTime: "2030-03-05T04:30:00Z",
    ticketPrice: 1500,
    seatingMode: "GENERAL_ADMISSION",
    sectionNames: auditoriumSections,
    priceFor: (order) => 1500 + (order === 2 ? 300 : order === 1 ? 150 : 0),
  }),
  makeEvent({
    id: "event-3",
    eventCode: "EVT-VENUX-003",
    name: "A Midsummer Night's Dream",
    venue: theatreVenue,
    category: "theatre",
    dateTime: "2030-04-12T13:30:00Z",
    ticketPrice: 1800,
    seatingMode: "ASSIGNED",
    sectionNames: theatreSections,
    priceFor: (order, centerAngle) =>
      order <= 3
        ? 1800 + Math.round(Math.abs(Math.cos(centerAngle)) * 700)
        : order <= 5
          ? 1400
          : 2400 + Math.round(Math.abs(Math.cos(centerAngle)) * 500),
  }),
  makeEvent({
    id: "event-4",
    eventCode: "EVT-VENUX-004",
    name: "Neon Pulse World Tour",
    venue: stadiumVenue,
    category: "concert",
    dateTime: "2030-09-21T15:30:00Z",
    ticketPrice: 1200,
    seatingMode: "GENERAL_ADMISSION",
    sectionNames: stadiumSections,
    priceFor: stadiumPrice,
  }),
  makeEvent({
    id: "event-5",
    eventCode: "EVT-VENUX-005",
    name: "Bits & Bytes Standup Night",
    venue: auditoriumVenue,
    category: "comedy",
    dateTime: "2030-02-14T16:00:00Z",
    ticketPrice: 900,
    seatingMode: "ASSIGNED",
    sectionNames: auditoriumSections,
    priceFor: (order) => 900 + (order === 2 ? 200 : 0),
  }),
];

seedEvents.forEach((stored) => events.set(stored.event.id, stored));

// General admission events keep a simple live counter instead of seat rows.
const gaCounters = new Map<string, number>([
  ["event-2", gaSeatsAvailable(640, 0.18)],
  ["event-4", gaSeatsAvailable(9600, 0.42)],
]);

const holds = new Map<string, { hold: Hold; eventSeatIds: string[] }>();
const bookings = new Map<string, Booking>();
let bookingCounter = 0;

const listeners = new Set<Listener>();

function emit(event: string, payload: unknown) {
  listeners.forEach((listener) => listener(event, payload));
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function requireEvent(eventId: string): StoredEvent {
  const stored = events.get(eventId);
  if (!stored) throw createApiError(404, "EVENT_NOT_FOUND", "Event not found.");
  return stored;
}

function findSeat(stored: StoredEvent, eventSeatId: string): StoredSeat | undefined {
  for (const seats of stored.seats.values()) {
    const seat = seats.find((s) => s.eventSeatId === eventSeatId);
    if (seat) return seat;
  }
  return undefined;
}

function myHold(eventId: string): { hold: Hold; eventSeatIds: string[] } | null {
  const entry = holds.get(eventId);
  if (!entry) return null;
  if (Date.parse(entry.hold.expiresAt) <= Date.now()) {
    releaseHold(eventId, entry);
    return null;
  }
  return entry;
}

function releaseHold(eventId: string, entry: { hold: Hold; eventSeatIds: string[] }) {
  const stored = events.get(eventId);
  if (stored) {
    entry.eventSeatIds.forEach((seatId) => {
      const seat = findSeat(stored, seatId);
      if (seat && seat.status === "HELD") {
        seat.status = "AVAILABLE";
        seat.heldByMe = false;
      }
    });
    stored.seatsAvailableLive = countAvailable(stored);
  }
  holds.delete(eventId);
}

function toPublicSeat(seat: StoredSeat, activeHold: Hold | null): Seat {
  const { sectionId: _sectionId, sectionName: _sectionName, ...rest } = seat;
  return {
    ...rest,
    heldByMe: seat.status === "HELD" && !!activeHold?.eventSeatIds.includes(seat.eventSeatId),
  };
}

function toPublicEvent(stored: StoredEvent): EventSummary {
  return {
    ...stored.event,
    published: stored.published,
    archived: stored.archived,
    seatsAvailable:
      stored.event.seatingMode === "GENERAL_ADMISSION"
        ? gaCounters.get(stored.event.id) ?? stored.seatsAvailableLive
        : stored.seatsAvailableLive,
  };
}

function buildBooking(
  stored: StoredEvent,
  seatIds: string[],
  tickets: number,
): Booking {
  bookingCounter += 1;
  const reference = `VX-${(1024 + bookingCounter * 491).toString(36).toUpperCase()}`;
  const seats = seatIds
    .map((seatId) => findSeat(stored, seatId))
    .filter((seat): seat is StoredSeat => !!seat)
    .map((seat) => ({
      eventSeatId: seat.eventSeatId,
      section: seat.sectionName,
      rowLabel: seat.rowLabel,
      seatNumber: seat.seatNumber,
      price: seat.price,
    }));
  const totalPrice =
    seats.reduce((sum, seat) => sum + seat.price, 0) ||
    tickets * stored.event.ticketPrice;
  const booking: Booking = {
    id: `booking-${bookingCounter}`,
    reference,
    status: "CONFIRMED",
    tickets,
    totalPrice,
    bookedAt: new Date().toISOString(),
    canCancel: true,
    event: {
      id: stored.event.id,
      name: stored.event.name,
      eventCode: stored.event.eventCode,
      dateTime: stored.event.dateTime,
      category: stored.event.category,
    },
    venue: {
      name: stored.event.venueDetails.name,
      city: stored.event.venueDetails.city,
      address: stored.event.venueDetails.address,
    },
    seats,
  };
  bookings.set(booking.id, booking);
  return booking;
}

// ---------------------------------------------------------------------------
// Public mock API
// ---------------------------------------------------------------------------

export const mockDb = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  listEvents: async (): Promise<EventSummary[]> =>
    delay([...events.values()].filter((stored) => stored.published && !stored.archived).map(toPublicEvent).sort((a, b) => a.dateTime.localeCompare(b.dateTime))),

  listAdminEvents: async (): Promise<EventSummary[]> =>
    delay([...events.values()].map(toPublicEvent).sort((a, b) => a.dateTime.localeCompare(b.dateTime))),

  searchEvents: async (filters: {
    name?: string;
    category?: string;
    venue?: string;
    page?: number;
  }): Promise<{ events: EventSummary[]; pagination: { page: number; totalPages: number } }> => {
    const all = [...events.values()].map(toPublicEvent);
    const filtered = all.filter((event) => {
      if (filters.name && !event.name.toLowerCase().includes(filters.name.toLowerCase())) return false;
      if (filters.category && event.category !== filters.category) return false;
      if (filters.venue && !event.venue.toLowerCase().includes(filters.venue.toLowerCase())) return false;
      return true;
    });
    const page = filters.page ?? 1;
    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    return delay({
      events: filtered.slice((page - 1) * perPage, page * perPage),
      pagination: { page, totalPages },
    });
  },

  getEvent: async (eventId: string): Promise<EventSummary> =>
    delay(toPublicEvent(requireEvent(eventId))),

  getSectionSeats: async (eventId: string, sectionId: string): Promise<Seat[]> => {
    const stored = requireEvent(eventId);
    const seats = stored.seats.get(sectionId);
    if (!seats) throw createApiError(404, "SECTION_NOT_FOUND", "Section not found for this event.");
    const activeHold = myHold(eventId)?.hold ?? null;
    return delay(seats.map((seat) => toPublicSeat(seat, activeHold)));
  },

  getSeat: async (eventId: string, eventSeatId: string): Promise<Seat> => {
    const stored = requireEvent(eventId);
    const seat = findSeat(stored, eventSeatId);
    if (!seat) throw createApiError(404, "EVENT_SEAT_NOT_FOUND", "Seat not found.");
    const activeHold = myHold(eventId)?.hold ?? null;
    return delay(toPublicSeat(seat, activeHold));
  },

  createHold: async (eventId: string, eventSeatIds: string[]): Promise<Hold> => {
    const stored = requireEvent(eventId);
    if (stored.event.seatingMode !== "ASSIGNED") {
      throw createApiError(422, "NOT_ASSIGNED_SEATING", "This event uses general admission.");
    }
    if (eventSeatIds.length === 0) {
      throw createApiError(400, "VALIDATION_ERROR", "Select at least one seat.");
    }
    if (eventSeatIds.length > MAX_TICKETS_PER_BOOKING) {
      throw createApiError(422, "MAX_TICKETS_PER_BOOKING", `You can hold up to ${MAX_TICKETS_PER_BOOKING} seats per booking.`, {
        limit: MAX_TICKETS_PER_BOOKING,
      });
    }
    const activeHold = myHold(eventId);
    const taken: string[] = [];
    const missing: string[] = [];
    eventSeatIds.forEach((seatId) => {
      const seat = findSeat(stored, seatId);
      if (!seat) missing.push(seatId);
      else if (seat.status === "SOLD" || (seat.status === "HELD" && !activeHold?.eventSeatIds.includes(seatId))) {
        taken.push(seat.eventSeatId);
      }
    });
    if (missing.length > 0) {
      throw createApiError(400, "VALIDATION_ERROR", "Some seats no longer exist.", { eventSeatIds: missing });
    }
    if (taken.length > 0) {
      throw createApiError(409, "SEAT_TAKEN", "Some of the selected seats were just taken by another fan.", {
        eventSeatIds: taken,
      });
    }
    if (activeHold) releaseHold(eventId, holds.get(eventId)!);
    const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();
    const entry = { hold: { eventSeatIds, expiresAt }, eventSeatIds };
    holds.set(eventId, entry);
    eventSeatIds.forEach((seatId) => {
      const seat = findSeat(stored, seatId)!;
      seat.status = "HELD";
      seat.heldByMe = true;
      emit("seat:held", { eventId, eventSeatId: seatId, sectionId: seat.sectionId, mine: true });
    });
    stored.seatsAvailableLive = countAvailable(stored);
    return delay(entry.hold);
  },

  getMyHold: async (eventId: string): Promise<Hold | null> => {
    requireEvent(eventId);
    return delay(myHold(eventId)?.hold ?? null);
  },

  cancelHold: async (eventId: string): Promise<{ released: true }> => {
    requireEvent(eventId);
    const entry = holds.get(eventId);
    if (entry) releaseHold(eventId, entry);
    return delay({ released: true });
  },

  book: async (
    eventId: string,
    payload: { eventSeatIds?: string[]; tickets?: number },
  ): Promise<Booking> => {
    const stored = requireEvent(eventId);
    if (stored.event.seatingMode === "ASSIGNED") {
      const seatIds = payload.eventSeatIds ?? [];
      const activeHold = myHold(eventId);
      if (!activeHold) {
        throw createApiError(422, "HOLD_EXPIRED", "Your hold expired. Please pick your seats again.");
      }
      const holdSet = new Set(activeHold.eventSeatIds);
      const mismatched = seatIds.filter((id) => !holdSet.has(id));
      if (seatIds.length === 0 || mismatched.length > 0 || seatIds.length !== activeHold.eventSeatIds.length) {
        throw createApiError(400, "VALIDATION_ERROR", "Booking seats must match your held seats.", {
          expected: activeHold.eventSeatIds,
        });
      }
      const booking = buildBooking(stored, seatIds, seatIds.length);
      seatIds.forEach((seatId) => {
        const seat = findSeat(stored, seatId)!;
        seat.status = "SOLD";
        seat.heldByMe = false;
        emit("seat:sold", { eventId, eventSeatId: seatId, sectionId: seat.sectionId });
      });
      holds.delete(eventId);
      stored.seatsAvailableLive = countAvailable(stored);
      emit("event:availability-updated", { eventId, seatsAvailable: stored.seatsAvailableLive });
      return delay(booking);
    }
    const tickets = payload.tickets ?? 0;
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw createApiError(400, "VALIDATION_ERROR", "Ticket count must be at least 1.");
    }
    if (tickets > MAX_TICKETS_PER_BOOKING) {
      throw createApiError(422, "MAX_TICKETS_PER_BOOKING", `You can book up to ${MAX_TICKETS_PER_BOOKING} tickets per booking.`, {
        limit: MAX_TICKETS_PER_BOOKING,
      });
    }
    const remaining = gaCounters.get(eventId) ?? 0;
    if (remaining < tickets) {
      throw createApiError(422, "SOLD_OUT", "Not enough tickets left for this quantity.");
    }
    gaCounters.set(eventId, remaining - tickets);
    const booking = buildBooking(stored, [], tickets);
    emit("event:availability-updated", { eventId, seatsAvailable: remaining - tickets });
    return delay(booking);
  },

  listBookings: async (): Promise<Booking[]> =>
    delay([...bookings.values()].sort((a, b) => b.bookedAt.localeCompare(a.bookedAt))),

  updateEvent: async (eventId: string, input: Record<string, unknown>): Promise<EventSummary> => {
    const stored = events.get(eventId);
    if (!stored) throw createApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    const { published, ...eventFields } = input;
    if (typeof published === "boolean") stored.published = published;
    stored.event = { ...stored.event, ...eventFields } as EventSummary;
    return delay(toPublicEvent(stored));
  },

  deleteEvent: async (eventId: string): Promise<{ archived: boolean }> => {
    const stored = events.get(eventId);
    if (!stored) throw createApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    const hasBookings = [...bookings.values()].some((booking) => booking.event.id === eventId);
    if (hasBookings) {
      stored.archived = true;
      stored.published = false;
      return { archived: true };
    }
    events.delete(eventId);
    gaCounters.delete(eventId);
    return { archived: false };
  },

  addSeats: async (eventId: string, count: number): Promise<EventSummary> => {
    const stored = events.get(eventId);
    if (!stored) throw createApiError(404, "EVENT_NOT_FOUND", "Event not found.");
    if (stored.event.seatingMode === "ASSIGNED") {
      throw createApiError(422, "ASSIGNED_EVENT", "Seats can only be added to general admission events.");
    }
    const remaining = (gaCounters.get(eventId) ?? stored.event.seatsAvailable) + count;
    gaCounters.set(eventId, remaining);
    stored.event.seatsAvailable = remaining;
    stored.seatsAvailableLive = remaining;
    return delay(toPublicEvent(stored));
  },

  getBooking: async (bookingId: string): Promise<Booking> => {
    const booking = bookings.get(bookingId);
    if (!booking) throw createApiError(404, "BOOKING_NOT_FOUND", "Booking not found.");
    return delay(booking);
  },

  cancelBooking: async (bookingId: string): Promise<Booking> => {
    const booking = bookings.get(bookingId);
    if (!booking) throw createApiError(404, "BOOKING_NOT_FOUND", "Booking not found.");
    if (!booking.canCancel) {
      throw createApiError(422, "CANCEL_NOT_ALLOWED", "This booking can no longer be cancelled.");
    }
    booking.status = "CANCELLED";
    booking.canCancel = false;
    const stored = events.get(booking.event.id);
    if (stored) {
      booking.seats.forEach((bookingSeat) => {
        const seat = findSeat(stored, bookingSeat.eventSeatId);
        if (seat && seat.status === "SOLD") {
          seat.status = "AVAILABLE";
          seat.heldByMe = false;
          emit("seat:released", { eventId: booking.event.id, eventSeatId: seat.eventSeatId, sectionId: seat.sectionId });
        }
      });
      if (stored.event.seatingMode === "GENERAL_ADMISSION") {
        gaCounters.set(booking.event.id, (gaCounters.get(booking.event.id) ?? 0) + booking.tickets);
      } else {
        stored.seatsAvailableLive = countAvailable(stored);
      }
      emit("event:availability-updated", {
        eventId: booking.event.id,
        seatsAvailable:
          stored.event.seatingMode === "GENERAL_ADMISSION"
            ? gaCounters.get(booking.event.id) ?? stored.seatsAvailableLive
            : stored.seatsAvailableLive,
      });
    }
    return delay(booking);
  },

  /**
   * Admin event creation: the venue type, section count and total seats drive
   * the procedural 3D model and every physical seat label (section, row, seat).
   */
  adminCreateEvent: async (input: {
    name: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatingMode: "GENERAL_ADMISSION" | "ASSIGNED";
    venue: { name: string; city: string; address: string; venueType: VenueType };
    sectionCount: number;
    totalSeats: number;
    sections?: SectionDraft[];
  }): Promise<EventSummary> => {
    if (!input.name.trim()) {
      throw createApiError(400, "VALIDATION_ERROR", "Event name is required.");
    }
    if (!(input.ticketPrice > 0)) {
      throw createApiError(400, "VALIDATION_ERROR", "Ticket price must be positive.");
    }
    if (!Number.isFinite(Date.parse(input.dateTime))) {
      throw createApiError(400, "VALIDATION_ERROR", "A valid date and time is required.");
    }
    const drafts = input.sections?.length
      ? input.sections
      : (() => {
          if (input.sectionCount < 1 || input.sectionCount > 40) {
            throw createApiError(400, "VALIDATION_ERROR", "Sections must be between 1 and 40.");
          }
          if (input.totalSeats < input.sectionCount) {
            throw createApiError(400, "VALIDATION_ERROR", "Total seats is too small for this many sections.");
          }
          return defaultSectionDrafts(input.venue.venueType, input.sectionCount, input.totalSeats, input.ticketPrice);
        })();
    if (drafts.length < 1 || drafts.length > 40) {
      throw createApiError(400, "VALIDATION_ERROR", "Sections must be between 1 and 40.");
    }
    if (drafts.length !== input.sectionCount) {
      throw createApiError(400, "VALIDATION_ERROR", "Section setup count must match the number of sections.");
    }
    const issues = validateSectionDrafts(drafts);
    if (issues.length > 0) {
      const first = issues[0];
      throw createApiError(400, "VALIDATION_ERROR", `Section ${first.index + 1} (${drafts[first.index].name || "unnamed"}): ${first.message}`);
    }

    const existingIds = [...events.keys()]
      .map((id) => Number(id.replace("event-", "")))
      .filter((n) => Number.isFinite(n));
    const nextId = (existingIds.length > 0 ? Math.max(...existingIds) : 0) + 1;
    const eventId = `event-${nextId}`;

    const prebuiltSections = buildSectionsFromDrafts(
      input.venue.venueType,
      drafts,
      (index) => `${eventId}-sec-${index + 1}`,
    );
    const totalSeats = drafts.reduce((sum, draft) => sum + draft.seats, 0);

    const stored = makeEvent({
      id: eventId,
      eventCode: `EVT-VENUX-${String(nextId).padStart(3, "0")}`,
      name: input.name.trim(),
      venue: {
        id: `venue-${Date.now()}`,
        name: input.venue.name.trim() || `${input.venue.venueType[0]}${input.venue.name.length} Arena`,
        city: input.venue.city.trim() || "Mumbai",
        address: input.venue.address.trim() || "1 Future Avenue",
        venueType: input.venue.venueType,
      },
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: input.ticketPrice,
      seatingMode: input.seatingMode,
      modelUrl: null,
      prebuiltSections,
    });

    events.set(eventId, stored);
    if (input.seatingMode === "GENERAL_ADMISSION") {
      gaCounters.set(eventId, totalSeats);
    }
    return delay(toPublicEvent(stored));
  },

  /** Live preview of the layout the admin's numbers will produce. */
  previewSeatingPlan: (venueType: VenueType, sectionCount: number, totalSeats: number): SeatingPlan =>
    deriveSeatingPlan(venueType, sectionCount, totalSeats),

  /** Simulated other users — used by the mock socket to create realistic 409s. */
  holdSeatAsOtherUser(eventId: string, eventSeatId: string): boolean {
    const stored = events.get(eventId);
    if (!stored) return false;
    const seat = findSeat(stored, eventSeatId);
    if (!seat || seat.status !== "AVAILABLE") return false;
    seat.status = "HELD";
    emit("seat:held", { eventId, eventSeatId: seat.eventSeatId, sectionId: seat.sectionId, mine: false });
    return true;
  },

  releaseSeatFromOtherUser(eventId: string, eventSeatId: string): boolean {
    const stored = events.get(eventId);
    if (!stored) return false;
    const seat = findSeat(stored, eventSeatId);
    if (!seat || seat.status !== "HELD" || seat.heldByMe) return false;
    seat.status = "AVAILABLE";
    emit("seat:released", { eventId, eventSeatId: seat.eventSeatId, sectionId: seat.sectionId });
    return true;
  },

  listSeatIds(eventId: string): string[] {
    const stored = events.get(eventId);
    if (!stored) return [];
    const ids: string[] = [];
    stored.seats.forEach((seats) => seats.forEach((seat) => ids.push(seat.eventSeatId)));
    return ids;
  },
};

export type MockDb = typeof mockDb;
