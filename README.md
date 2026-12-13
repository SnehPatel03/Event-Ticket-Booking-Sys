# Ticket Booking System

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
