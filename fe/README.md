# Frontend

Vite + React (JSX) single-page app with Tailwind CSS v4 and Shadcn/UI, installable as a PWA.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Optional: copy `.env.example` to `.env` and set `VITE_API_URL` if the backend isn't at `http://localhost:3001`.

3. Start the dev server on port 8100:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev`: dev server
- `npm run build` / `npm run preview`: production build into `dist/`, and a local preview of it
- `npm run lint`: ESLint (`eslint.config.js`)

## Layout
- `src/App.jsx`: landing page and Google sign-in; shows the dashboard once signed in
- `src/components/Dashboard.jsx`: loads friends and the user's location, handles add, edit, delete and drag-to-reorder
- `src/components/YouCard.jsx`, `FriendCard.jsx`: time, weather and air-quality cards. `YouCard` holds the time slider.
- `src/utils/timeUtils.js`: time-of-day phases and formatting (Luxon)
- `src/utils/weatherUtils.js`: fetches weather from the backend and caches it in `localStorage` for 60 minutes
- `src/data/cities.json`: the cities users can pick
- `src/lib/auth-client.ts`: Better Auth client

## PWA
`vite-plugin-pwa` (configured in `vite.config.js`) generates the service worker and a web manifest. `public/manifest.json` is also linked from `index.html`, so the app currently has two manifests.

## Adding Shadcn components
```bash
npx shadcn@latest add [component-name]
```
