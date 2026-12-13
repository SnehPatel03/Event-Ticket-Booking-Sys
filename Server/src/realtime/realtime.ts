import type { Server as HttpServer } from "node:http";

import { Server as SocketServer } from "socket.io";

import { validateEnv } from "../config/env.js";
import { getDb } from "../db/client.js";
import { verifyToken } from "../features/auth/token-service.js";

let io: SocketServer | undefined;

export function initializeRealtime(httpServer: HttpServer): SocketServer {
  io = new SocketServer(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth.token ??
        socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");
      if (!token) {
        next(new Error("Authentication required"));
        return;
      }
      const payload = verifyToken(
        validateEnv(process.env).JWT_SECRET,
        token,
      );
      const user = await getDb().user.findUnique({
        where: { id: payload.sub },
        select: { id: true, role: true },
      });
      if (!user) {
        next(new Error("Authentication required"));
        return;
      }
      socket.data.user = user;
      next();
    } catch {
      next(new Error("Authentication required"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("join-event", (eventId: unknown) => {
      if (typeof eventId === "string") {
        socket.join(`event:${eventId}`);
      }
    });
  });

  return io;
}

export function emitRealtime(
  eventId: string,
  eventName:
    | "seat:held"
    | "seat:released"
    | "seat:sold"
    | "event:availability-updated",
  payload: unknown,
) {
  io?.to(`event:${eventId}`).emit(eventName, payload);
}
