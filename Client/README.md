# VenuX Client

React + TypeScript + Vite frontend for the VenuX 3D ticketing experience.

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

`VITE_USE_MOCKS=true` (default in `.env.example`) serves stadium, auditorium and theatre mock events that match the live API shapes. Set it to `false` and point `VITE_API_URL` at the Express API to switch over.

## Key routes

- `/events` event list
- `/events/:eventId` event page with a live 3D venue backdrop
- `/events/:eventId/book` booking wizard (details → seats → review → confirm)
- `/bookings/:bookingId/confirmed` ticket confirmation
- `/dev/venue` scene preview for stadium, auditorium and theatre mocks

## Rules encoded in the client

- `MAX_TICKETS_PER_BOOKING` and `HOLD_MINUTES` live only in `src/lib/constants.ts`
- Holds use `expiresAt` plus the server `Date` header offset
- Seats are fetched per opened section
- Sockets only patch cache; reconnects refetch

## Tests

```bash
npm test
npx playwright test
```
