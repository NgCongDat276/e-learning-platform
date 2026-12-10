import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { user_role } from "@prisma/client";
import { envConfig } from "../../config/env.config";
import { verifyAccessToken } from "../utils/jwt.util";
import { AuthUser } from "../types/express";

interface AuthenticatedSocket extends Socket {
  data: {
    user?: AuthUser;
  };
}

let ioInstance: SocketIOServer | null = null;

/**
 * Extract JWT access token from Socket.IO handshake auth or Authorization header.
 */
function extractHandshakeToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.startsWith("Bearer ")
      ? authToken.slice(7).trim()
      : authToken.trim();
  }

  const headerAuth = socket.handshake.headers?.authorization;
  if (typeof headerAuth === "string" && headerAuth.startsWith("Bearer ")) {
    return headerAuth.slice(7).trim();
  }

  return null;
}

/**
 * Initialize Socket.IO server attached to the Express HTTP server with JWT authentication.
 */
export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  if (ioInstance) {
    return ioInstance;
  }

  const allowedOrigins = envConfig.FRONTEND_URL.split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : "*",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authenticate every WebSocket connection using the same JWT access token as REST APIs
  ioInstance.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = extractHandshakeToken(socket);
      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decodedUser = verifyAccessToken(token);
      socket.data.user = decodedUser;
      return next();
    } catch {
      return next(new Error("Invalid or expired authentication token"));
    }
  });

  ioInstance.on("connection", (socket: AuthenticatedSocket) => {
    const user = socket.data.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    // Join personal user room and role room for targeted real-time events
    socket.join(`user:${user.id}`);
    if (user.role) {
      socket.join(`role:${user.role}`);
    }

    if (envConfig.NODE_ENV === "development") {
      console.log(
        `[Socket.IO] Connected user=${user.id} role=${user.role} socketId=${socket.id}`,
      );
    }

    socket.on("lesson:join", (lessonId: unknown) => {
      if (typeof lessonId === "string" && lessonId.trim()) {
        socket.join(`lesson:${lessonId.trim()}`);
      }
    });

    socket.on("lesson:leave", (lessonId: unknown) => {
      if (typeof lessonId === "string" && lessonId.trim()) {
        socket.leave(`lesson:${lessonId.trim()}`);
      }
    });

    socket.on("disconnect", (reason) => {
      if (envConfig.NODE_ENV === "development") {
        console.log(
          `[Socket.IO] Disconnected user=${user.id} socketId=${socket.id} reason=${reason}`,
        );
      }
    });
  });

  return ioInstance;
}

/**
 * Number of distinct signed-in users that currently hold a live connection.
 * Each connection joins the `user:<id>` room, so one room = one user, however many tabs.
 */
export function getOnlineUserCount(): number {
  if (!ioInstance) return 0;
  let count = 0;
  for (const [room, sockets] of ioInstance.sockets.adapter.rooms) {
    if (room.startsWith("user:") && sockets.size > 0) count += 1;
  }
  return count;
}

/**
 * Return the active Socket.IO server instance if initialized.
 */
export function getIO(): SocketIOServer | null {
  return ioInstance;
}

/**
 * Emit a real-time event to a specific user's personal room.
 */
export function emitToUser(
  userId: string,
  event: string,
  payload: unknown,
): void {
  if (envConfig.NODE_ENV === "development") {
    console.log(
      `[Socket.IO] Emit event=${event} room=user:${userId} ioReady=${Boolean(ioInstance)}`,
    );
  }
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

/**
 * Emit a real-time event to multiple users' personal rooms.
 */
export function emitToUsers(
  userIds: string[],
  event: string,
  payload: unknown,
): void {
  if (!ioInstance || userIds.length === 0) return;
  const uniqueIds = Array.from(new Set(userIds));
  for (const userId of uniqueIds) {
    ioInstance.to(`user:${userId}`).emit(event, payload);
  }
}

/**
 * Emit a real-time event to all connected users of a specific role.
 */
export function emitToRole(
  role: user_role,
  event: string,
  payload: unknown,
): void {
  if (!ioInstance) return;
  ioInstance.to(`role:${role}`).emit(event, payload);
}

/**
 * Emit a real-time event to all users currently viewing a specific lesson room.
 */
export function emitToLesson(
  lessonId: string,
  event: string,
  payload: unknown,
): void {
  if (envConfig.NODE_ENV === "development") {
    console.log(
      `[Socket.IO] Emit event=${event} room=lesson:${lessonId} ioReady=${Boolean(ioInstance)}`,
    );
  }
  if (!ioInstance) return;
  ioInstance.to(`lesson:${lessonId}`).emit(event, payload);
}
