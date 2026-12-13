import {
  getMockBooking,
  getMockEvent,
  getMockHold,
  getMockSeat,
  getMockSeats,
  listMockEvents,
} from "../mocks/catalog";
import type { AuthUser } from "../store/auth";
import { useAuthStore } from "../store/auth";

import type { EventSummary } from "../features/events/types";
import { HOLD_MINUTES } from "../lib/constants";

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

type EventsPayload =
  | EventSummary[]
  | { events: EventSummary[]; pagination?: EventSearchResult["pagination"] };

function normalizeEvents(payload: EventsPayload, page = 1): EventSearchResult {
  if (Array.isArray(payload)) {
    return { events: payload.map(normalizeEvent), pagination: { page, totalPages: 1 } };
  }
  return {
    events: payload.events.map(normalizeEvent),
    pagination: payload.pagination ?? { page, totalPages: 1 },
  };
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface ApiSeat {
  eventSeatId: string;
  sectionId: string;
  sectionName: string;
  rowLabel: string;
  seatNumber: string;
  posX: number;
  posY: number;
  posZ: number;
  rotation: number;
  status: "AVAILABLE" | "HELD" | "SOLD";
  price: number;
  heldByMe: boolean;
  holdExpiresAt: string | null;
  viewMetadata?: Record<string, unknown> | null;
}

export interface ApiBooking {
  id: string;
  reference: string;
  status: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  canCancel: boolean;
  event: {
    id: string;
    eventCode?: string;
    name: string;
    venue: string;
    dateTime: string;
    category?: string;
  };
  venue?: Record<string, unknown> | null;
  seats: Array<{
    eventSeatId: string;
    sectionName: string;
    rowLabel: string;
    seatNumber: string;
    price: number;
  }>;
}

interface BackendSeat {
  id: string;
  status: ApiSeat["status"];
  price: number | string;
  holdUserId?: string | null;
  holdExpiresAt?: string | null;
  seat: {
    id: string;
    row: string;
    number: string;
    posX: number;
    posY: number;
    posZ: number;
    rotation?: number;
    viewMetadata?: Record<string, unknown> | null;
    section?: { id: string; name: string };
  };
}

function normalizeSeat(seat: BackendSeat): ApiSeat {
  const userId = useAuthStore.getState().user?.id;
  return {
    eventSeatId: seat.id,
    sectionId: seat.seat.section?.id ?? "",
    sectionName: seat.seat.section?.name ?? "",
    rowLabel: seat.seat.row,
    seatNumber: seat.seat.number,
    posX: seat.seat.posX,
    posY: seat.seat.posY,
    posZ: seat.seat.posZ,
    rotation: seat.seat.rotation ?? 0,
    status: seat.status,
    price: Number(seat.price),
    heldByMe: Boolean(userId && seat.holdUserId === userId),
    holdExpiresAt: seat.holdExpiresAt ?? null,
    viewMetadata: seat.seat.viewMetadata,
  };
}

function normalizeBooking(raw: Record<string, any>): ApiBooking {
  const event = raw.event ?? {};
  const seatRows = raw.bookingSeats ?? [];
  const eventDate = new Date(event.dateTime ?? 0).getTime();
  const status = String(raw.status ?? "confirmed").toUpperCase();
  return {
    id: raw.id,
    reference: raw.reference ?? raw.id,
    status,
    tickets: Number(raw.tickets ?? seatRows.length),
    totalPrice: Number(raw.totalPrice ?? 0),
    bookedAt: raw.bookedAt,
    canCancel: status === "CONFIRMED" && eventDate > Date.now(),
    event: {
      id: event.id,
      eventCode: event.eventCode ?? event.code,
      name: event.name ?? event.title ?? "Event",
      venue: event.venue ?? "",
      dateTime: event.dateTime,
      category: event.category,
    },
    venue: event.venueDetails ?? null,
    seats: seatRows.map((row: any) => {
      const seat = row.eventSeat?.seat;
      return {
        eventSeatId: row.eventSeatId ?? row.id,
        sectionName: seat?.section?.name ?? "",
        rowLabel: seat?.row ?? "",
        seatNumber: seat?.number ?? "",
        price: Number(row.priceSnapshot ?? row.eventSeat?.price ?? 0),
      };
    }),
  };
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.error.code;
    this.details = body.error.details;
  }
}

export function createApiClient(options: ApiClientOptions) {
  let serverTimeOffsetMs = 0;

  async function request<T>(
    path: string,
    init?: RequestInit,
  ): Promise<T> {
    const token = options.getToken();
    const requestStartedAt = Date.now();
    const response = await fetch(`${options.apiBaseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
    const serverDate = response.headers.get("Date");
    if (serverDate) {
      const parsedDate = Date.parse(serverDate);
      if (Number.isFinite(parsedDate)) {
        serverTimeOffsetMs = parsedDate - (requestStartedAt + Date.now()) / 2;
      }
    }
    if (response.status === 401) {
      useAuthStore.getState().clearSession();
      if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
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
    getServerTimeOffset: () => serverTimeOffsetMs,
    auth: {
      async login(input: {
        email: string;
        password: string;
      }): Promise<AuthResult> {
        if (options.useMocks) {
          return {
            token: "mock-jwt",
            user: {
              id: "user-1",
              email: input.email,
              role: "USER",
            },
          };
        }
        const response = await request<AuthResult>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(input),
        });
        return normalizeAuthResult(response);
      },
      async register(input: {
        email: string;
        password: string;
      }): Promise<AuthResult> {
        if (options.useMocks) {
          return {
            token: "mock-jwt",
            user: {
              id: "user-1",
              email: input.email,
              role: "USER",
            },
          };
        }
        const response = await request<AuthResult>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(input),
        });
        return normalizeAuthResult(response);
      },
    },
    events: {
      async list(): Promise<EventSearchResult> {
        if (options.useMocks) {
          return normalizeEvents(listMockEvents() as EventSummary[]);
        }
        const response = await request<EventsPayload>("/api/events");
        return normalizeEvents(response);
      },
      async getDetail(id: string): Promise<EventSummary> {
        if (options.useMocks) {
          return getMockEvent(id) as EventSummary;
        }
        const response = await request<{ event: EventSummary }>(`/api/events/${id}`);
        return normalizeEvent(response.event);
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
        if (options.useMocks) {
          const query = filters.name?.toLowerCase();
          const events = listMockEvents().filter((event) => {
            if (query && !event.name.toLowerCase().includes(query)) return false;
            if (filters.category && event.category !== filters.category) return false;
            if (filters.venue && !event.venue.toLowerCase().includes(filters.venue.toLowerCase())) {
              return false;
            }
            return true;
          });
          return normalizeEvents(events as EventSummary[], filters.page);
        }
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            params.set(key, String(value));
          }
        });
        const response = await request<EventsPayload>(
          `/api/events/search?${params.toString()}`,
        );
        return normalizeEvents(response, filters.page);
      },
    },
    seats: {
      async list(eventId: string, sectionId: string): Promise<ApiSeat[]> {
        if (options.useMocks) {
          const event = getMockEvent(eventId);
          const section = event?.sections.find((item) => item.id === sectionId);
          return getMockSeats(sectionId).map((seat) => ({
            ...seat,
            sectionId,
            sectionName: section?.name ?? "",
            holdExpiresAt: seat.status === "HELD" ? getMockHold().expiresAt : null,
          })) as ApiSeat[];
        }
        const response = await request<{ seats: BackendSeat[] }>(
          `/api/events/${eventId}/seats?sectionId=${encodeURIComponent(sectionId)}`,
        );
        return response.seats.map(normalizeSeat);
      },
      async get(eventId: string, eventSeatId: string): Promise<ApiSeat> {
        if (options.useMocks) {
          const seat = getMockSeat(eventSeatId);
          if (!seat) {
            throw new ApiError(404, {
              error: { code: "EVENT_SEAT_NOT_FOUND", message: "Event seat not found" },
            });
          }
          return {
            ...seat,
            sectionId: eventSeatId.split("-").slice(0, 2).join("-"),
            sectionName: "",
            holdExpiresAt: null,
          };
        }
        const response = await request<{ seat: BackendSeat }>(
          `/api/events/${eventId}/seats/${eventSeatId}`,
        );
        return normalizeSeat(response.seat);
      },
    },
    holds: {
      async create(eventId: string, eventSeatIds: string[]) {
        if (options.useMocks) {
          const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();
          return {
            holds: eventSeatIds
              .map((id) => getMockSeat(id))
              .filter((seat): seat is NonNullable<typeof seat> => Boolean(seat))
              .map((seat) => ({
                ...seat,
                sectionId: "",
                sectionName: "",
                holdExpiresAt: expiresAt,
              })),
            expiresAt,
          };
        }
        const response = await request<{ holds: BackendSeat[] }>(`/api/events/${eventId}/holds`, {
          method: "POST",
          body: JSON.stringify({ eventSeatIds }),
        });
        const holds = response.holds.map(normalizeSeat);
        return { holds, expiresAt: getEarliestExpiry(holds) };
      },
      async getMine(eventId: string) {
        if (options.useMocks) {
          return { holds: [] as ApiSeat[], expiresAt: null };
        }
        const response = await request<{ holds: BackendSeat[] }>(`/api/events/${eventId}/holds/me`);
        const holds = response.holds.map(normalizeSeat);
        return { holds, expiresAt: getEarliestExpiry(holds) };
      },
      async release(eventId: string) {
        if (options.useMocks) return;
        await request<void>(`/api/events/${eventId}/holds`, { method: "DELETE" });
      },
    },
    bookings: {
      async book(eventId: string, input: { tickets: number } | { eventSeatIds: string[] }) {
        if (options.useMocks) {
          const mock = getMockBooking(`mock-booking-${Date.now()}`);
          const event = getMockEvent(eventId);
          return {
            booking: {
              ...mock,
              tickets: "tickets" in input ? input.tickets : input.eventSeatIds.length,
              event: {
                ...mock.event,
                id: eventId,
                name: event?.name ?? mock.event.name,
                venue: event?.venue ?? mock.event.venue,
                dateTime: event?.dateTime ?? mock.event.dateTime,
              },
            },
          };
        }
        const response = await request<{ booking: Record<string, any> }>(
          `/api/events/${eventId}/book`,
          { method: "POST", body: JSON.stringify(input) },
        );
        return { booking: normalizeBooking(response.booking) };
      },
      async listMine(): Promise<ApiBooking[]> {
        if (options.useMocks) return [getMockBooking()];
        const response = await request<{ bookings: Record<string, any>[] }>("/api/bookings/me");
        return response.bookings.map(normalizeBooking);
      },
      async get(bookingId: string): Promise<ApiBooking> {
        if (options.useMocks) return getMockBooking(bookingId);
        const response = await request<{ booking: Record<string, any> }>(`/api/bookings/${bookingId}`);
        return normalizeBooking(response.booking);
      },
      async cancel(bookingId: string): Promise<ApiBooking> {
        const response = await request<{ booking: Record<string, any> }>(`/api/bookings/${bookingId}/cancel`, { method: "POST" });
        return normalizeBooking(response.booking);
      },
    },
    admin: {
      async createEvent(input: Record<string, unknown>) {
        return request<{ event: EventSummary }>("/api/events", { method: "POST", body: JSON.stringify(input) });
      },
      async updateEvent(id: string, input: Record<string, unknown>) {
        return request<{ event: EventSummary }>(`/api/events/${id}`, { method: "PUT", body: JSON.stringify(input) });
      },
      async deleteEvent(id: string) {
        await request<void>(`/api/events/${id}`, { method: "DELETE" });
      },
      async addSeats(id: string, seats: number) {
        return request<{ event: EventSummary }>(`/api/events/${id}/add-seats`, { method: "POST", body: JSON.stringify({ seats }) });
      },
      async listBookings() {
        const response = await request<{ bookings: Record<string, any>[] }>("/api/admin/bookings");
        return response.bookings.map(normalizeBooking);
      },
      async listVenues() {
        const response = await request<{ venues: Array<Record<string, any>> }>("/api/venues");
        return response.venues;
      },
      async createVenue(input: Record<string, unknown>) {
        return request<{ venue: Record<string, unknown> }>("/api/venues", { method: "POST", body: JSON.stringify(input) });
      },
      async listLayouts(venueId: string) {
        const response = await request<{ layouts: Array<Record<string, any>> }>(`/api/venues/${venueId}/layouts`);
        return response.layouts;
      },
      async createLayout(venueId: string, input: Record<string, unknown>) {
        return request<{ layout: Record<string, unknown> }>(`/api/venues/${venueId}/layouts`, { method: "POST", body: JSON.stringify(input) });
      },
      async listSections(layoutId: string) {
        const response = await request<{ sections: Array<Record<string, any>> }>(`/api/layouts/${layoutId}/sections`);
        return response.sections;
      },
      async createSection(layoutId: string, input: Record<string, unknown>) {
        return request<{ section: Record<string, unknown> }>(`/api/layouts/${layoutId}/sections`, { method: "POST", body: JSON.stringify(input) });
      },
      async createSeats(sectionId: string, seats: Array<Record<string, unknown>>) {
        return request<{ result: unknown }>(`/api/sections/${sectionId}/seats`, { method: "POST", body: JSON.stringify({ seats }) });
      },
      async setSeatPricing(eventId: string, prices: Array<{ sectionId: string; price: number }>) {
        return request<{ result: unknown }>(`/api/events/${eventId}/seat-pricing`, { method: "PATCH", body: JSON.stringify({ prices }) });
      },
    },
  };
}

function normalizeAuthResult(result: AuthResult): AuthResult {
  return {
    ...result,
    user: { ...result.user, role: result.user.role.toUpperCase() as AuthUser["role"] },
  };
}

function normalizeEvent(event: EventSummary): EventSummary {
  return {
    ...event,
    eventCode: event.eventCode ?? (event as EventSummary & { code?: string }).code ?? "",
    name: event.name ?? (event as EventSummary & { title?: string }).title ?? "Untitled event",
    ticketPrice: Number(event.ticketPrice ?? (event as EventSummary & { price?: number }).price ?? 0),
    seatsAvailable: Number(event.seatsAvailable ?? (event as EventSummary & { availableSeats?: number }).availableSeats ?? 0),
    venueDetails: event.venueDetails ?? { name: event.venue },
    layout: event.layout ?? { modelUrl: "" },
    sections: event.sections ?? [],
  };
}

function getEarliestExpiry(seats: ApiSeat[]) {
  return seats.map((seat) => seat.holdExpiresAt).filter((value): value is string => Boolean(value)).sort()[0] ?? null;
}

export const apiClient = createApiClient({
  useMocks: import.meta.env.VITE_USE_MOCKS === "true",
  apiBaseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
  getToken: () => sessionStorage.getItem("venux-auth-token"),
});
