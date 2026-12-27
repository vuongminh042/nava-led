import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { getAccessToken } from '../lib/api';

let socket = null;

// Lazily create the shared socket.io connection (proxied through the vite dev server)
export function getRealtimeSocket() {
  if (!socket) {
    socket = io('/', {
      path: '/socket.io',
      withCredentials: true,
      transports: ['websocket', 'polling'],
      // Lấy access token mới nhất mỗi lần (re)connect → socket join được phòng user:<id>
      auth: (cb) => cb({ token: getAccessToken() || '' }),
    });
  }
  return socket;
}

// Kết nối lại socket để gửi access token mới (gọi sau khi đăng nhập / đăng xuất)
export function reconnectRealtime() {
  if (!socket) return null;
  socket.disconnect();
  socket.connect();
  return socket;
}

/**
 * Subscribe to realtime "data-changed" events for a set of API resources.
 *
 * The server broadcasts `data-changed` with `{ resource, method }` after every
 * successful mutation request under /api/<resource>. Pass the resources this
 * view depends on and a callback that refetches its data.
 *
 * Example: useRealtime(['products', 'reviews'], loadProduct)
 */
export function useRealtime(resources, callback, { debounceMs = 350 } = {}) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  const resourcesKey = (Array.isArray(resources) ? resources : [resources]).join(',');

  useEffect(() => {
    const list = resourcesKey.split(',').filter(Boolean);
    if (!list.length) return undefined;

    const s = getRealtimeSocket();
    let timer = null;

    const handler = (payload) => {
      const changed = payload?.resources?.length ? payload.resources : [payload?.resource];
      if (!changed.some((r) => r && list.includes(r))) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        cbRef.current?.(payload);
      }, debounceMs);
    };

    s.on('data-changed', handler);
    return () => {
      s.off('data-changed', handler);
      clearTimeout(timer);
    };
  }, [resourcesKey, debounceMs]);
}
