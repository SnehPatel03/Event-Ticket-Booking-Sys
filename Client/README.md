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

- `/` public landing page
- `/events` event list
- `/events/:eventId` event page with a live 3D venue backdrop
- `/events/:eventId/book` booking wizard (details → seats → review → confirm)
- `/bookings/:bookingId/confirmed` ticket confirmation
- `/dev/venue` scene preview for stadium, auditorium and theatre mocks
- `/admin` event setup and management (admin account required)

## Admin: building an event's venue

Open `/admin` and create an event. Choose the venue type, capacity, section
count, then edit each section's name, seat count, seats per row, and price in
the Section setup table. The total follows section capacity edits, and the live
3D preview uses the same saved geometry customers see when they select seats.
Section layout specs and starting prices are stored on each section by the API.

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
