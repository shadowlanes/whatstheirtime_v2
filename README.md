# what's their time

Track the local time, weather and air quality of friends around the world. Add friends by city, drag to reorder them, and scrub a time slider to see what time it will be for everyone.

The app is a web app and installable PWA. The earlier Expo and Capacitor mobile apps have been removed.

## Stack
- **Backend (`be/`)**: Express, TypeScript, Prisma (PostgreSQL), Better Auth with Google sign-in. Weather and air quality come from Open-Meteo and are cached in the database, with an hourly refresh job.
- **Frontend (`fe/`)**: Vite, React (JSX), Tailwind CSS v4, Shadcn/UI, `vite-plugin-pwa`.

## Local development

### Prerequisites
- Node.js (v20+)
- A running PostgreSQL instance
- Google OAuth credentials from Google Cloud Console, with `http://localhost:3001/api/auth/callback/google` as an authorized redirect URI

### Setup
1. **Backend**: in `be/`, copy `.env.example` to `.env` and fill it in. Then run `npm install`, `npm run migrate`, and `npm run dev`. It serves on port 3001.
2. **Frontend**: in `fe/`, run `npm install` and `npm run dev`. It serves on port 8100. Copy `.env.example` to `.env` only if the backend isn't at `http://localhost:3001`.

See `be/README.md` and `fe/README.md` for details.

### Checks
- `fe/`: `npm run lint` and `npm run build`
- `be/`: `npm run build` (TypeScript)
- Both: `npx knip` reports unused files, exports and dependencies

## Deployment
Production is deployed with Coolify, which watches `main`: merging to `main` deploys to production, and Prisma migrations run automatically on each deploy. Pull requests also get a Cloudflare Pages preview check for the frontend.
