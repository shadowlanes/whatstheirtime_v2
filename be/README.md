# Backend

Express + TypeScript API with Prisma (PostgreSQL) and Better Auth (Google sign-in).

## Setup

1. Install dependencies (this also generates the Prisma client):
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill it in:

   | Variable | Purpose |
   |---|---|
   | `DATABASE_URL` | PostgreSQL connection string |
   | `PORT` | Port to listen on (default 3001) |
   | `FRONTEND_URL` | Frontend origin, used for CORS and as a trusted auth origin |
   | `BETTER_AUTH_URL` | Public URL of this backend, used for the OAuth callback |
   | `BETTER_AUTH_SECRET` | Secret used to sign sessions |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials |
   | `LOG_LEVEL` | Optional lowest level to log: `debug`, `info` (default), `warn`, `error` |

3. Apply migrations:
   ```bash
   npm run migrate
   ```
   To create a new migration after editing `prisma/schema.prisma`, run `npx prisma migrate dev --name <name>`.

4. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev`: run from source with `tsx`, with readable logs from `pino-pretty`
- `npm run build` / `npm start`: compile to `dist/` and run it
- `npm run migrate`: apply pending migrations (`prisma migrate deploy`)

## Endpoints
All routes are in `src/index.ts`. Routes marked 🔒 need a signed-in session and return 401 otherwise.

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Healthcheck |
| ALL | `/api/auth/*` | Better Auth (sign-in, session, sign-out) |
| GET 🔒 | `/api/friends` | List the user's friends in display order |
| POST 🔒 | `/api/friends` | Add a friend: `name`, `city`, `timezone_id`, `country_code`, optional `email` (used for a Gravatar photo) |
| PUT 🔒 | `/api/friends/:id` | Update a friend |
| PATCH 🔒 | `/api/friends/reorder` | Save the order: an array of `{ id, order_index }` |
| DELETE 🔒 | `/api/friends/:id` | Delete a friend |
| GET 🔒 | `/api/user/location` | Get the user's own city |
| PUT 🔒 | `/api/user/location` | Set the user's city (all fields), or clear it (none) |
| GET | `/api/weather/:city` | Weather and air quality for a known city |

## Weather
`src/lib/weatherService.ts` fetches weather and air quality from Open-Meteo using city coordinates from `src/data/cities.json`, and caches them in the `Weather` table for 60 minutes. `src/lib/cronJobs.ts` refreshes every city in use at the start of each hour.

## Logging
Logs are JSON lines on stdout, written with Pino (`src/lib/logger.ts`), so Dozzle can show and filter them by level. Use `logger`, or `req.log` inside a route, instead of `console`, and pass errors as `err`: `logger.error({ err, city }, "Error storing weather")`.

Each request except the healthcheck is logged once: 5xx as `error`, 4xx as `warn`, the rest as `info`. Headers and query strings are left out because they contain session cookies and OAuth codes. Wrap async routes in `asyncHandler` so that their errors are logged and return a 500.
