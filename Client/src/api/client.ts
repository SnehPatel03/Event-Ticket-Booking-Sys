import { mockDb } from "../mocks/mockDb";
import type { AuthUser } from "../store/auth";
import { useAuthStore } from "../store/auth";

import type { EventSummary, SectionLayoutSpec } from "../features/events/types";
import type { Booking, Hold, Seat } from "../features/booking/types";
import { ApiError, type ApiErrorBody } from "../lib/apiError";
import {
  buildSectionsFromDrafts,
  defaultSectionDrafts,
  deriveSeatingPlan,
  layoutSectionSeats,
  layoutVenue,
  validateSectionDrafts,
  type SectionDraft,
  type SeatingPlan,
} from "../lib/venueGeometry";
import type { VenueType } from "../features/events/types";

export { ApiError };
export type { ApiErrorBody };

export interface ApiClientOptions {
  useMocks: boolean;
  apiBaseUrl: string;
  getToken(): string | null;
}

export interface EventSearchResult {
  events: EventSummary[];
  pagination: {
    page: number;
    totalPages: number;
  };
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

function normalizeAuthResult(result: AuthResult): AuthResult {
  return {
    ...result,
    user: {
      ...result.user,
      role: result.user.role.toUpperCase() as AuthUser["role"],
    },
  };
}

function apiDateBound(value: string, endOfDay: boolean) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return `${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`;
}

const serverClock = {
  /** serverNow - clientNow, in ms. Updated from API responses. */
  offsetMs: 0,
};

function recordServerTime(response: Response) {
  const header =
    response.headers.get("x-server-time") ?? response.headers.get("date");
  if (!header) return;
  const serverTime = Date.parse(header);
  if (!Number.isNaN(serverTime)) {
    serverClock.offsetMs = serverTime - Date.now();
  }
}

type BackendEvent = Record<string, any>;
type BackendSeat = Record<string, any>;
type BackendBooking = Record<string, any>;

function asVec3(value: unknown, fallback = { x: 0, y: 0, z: 0 }) {
  if (!value || typeof value !== "object") return fallback;
  const point = value as Record<string, unknown>;
  return {
    x: Number(point.x) || 0,
    y: Number(point.y) || 0,
    z: Number(point.z) || 0,
  };
}

function getVenueType(raw: BackendEvent): VenueType {
  const savedType = raw.venueDetails?.venueType;
  const descriptor = `${savedType ?? ""} ${raw.layout?.name ?? ""} ${raw.category ?? ""} ${raw.venue ?? ""}`.toUpperCase();
  if (descriptor.includes("THEATRE") || descriptor.includes("THEATER")) return "THEATRE";
  if (descriptor.includes("AUDITORIUM") || descriptor.includes("CONFERENCE")) return "AUDITORIUM";
  return "STADIUM";
}

function asLayoutSpec(value: unknown): SectionLayoutSpec | null {
  if (!value || typeof value !== "object") return null;
  const spec = value as Record<string, unknown>;
  const rows = Number(spec.rows);
  const seatsPerRow = Number(spec.seatsPerRow);
  const seatCount = Number(spec.seatCount);
  if (!(rows > 0 && seatsPerRow > 0 && seatCount > 0)) return null;
  return {
    tier: Number(spec.tier) || 0,
    rows,
    seatsPerRow,
    seatCount,
    radiusScale: Number(spec.radiusScale) || 1,
  };
}

function normalizeEvent(raw: BackendEvent): EventSummary {
  const venueType = getVenueType(raw);
  const venueDetails = raw.venueDetails ?? {};
  const ticketPrice = Number(raw.ticketPrice ?? raw.price ?? 0);
  const sections = raw.sections ?? raw.layout?.sections ?? [];
  const minPrice = Number(raw.priceRange?.min ?? ticketPrice);
  return {
    id: String(raw.id),
    eventCode: String(raw.eventCode ?? raw.code ?? ""),
    name: String(raw.name ?? raw.title ?? "Untitled event"),
    venue: String(raw.venue ?? venueDetails.name ?? "Venue"),
    category: String(raw.category ?? "event"),
    dateTime: new Date(raw.dateTime ?? raw.startsAt ?? Date.now()).toISOString(),
    ticketPrice,
    seatsAvailable: Number(raw.seatsAvailable ?? raw.availableSeats ?? 0),
    seatingMode: raw.seatingMode === "ASSIGNED" ? "ASSIGNED" : "GENERAL_ADMISSION",
    imageUrl: raw.imageUrl ?? "",
    venueDetails: {
      id: String(venueDetails.id ?? ""),
      name: String(venueDetails.name ?? raw.venue ?? "Venue"),
      city: String(venueDetails.city ?? ""),
      address: String(venueDetails.address ?? ""),
      venueType,
    },
    layout: {
      modelUrl: String(raw.layout?.name ?? "").startsWith("VenuX Procedural")
        ? null
        : raw.layout?.modelUrl ?? null,
    },
    sections: sections.map((section: BackendEvent, index: number) => ({
      id: String(section.id),
      name: String(section.name ?? `Section ${index + 1}`),
      order: Number(section.order ?? index + 1),
      cameraPosition: asVec3(section.cameraPosition, { x: 0, y: 15, z: 25 }),
      cameraTarget: asVec3(section.cameraTarget),
      priceFrom: Number(section.priceFrom ?? minPrice),
      layoutSpec: asLayoutSpec(section.layoutSpec),
    })),
    published: raw.published ?? true,
    archived: raw.archived ?? false,
  };
}

function normalizeSeat(raw: BackendSeat): Seat {
  const seat = raw.seat ?? raw;
  const metadata = seat.viewMetadata;
  return {
    eventSeatId: String(raw.eventSeatId ?? raw.id),
    rowLabel: String(seat.row ?? seat.rowLabel ?? "A"),
    seatNumber: String(seat.number ?? seat.seatNumber ?? "1"),
    posX: Number(seat.posX ?? 0),
    posY: Number(seat.posY ?? 0),
    posZ: Number(seat.posZ ?? 0),
    rotation: Number(seat.rotation ?? 0),
    status: raw.status ?? "AVAILABLE",
    price: Number(raw.price ?? 0),
    heldByMe: Boolean(raw.heldByMe) || Boolean(raw.holdUserId && raw.holdUserId === useAuthStore.getState().user?.id),
    viewMetadata: metadata && typeof metadata === "object"
      ? { eyeHeight: Number(metadata.eyeHeight ?? 1.6), lookAt: asVec3(metadata.lookAt, { x: 0, y: 1.5, z: 0 }) }
      : { eyeHeight: 1.6, lookAt: { x: 0, y: 1.5, z: 0 } },
  };
}

function normalizeHold(raw: BackendSeat[] | BackendSeat | null): Hold | null {
  if (!raw) return null;
  if (!Array.isArray(raw) && "eventSeatIds" in raw) return raw as Hold;
  const holds = Array.isArray(raw) ? raw : [raw];
  if (holds.length === 0) return null;
  return {
    eventSeatIds: holds.map((seat) => String(seat.eventSeatId ?? seat.id)),
    expiresAt: String(holds.map((seat) => seat.holdExpiresAt).filter(Boolean).sort()[0] ?? ""),
  };
}

function normalizeBooking(raw: BackendBooking): Booking {
  const event = raw.event ?? {};
  const venue = event.venueDetails ?? raw.venue ?? {};
  const seats = (raw.bookingSeats ?? raw.seats ?? []).map((item: BackendEvent) => {
    const eventSeat = item.eventSeat ?? item;
    const physicalSeat = eventSeat.seat ?? {};
    return {
      eventSeatId: String(item.eventSeatId ?? eventSeat.id ?? ""),
      section: String(physicalSeat.section?.name ?? item.section ?? ""),
      rowLabel: String(physicalSeat.row ?? item.rowLabel ?? ""),
      seatNumber: String(physicalSeat.number ?? item.seatNumber ?? ""),
      price: Number(item.priceSnapshot ?? eventSeat.price ?? item.price ?? 0),
    };
  });
  const status = String(raw.status ?? "confirmed").toUpperCase() as Booking["status"];
  const dateTime = event.dateTime ? new Date(event.dateTime).toISOString() : new Date(0).toISOString();
  return {
    id: String(raw.id),
    reference: String(raw.reference ?? `VX-${String(raw.id).slice(0, 8).toUpperCase()}`),
    status,
    tickets: Number(raw.tickets ?? seats.length),
    totalPrice: Number(raw.totalPrice ?? 0),
    bookedAt: raw.bookedAt ? new Date(raw.bookedAt).toISOString() : new Date().toISOString(),
    canCancel: raw.canCancel ?? (status === "CONFIRMED" && Date.parse(dateTime) > Date.now()),
    event: {
      id: String(event.id ?? ""),
      name: String(event.name ?? event.title ?? "Event"),
      eventCode: String(event.eventCode ?? event.code ?? ""),
      dateTime,
      category: String(event.category ?? ""),
    },
    venue: {
      name: String(venue.name ?? event.venue ?? "Venue"),
      city: String(venue.city ?? ""),
      address: String(venue.address ?? ""),
    },
    seats,
  };
}

export function createApiClient(options: ApiClientOptions) {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = options.getToken();
    const response = await fetch(`${options.apiBaseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
    recordServerTime(response);
    if (response.status === 401) {
      useAuthStore.getState().clearSession();
      if (
        window.location.pathname !== "/login" &&
        window.location.pathname !== "/register"
      ) {
        window.location.assign("/login");
      }
    }
    if (!response.ok) {
      const body = (await response.json()) as ApiErrorBody;
      throw new ApiError(response.status, body);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  return {
    /** Server clock helpers: countdowns use expiresAt + this offset. */
    clock: {
      getOffsetMs: () => serverClock.offsetMs,
      getServerNow: () => new Date(Date.now() + serverClock.offsetMs),
    },
    auth: {
      async login(input: { email: string; password: string }): Promise<AuthResult> {
        if (options.useMocks) {
          const normalizedEmail = input.email.trim().toLowerCase();
          const isAdmin = normalizedEmail.startsWith("admin");
          return {
            token: "mock-jwt",
            user: {
              id: "user-1",
              email: input.email,
              role: isAdmin ? "ADMIN" : "USER",
            },
          };
        }
        const result = await request<AuthResult>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(input),
        });
        return normalizeAuthResult(result);
      },
      async register(input: { email: string; password: string }): Promise<AuthResult> {
        if (options.useMocks) {
          return {
            token: "mock-jwt",
            user: { id: "user-1", email: input.email, role: "USER" },
          };
        }
        const result = await request<AuthResult>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(input),
        });
        return normalizeAuthResult(result);
      },
    },
    admin: {
      async createEvent(input: {
        name: string;
        category: string;
        dateTime: string;
        ticketPrice: number;
        seatingMode: "GENERAL_ADMISSION" | "ASSIGNED";
        venue: { name: string; city: string; address: string; venueType: VenueType };
        sectionCount: number;
        totalSeats: number;
        sections?: SectionDraft[];
      }): Promise<EventSummary> {
        const session = useAuthStore.getState();
        if (!session.token || !session.user) {
          throw new ApiError(401, {
            error: { code: "UNAUTHENTICATED", message: "Sign in with an admin account to create events." },
          });
        }
        if (session.user.role !== "ADMIN") {
          throw new ApiError(403, {
            error: { code: "FORBIDDEN", message: "Only admins can create events." },
          });
        }
        if (options.useMocks) return mockDb.adminCreateEvent(input);
        const drafts = input.sections?.length
          ? input.sections
          : defaultSectionDrafts(input.venue.venueType, input.sectionCount, input.totalSeats, input.ticketPrice);
        if (drafts.length < 1 || drafts.length > 40 || drafts.length !== input.sectionCount) {
          throw new ApiError(400, {
            error: { code: "VALIDATION_ERROR", message: "Section setup count must match the number of sections." },
          });
        }
        const issues = validateSectionDrafts(drafts);
        if (issues.length > 0) {
          const first = issues[0];
          throw new ApiError(400, {
            error: { code: "VALIDATION_ERROR", message: `Section ${first.index + 1}: ${first.message}` },
          });
        }
        const totalSeats = drafts.reduce((sum, draft) => sum + draft.seats, 0);
        const venueResponse = await request<{ venue: { id: string } }>("/api/venues", {
          method: "POST",
          body: JSON.stringify({
            name: input.venue.name,
            city: input.venue.city,
            address: input.venue.address,
            country: "India",
          }),
        });
        const layoutName = `VenuX Procedural ${input.venue.venueType}`;
        const layoutResponse = await request<{ layout: { id: string } }>(`/api/venues/${venueResponse.venue.id}/layouts`, {
          method: "POST",
          body: JSON.stringify({
            name: layoutName,
            modelUrl: `https://procedural.venux.invalid/${input.venue.venueType.toLowerCase()}.glb`,
          }),
        });
        const sections = buildSectionsFromDrafts(
          input.venue.venueType,
          drafts,
          (index) => `draft-section-${index + 1}`,
        );
        const layout = layoutVenue(input.venue.venueType, sections);
        const createdSections: Array<{ id: string; price: number }> = [];
        for (let index = 0; index < sections.length; index += 1) {
          const draft = sections[index];
          const geometry = layout.sections.get(draft.id)!;
          const sectionResponse = await request<{ section: { id: string } }>(`/api/layouts/${layoutResponse.layout.id}/sections`, {
            method: "POST",
            body: JSON.stringify({
              name: draft.name,
              order: draft.order,
              priceFrom: draft.priceFrom,
              cameraPosition: draft.cameraPosition,
              cameraTarget: draft.cameraTarget,
              layoutSpec: draft.layoutSpec,
            }),
          });
          createdSections.push({ id: sectionResponse.section.id, price: draft.priceFrom });
          if (input.seatingMode === "ASSIGNED") {
            const placements = layoutSectionSeats(geometry);
            for (let start = 0; start < placements.length; start += 500) {
              const seats = placements.slice(start, start + 500).map((seat) => ({
                row: seat.rowLabel,
                number: seat.seatNumber,
                posX: seat.x,
                posY: seat.y,
                posZ: seat.z,
                rotation: seat.rotation,
                viewMetadata: { eyeHeight: 1.6, lookAt: geometry.focusPoint },
              }));
              await request(`/api/sections/${sectionResponse.section.id}/seats`, {
                method: "POST",
                body: JSON.stringify({ seats }),
              });
            }
          }
        }
        const eventResponse = await request<{ event: BackendEvent }>("/api/events", {
          method: "POST",
          body: JSON.stringify({
            name: input.name,
            category: input.category,
            dateTime: input.dateTime,
            ticketPrice: input.ticketPrice,
            seatingMode: input.seatingMode,
            venue: input.venue.name,
            venueId: venueResponse.venue.id,
            layoutId: layoutResponse.layout.id,
            seatsAvailable: totalSeats,
          }),
        });
        if (input.seatingMode === "ASSIGNED") {
          await request(`/api/events/${eventResponse.event.id}/seat-inventory`, {
            method: "POST",
            body: JSON.stringify({ prices: createdSections }),
          });
        }
        const detail = await request<{ event: BackendEvent }>(`/api/events/${eventResponse.event.id}`);
        return normalizeEvent(detail.event);
      },
      async previewSeatingPlan(
        venueType: VenueType,
        sectionCount: number,
        totalSeats: number,
      ): Promise<SeatingPlan> {
        if (options.useMocks) return mockDb.previewSeatingPlan(venueType, sectionCount, totalSeats);
        // The real backend exposes the same plan via the event detail layout;
        // the preview falls back to the local deterministic engine.
        return deriveSeatingPlan(venueType, sectionCount, totalSeats);
      },
      async updateEvent(id: string, input: Record<string, unknown>): Promise<EventSummary> {
        if (options.useMocks) return mockDb.updateEvent(id, input);
        const result = await request<{ event: BackendEvent }>(`/api/events/${id}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
        return normalizeEvent(result.event);
      },
      async listEvents(): Promise<EventSummary[]> {
        if (options.useMocks) return mockDb.listAdminEvents();
        const result = await request<{ events: BackendEvent[] }>("/api/admin/events");
        return result.events.map(normalizeEvent);
      },
      async deleteEvent(id: string): Promise<{ archived: boolean }> {
        if (options.useMocks) return mockDb.deleteEvent(id);
        return request<{ archived: boolean }>(`/api/events/${id}`, { method: "DELETE" });
      },
      async addSeats(id: string, seats: number): Promise<EventSummary> {
        if (options.useMocks) return mockDb.addSeats(id, seats);
        const result = await request<{ event: BackendEvent }>(`/api/events/${id}/add-seats`, {
          method: "POST",
          body: JSON.stringify({ seats }),
        });
        return normalizeEvent(result.event);
      },
      async getBookings(): Promise<Booking[]> {
        if (options.useMocks) return mockDb.listBookings();
        const result = await request<{ bookings: BackendBooking[] }>("/api/admin/bookings");
        return result.bookings.map(normalizeBooking);
      },
    },
    events: {
      async list(): Promise<EventSummary[]> {
        if (options.useMocks) return mockDb.listEvents();
        const result = await request<{ events: BackendEvent[] }>("/api/events");
        return result.events.map(normalizeEvent);
      },
      async getDetail(id: string): Promise<EventSummary> {
        if (options.useMocks) return mockDb.getEvent(id);
        const result = await request<{ event: BackendEvent }>(`/api/events/${id}`);
        return normalizeEvent(result.event);
      },
      async search(filters: {
        name?: string;
        category?: string;
        venue?: string;
        dateFrom?: string;
        dateTo?: string;
        minPrice?: number;
        maxPrice?: number;
        page?: number;
      }): Promise<EventSearchResult> {
        if (options.useMocks) return mockDb.searchEvents(filters);
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            const normalized = key === "dateFrom"
              ? apiDateBound(String(value), false)
              : key === "dateTo"
                ? apiDateBound(String(value), true)
                : value;
            params.set(key, String(normalized));
          }
        });
        const result = await request<{ events: BackendEvent[] }>(`/api/events/search?${params.toString()}`);
        return { events: result.events.map(normalizeEvent), pagination: { page: filters.page ?? 1, totalPages: 1 } };
      },
    },
    seats: {
      async getSection(eventId: string, sectionId: string): Promise<Seat[]> {
        if (options.useMocks) return mockDb.getSectionSeats(eventId, sectionId);
        const result = await request<{ seats: BackendSeat[] }>(`/api/events/${eventId}/seats?sectionId=${encodeURIComponent(sectionId)}`);
        return result.seats.map(normalizeSeat);
      },
      async getSeat(eventId: string, eventSeatId: string): Promise<Seat> {
        if (options.useMocks) return mockDb.getSeat(eventId, eventSeatId);
        const result = await request<{ seat: BackendSeat }>(`/api/events/${eventId}/seats/${eventSeatId}`);
        return normalizeSeat(result.seat);
      },
    },
    holds: {
      async create(eventId: string, eventSeatIds: string[]): Promise<Hold> {
        if (options.useMocks) return mockDb.createHold(eventId, eventSeatIds);
        const result = await request<{ holds: BackendSeat[] }>(`/api/events/${eventId}/holds`, {
          method: "POST",
          body: JSON.stringify({ eventSeatIds }),
        });
        return normalizeHold(result.holds) ?? { eventSeatIds: [], expiresAt: "" };
      },
      async getMine(eventId: string): Promise<Hold | null> {
        if (options.useMocks) return mockDb.getMyHold(eventId);
        const result = await request<{ holds: BackendSeat[] }>(`/api/events/${eventId}/holds/me`);
        return normalizeHold(result.holds);
      },
      async cancel(eventId: string): Promise<void> {
        if (options.useMocks) {
          await mockDb.cancelHold(eventId);
          return;
        }
        await request<void>(`/api/events/${eventId}/holds`, {
          method: "DELETE",
        });
      },
    },
    bookings: {
      async create(
        eventId: string,
        payload: { eventSeatIds?: string[]; tickets?: number },
      ): Promise<Booking> {
        if (options.useMocks) return mockDb.book(eventId, payload);
        const result = await request<{ booking: BackendBooking }>(`/api/events/${eventId}/book`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        return normalizeBooking(result.booking);
      },
      async getMine(): Promise<Booking[]> {
        if (options.useMocks) return mockDb.listBookings();
        const result = await request<{ bookings: Booking[] }>("/api/bookings/me");
        return result.bookings.map(normalizeBooking);
      },
      async get(bookingId: string): Promise<Booking> {
        if (options.useMocks) return mockDb.getBooking(bookingId);
        const result = await request<{ booking: BackendBooking }>(`/api/bookings/${bookingId}`);
        return normalizeBooking(result.booking);
      },
      async cancel(bookingId: string): Promise<Booking> {
        if (options.useMocks) return mockDb.cancelBooking(bookingId);
        const result = await request<{ booking: BackendBooking }>(`/api/bookings/${bookingId}/cancel`, { method: "POST" });
        return normalizeBooking(result.booking);
      },
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

export const useMocks =
  import.meta.env.MODE === "test" || import.meta.env.VITE_USE_MOCKS === "true";

export const apiClient = createApiClient({
  useMocks,
  apiBaseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
  getToken: () => sessionStorage.getItem("venux-auth-token"),
});
