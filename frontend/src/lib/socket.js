import { io } from 'socket.io-client';

const normalizeSocketUrl = (raw = '') =>
  String(raw || '')
    .trim()
    .replace(/\/api\/v1\/?$/i, '')
    .replace(/\/+$/, '');

const SOCKET_URL =
  normalizeSocketUrl(import.meta.env?.VITE_SOCKET_URL || import.meta.env?.VITE_API_URL) ||
  (typeof window !== 'undefined' ? window.location.origin : '');

let socket = null;

export const connectSocket = (token) => {
  if (socket?.connected) return socket;
  if (socket) {
    socket.auth = { token };
    socket.connect();
    return socket;
  }
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['polling', 'websocket'],
    reconnection: true,
    reconnectionAttempts: 3,
    reconnectionDelay: 1500,
  });
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

export default { connectSocket, disconnectSocket, getSocket };
