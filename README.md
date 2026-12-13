# Ticket Booking System

## Public landing page and recruiter demo

The public landing page is at `/`. The event listing stays at `/events`; sign in or create an account to browse and book. Recruiter demo credentials are also shown below the login form:

| Account | Email | Password | Access |
| --- | --- | --- | --- |
| Admin | `demo.admin@venux.test` | `VenuXAdminDemo!2030` | Events, bookings, and admin event management |
| Attendee | `demo.user@venux.test` | `VenuXUserDemo!2030` | Browse events and try the booking flow |

The featured seeded event is **Neon Pulse World Tour** at **VenuX National Stadium**, with assigned seats across four stands. To seed it, set the database and admin settings in `Server/.env`, keep `SEED_DEMO_DATA=true`, then run:

```sh
npm run db:push --prefix Server
npm run db:seed --prefix Server
```

The demo accounts use public sample credentials for this showcase. Set `SEED_DEMO_DATA=false` for databases where these demo accounts and event should not be created.

Admins can create events at `/admin`. The section setup table lets them edit
each section's name, exact capacity, seats per row, and price. The server saves
the section layout spec and starting price so the 3D venue and seat map can
rebuild the configured layout. Apply pending Prisma migrations before using
the new section fields with an existing database.

The backend and frontend are kept in separate folders:

- `Server/` contains the API, Prisma schema and migrations, backend tests, and backend configuration.
- `Client/` contains the React and Vite application.

Run commands from the repository root:

| Command | Action |
| --- | --- |
| `npm run dev` | Start the backend API |
| `npm run dev:client` | Start the frontend |
| `npm run build` | Build the backend |
| `npm run build:client` | Build the frontend |
| `npm run test:backend` | Run backend tests |
| `npm run test:client` | Run frontend tests |

Backend environment settings belong in `Server/.env`; use `Server/.env.example` as a template. Install dependencies with `npm install --prefix Server` and `npm install --prefix Client`.
