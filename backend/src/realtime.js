import { Server } from 'socket.io';
import { verifyAccessToken } from './utils/token.js';
import { corsOriginCallback } from './config/env.js';

let io = null;

export const initRealtime = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: corsOriginCallback, credentials: true },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = verifyAccessToken(token);
        socket.data.userId = decoded.id;
        socket.data.role = decoded.role;
      }
      next();
    } catch (err) {
      next();
    }
  });

  io.on('connection', (socket) => {
    const { userId, role } = socket.data;
    if (userId) {
      socket.join(`user:${userId}`);
      socket.join(`role:${role}`);
    }
    socket.emit('connected', { ok: true, userId: userId || null });

    socket.on('disconnect', () => {});
  });

  return io;
};

export const getIO = () => io;

export const emitToUser = (userId, event, payload) => {
  if (io && userId) io.to(`user:${userId}`).emit(event, payload);
};

export const emitToRole = (role, event, payload) => {
  if (io && role) io.to(`role:${role}`).emit(event, payload);
};

export const emitBroadcast = (event, payload) => {
  if (io) io.emit(event, payload);
};

export default { initRealtime, getIO, emitToUser, emitToRole, emitBroadcast };
