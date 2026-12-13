import { mockDb } from "./mockDb";

/**
 * Simulated Socket.IO layer for mock mode. Mirrors the real contract:
 * join room `event:{eventId}`, then receive seat:held / seat:released /
 * seat:sold / event:availability-updated notifications.
 *
 * "Other users" periodically hold and release seats so the UI's live
 * indicators, cache patches and 409 handling can be exercised offline.
 */

export interface SocketPayload {
  eventId: string;
  eventSeatId?: string;
  sectionId?: string;
  seatsAvailable?: number;
  mine?: boolean;
}

export interface MockSocket {
  connected: boolean;
  connect(): void;
  disconnect(): void;
  on(event: string, handler: (payload: SocketPayload) => void): void;
  off(event: string, handler: (payload: SocketPayload) => void): void;
}

const OTHER_USER_INTERVAL_MS = 9000;
const OTHER_USER_HOLD_MS = 24000;

export function createMockSocket(eventId: string): MockSocket {
  const handlers = new Map<string, Set<(payload: SocketPayload) => void>>();
  let timer: ReturnType<typeof setInterval> | null = null;
  let unsubscribeDb: (() => void) | null = null;
  let connected = false;
  // Rotating cursor over the venue's seats — deterministic order of activity.
  let cursor = Math.floor(Date.now() / OTHER_USER_INTERVAL_MS);
  const pendingReleases = new Set<ReturnType<typeof setTimeout>>();

  const dispatch = (event: string, payload: SocketPayload) => {
    handlers.get(event)?.forEach((handler) => handler(payload));
  };

  const forwardFromDb = (event: string, payload: unknown) => {
    const data = payload as SocketPayload;
    if (!data || data.eventId !== eventId) return;
    if (event.startsWith("seat:") && data.mine) return; // my own actions come back through the API
    dispatch(event, data);
  };

  const tick = () => {
    const seatIds = mockDb.listSeatIds(eventId);
    if (seatIds.length === 0) return;
    cursor = (cursor + 7) % seatIds.length;
    const seatId = seatIds[cursor];
    if (mockDb.holdSeatAsOtherUser(eventId, seatId)) {
      const release = setTimeout(() => {
        pendingReleases.delete(release);
        mockDb.releaseSeatFromOtherUser(eventId, seatId);
      }, OTHER_USER_HOLD_MS);
      pendingReleases.add(release);
    }
  };

  return {
    get connected() {
      return connected;
    },
    connect() {
      if (connected) return;
      connected = true;
      unsubscribeDb = mockDb.subscribe(forwardFromDb);
      dispatch("connect", { eventId });
      // A first bit of life shortly after connecting.
      setTimeout(tick, 3000);
      timer = setInterval(tick, OTHER_USER_INTERVAL_MS);
    },
    disconnect() {
      connected = false;
      if (timer) clearInterval(timer);
      timer = null;
      pendingReleases.forEach(clearTimeout);
      pendingReleases.clear();
      unsubscribeDb?.();
      unsubscribeDb = null;
      dispatch("disconnect", { eventId });
    },
    on(event, handler) {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(handler);
    },
    off(event, handler) {
      handlers.get(event)?.delete(handler);
    },
  };
}
