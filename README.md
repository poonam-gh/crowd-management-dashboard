# Crowd Management System – Frontend

Responsive single-page dashboard for live crowd analytics (React + Vite).

## Features
- **Login** – email/password, show/hide toggle, inline error on failure, JWT kept in `sessionStorage` (never logged); all other routes are protected.
- **Overview** – Live Occupancy, Today's Footfall, Average Dwell Time (with % change vs. same time yesterday), occupancy time-series, Male/Female timeline and gender-split pie.
- **Crowd Entries** – paginated entry/exit table (visitor, gender, zone, entry, exit, dwell) with date-range and page-size filters.
- **Real-time** – Socket.IO client for alert events (bell + panel, severity-coloured) and live occupancy updates (no polling for the live count).
- Site selector (from `GET /api/sites`); "today" is computed in the selected site's timezone.

## Run locally
```bash
npm install
cp .env.example .env   # optional – defaults point to the staging API
npm run dev
```
Build: `npm run build` (output in `dist/`).

## Configuration (`.env`)
| Var | Default |
| --- | --- |
| `VITE_API_BASE` | `https://hiring-dev.internal.kloudspot.com` |
| `VITE_SOCKET_URL` | same as API base |
| `VITE_SOCKET_ALERT_EVENT` | `alert` |
| `VITE_SOCKET_OCCUPANCY_EVENT` | `live_occupancy` |

> Socket.IO events used: `alert` (entry/exit alerts) and `live_occupancy` (`siteOccupancy` count), verified against the staging server.

## Deploy
- **Vercel**: import the repo (framework: Vite). `vercel.json` handles SPA rewrites.
- **Netlify**: build `npm run build`, publish `dist` (`public/_redirects` handles SPA routing).

## Structure
```
src/
  api.js         REST client (Bearer auth, 401 handling)
  auth.jsx       auth context
  useSocket.js   Socket.IO hook
  utils.js       timezone helpers + tolerant response parsers
  components/    Layout, KpiCard, AlertsPanel
  pages/         Login, Dashboard, Entries
```

## Notes / assumptions
- Occupancy and demographics responses are only loosely specified in Swagger, so `utils.js` parses them defensively (several common key names).
- The entry-exit schema has no gender field; the column shows it when the backend provides `gender`, otherwise "—".
