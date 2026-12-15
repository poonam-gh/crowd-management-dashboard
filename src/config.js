export const API_BASE = (import.meta.env.VITE_API_BASE || 'https://hiring-dev.internal.kloudspot.com').replace(/\/$/, '');
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_BASE;
export const ALERT_EVENT = import.meta.env.VITE_SOCKET_ALERT_EVENT || 'alert';
export const OCCUPANCY_EVENT = import.meta.env.VITE_SOCKET_OCCUPANCY_EVENT || 'live_occupancy';
