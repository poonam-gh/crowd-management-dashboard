import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL, ALERT_EVENT, OCCUPANCY_EVENT } from './config';

// Real-time Socket.IO feed: alert events + live occupancy updates.
export function useSocket(token, siteId) {
  const [connected, setConnected] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [live, setLive] = useState(null); // { count, zone, ts }
  const siteRef = useRef(siteId);
  siteRef.current = siteId;

  useEffect(() => {
    if (!token) return undefined;
    const socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'], reconnectionDelayMax: 10000 });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    socket.on(ALERT_EVENT, (p) => {
      const a = typeof p === 'string' ? { message: p } : p || {};
      setAlerts((prev) => [{ id: `${Date.now()}-${Math.random()}`, receivedAt: Date.now(), ...a }, ...prev].slice(0, 50));
    });

    socket.on(OCCUPANCY_EVENT, (p) => {
      if (p == null) return;
      if (p.siteId && siteRef.current && p.siteId !== siteRef.current) return;
      const count = typeof p === 'number' ? p : p.occupancy ?? p.count ?? p.currentOccupancy ?? p.total;
      if (typeof count === 'number') setLive({ count, zone: p.zoneName || p.zoneId || p.floor, ts: Date.now() });
    });

    return () => socket.disconnect();
  }, [token]);

  return { connected, alerts, live, clearAlerts: () => setAlerts([]) };
}
