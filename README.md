# VenuX — Event Ticket Booking System

VenuX is a full-stack event discovery and ticket booking application built for the Incubyte Event Ticket Booking System assessment. It combines a React single-page app, an Express REST API, PostgreSQL persistence, JWT authentication, and an interactive 3D venue and assigned-seat selection flow.

## Screenshots

These seven screenshots are checked into [`Client/screenshots/readme/`](Client/screenshots/readme/) in walkthrough order.

| Events | Event details | Seat selection — venue overview and seat map |
| --- | --- | --- |
| ![Events list](Client/screenshots/readme/01-events.png) | ![Event detail](Client/screenshots/readme/02-event-details.png) | ![Seat selection venue overview](Client/screenshots/readme/03-seat-selection-venue-overview.png)<br><br>![Seat selection map](Client/screenshots/readme/04-seat-selection-map.png) |

| Booking confirmation | My bookings | Admin event manager |
| --- | --- | --- |
| ![Booking confirmation](Client/screenshots/readme/05-booking-confirmation.png) | ![My bookings](Client/screenshots/readme/06-my-bookings.png) | ![Admin event manager](Client/screenshots/readme/07-admin-event-manager.png) |

## Features

- Register and log in with email and password; protected API requests use JWT bearer tokens.
- Browse upcoming events and search by name, venue, category, date range, and price range.
- Book general-admission ticket quantities or select specific assigned seats in the 3D venue flow.
- Hold assigned seats while completing checkout; the server broadcasts seat changes over Socket.IO.
- View bookings and cancel eligible bookings before the event starts. Booking totals preserve the ticket price at purchase time.
- Admin-only event, venue, layout, section, and inventory management. Admin access is checked in the UI and enforced by the API.
- Responsive React UI with a generated graphic fallback when an event does not have a poster image.
- PostgreSQL-backed data through Prisma and Neon’s serverless adapter. The app does not use an in-memory database as its source of truth.

There is no payment processor integration. The booking confirmation step records a booking in the application; it does not charge a payment method.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Three.js / React Three Fiber.
- **Backend:** Node.js 22.12+, TypeScript, Express 5, Zod, JWT, Socket.IO.
- **Database:** PostgreSQL with Prisma 6 and the Neon serverless driver adapter.
- **Tests:** Vitest, Supertest, React Testing Library, and an optional Bun contract suite.

## Project layout

```text
Client/                 React + Vite single-page application
  screenshots/readme/    README walkthrough screenshots
Server/                 Express API, Prisma schema, migrations, and seed script
render.yaml             Render static frontend + Node API Blueprint
prompts/                Assessment-required AI exports (add original session files before submission)
```

## Requirements

- Node.js **22.12 through 24.x** and npm. The root `engines` range keeps the Render build on a supported major; see [Render's Node.js version guide](https://render.com/docs/node-version).
- A PostgreSQL database reachable by the server. The server is configured for Neon; use a Neon PostgreSQL connection string in `DATABASE_URL`.
- The `Client` and `Server` dependencies installed separately. There is no root `package-lock.json`.

## Run locally

Install dependencies and create local environment files from the templates:

```sh
npm install --prefix Server
npm install --prefix Client
cp Server/.env.example Server/.env
cp Client/.env.example Client/.env
```

Set `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `Server/.env`. Use a long random JWT secret and a unique admin email with a strong password. Keep `.env` files private; they are excluded from Git.

For a quick frontend-only preview, leave `VITE_USE_MOCKS=true` in `Client/.env`. To run against the API, set `VITE_USE_MOCKS=false` and `VITE_API_URL=http://localhost:3000`.

Apply the checked-in Prisma migrations, create the configured admin account, and optionally load the sample attendee and event:

```sh
npm run db:generate
npm run db:migrate:deploy --prefix Server
npm run db:seed
```

`SEED_DEMO_DATA=true` creates the sample attendee and **Neon Pulse World Tour** event. Set it to `false` to provision only the configured admin. `DEMO_USER_EMAIL` must differ from `ADMIN_EMAIL`. The seed makes the configured `ADMIN_EMAIL` the only admin, so use it deliberately on an existing database.

Start the API and frontend in separate terminals from the repository root:

```sh
npm run dev
npm run dev:client
```

Open `http://localhost:5173`. The API listens on port `3000` by default and exposes `GET /health`.

### Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the backend in watch mode. |
| `npm run dev:client` | Start the Vite development server. |
| `npm run build` | Generate Prisma Client and compile the backend. |
| `npm run build:client` | Type-check and build the frontend. |
| `npm run test:backend` | Run backend Vitest and Supertest suite. |
| `npm run test:client` | Run frontend Vitest suite. |
| `npm run test:contract` | Run the optional contract suite (requires Bun). |
| `npm run db:migrate:deploy --prefix Server` | Apply checked-in migrations; use for deployment. |
| `npm run db:push` | Push the Prisma schema directly; intended for local prototyping, not production migration management. |
| `npm run db:seed` | Create/reset the configured admin and optional demo data. |

## API overview

All routes are under `/api`. Protected requests require `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create an attendee account. |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT. |
| `GET` | `/api/events` | Signed in | List upcoming published events. |
| `GET` | `/api/events/search` | Signed in | Search by `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, and `maxPrice`. |
| `POST` | `/api/events` | Admin | Create an event. |
| `PUT` | `/api/events/:id` | Admin | Update event details. |
| `DELETE` | `/api/events/:id` | Admin | Delete or archive an event. |
| `POST` | `/api/events/:id/add-seats` | Admin | Increase event inventory. |
| `POST` | `/api/events/:id/book` | Signed in | Book `{ "tickets": 2 }` or assigned `{ "eventSeatIds": ["…"] }`. |
| `GET` | `/api/bookings/me` | Signed in | List the current user's bookings. |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancel an eligible booking. |
| `GET` | `/health` | Public | Check API and database connectivity. |

The assessment's core business rules are enforced in the API: event codes are unique; ticket quantities are positive whole numbers and cannot exceed inventory; past events cannot be booked; booking totals retain the purchase-time price; and cancellation is restricted to the booking owner, before the event starts, and only once.

## Environment variables

### Backend (`Server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string for the Neon-backed Prisma adapter. |
| `JWT_SECRET` | Yes | Secret used to sign tokens; at least 32 characters. |
| `ADMIN_EMAIL` | For seeding | Email for the single configured administrator. |
| `ADMIN_PASSWORD` | For seeding | Admin password; at least 8 characters. Use a much stronger value in production. |
| `PORT` | No | API port; defaults to `3000` and is supplied by most hosts. |
| `NODE_ENV` | No | `development`, `test`, or `production`. |
| `CLIENT_ORIGINS` | Production | Comma-separated allowed frontend origins, with no trailing slash. |
| `SEED_DEMO_DATA` | No | Set to `true` only when you want the sample event and attendee. |
| `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` | No | Optional sample attendee credentials used only when demo seeding is enabled. |

### Frontend (`Client/.env`)

| Variable | Description |
| --- | --- |
| `VITE_USE_MOCKS` | `true` uses local mock data; **must be `false` in production**. |
| `VITE_API_URL` | API origin, for example `http://localhost:3000`; set to the deployed API origin in production. |

Vite embeds `VITE_*` values into the public browser bundle. Never put database credentials, JWT secrets, admin passwords, or other private values in frontend variables.

## Deployment on Render

The repository includes [`render.yaml`](render.yaml), which defines a Node API web service and a static Vite site. Render's Blueprint import reads this file and creates both services. The static-site rewrite supports React Router deep links; the API health check verifies the database connection. See the [Render Blueprint reference](https://render.com/docs/blueprint-spec), [Node/Express deployment guide](https://render.com/docs/deploy-node-express-app), and [static-site rewrite guide](https://render.com/docs/redirects-rewrites).

1. Create a production PostgreSQL database (Neon is the configured provider) and copy its connection string. Do not commit it.
2. In Render, create a **Blueprint** from this repository and review the services in `render.yaml`.
3. Supply the prompted API values: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `CLIENT_ORIGINS`. Keep `SEED_DEMO_DATA=false`; keep the generated `JWT_SECRET` private.
4. Supply `VITE_API_URL` for the static site as the API's public HTTPS origin. Set `CLIENT_ORIGINS` to the static site's public HTTPS origin. If Render assigns different service URLs, update both values and redeploy the frontend and API.
5. Before directing traffic to the new API, set the production variables in a secure local environment (or CI secret store), then run migrations and provision the admin once:

   ```sh
   npm run db:migrate:deploy --prefix Server
   npm run db:seed
   ```

   These commands use `Server/.env` when run locally. Point it at the production database only through a private, ignored environment file or injected secrets; never commit it. `db:seed` resets the configured admin password and demotes any other admin accounts. Keep demo seeding off for a real production deployment.
6. Deploy both services. Check `https://<your-api-host>/health`, then open the static site's HTTPS URL, register an attendee, and sign in with the configured admin to verify admin event management.

For other hosts, build the API with `npm ci --prefix Server && npm run build --prefix Server`, start it with `npm start --prefix Server`, and publish `Client/dist` after `npm ci --prefix Client && npm run build --prefix Client`. Configure SPA fallback rewrites to `/index.html`, set the production environment variables above, and run database migrations as a release step before the new API receives traffic.

## Test report

Run the suites with:

```sh
npm run test:backend
npm run test:client
```

**Run date: 2026-12-13**

| Check | Result |
| --- | --- |
| `npm run test:backend` | Passed — 6 files, 56 tests. |
| `npm run test:client` | Passed — 19 files, 117 tests. |
| `npm run build` | Passed — Prisma Client generation and TypeScript backend build. |
| `npm run build:client` | Passed — TypeScript check and Vite production build. Vite reported bundle-size and dynamic-import warnings. |
| `npm run db:validate` | Passed — Prisma schema is valid. |
| `npm run test:contract` | Blocked — the suite requires a live PostgreSQL/Neon connection; the configured Neon endpoint was unreachable in this environment. |

The repo also includes an optional Bun contract test (`npm run test:contract --prefix Server`). It creates and deletes isolated assessment records in the configured database, so run it only against a disposable test database. A production deployment has not been run as part of this change.

## Assessment submission checklist

- **Screenshots:** seven ordered images linked above from `Client/screenshots/readme/`.
- **Test report:** keep the results in this README current with the actual command output and date.
- **Git history:** make frequent, descriptive commits. For commits that used AI assistance, add the required `Co-authored-by` trailer and verify the assessment's fresh-repository / first-commit date requirement.
- **TDD:** the existing history includes tests-first commits for authentication and event endpoints; keep meaningful test-first work visible in future commits.
- **AI chat history:** put complete, original, unedited exports for every AI session used on this assessment in `prompts/`. Redact secrets and personal data if necessary. Do not submit a summary in place of exports.
- **Submission:** provide a public Git repository link or a verified Git bundle as described in the assessment.

## My AI Usage

I used **OpenAI Codex (ChatGPT)** as an AI coding assistant during this assessment. I used it to inspect the existing frontend and backend, trace authentication and event-creation behavior, update the seed and authorization flow, add a generated event-card graphic fallback, read the assessment PDF, and prepare this documentation and deployment configuration. I reviewed the proposed changes against the existing code and the assessment requirements rather than treating generated output as verified by default.

AI assistance helped me move faster through codebase exploration and documentation, while making it easier to spot inconsistencies such as conflicting admin/demo account setup. I remain responsible for checking the implementation, test results, production configuration, and the accuracy of this reflection. I should be able to explain the choices and tradeoffs in an interview.

The assessment also requires complete AI chat exports. This README does not replace those exports; add the untouched files for every relevant session under [`prompts/`](prompts/) before submission.
