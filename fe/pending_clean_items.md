# Pending clean-up items

Dependency trims identified after the Railway restyle (PR #5). Not scheduled yet.
Do each one on its own branch, and run `npx knip` first to confirm exactly what goes.

Done so far: `flag-icons` removed (country codes shown instead).

## 1. Replace luxon with `Intl`

- **Where:** only `src/utils/timeUtils.js` imports `luxon`. It uses `DateTime.now().setZone(tz).plus({ minutes })`, `.hour` and `.toFormat('h:mm a')`.
- **Replacement:** compute the shifted instant with `Date` math, then read the hour and format the time with `Intl.DateTimeFormat(..., { timeZone, hour: 'numeric', minute: '2-digit' })` (`formatToParts` for the hour).
- **Gain:** drops about 70 kB of minified JS.
- **Watch for:** the time-shift slider (offsets that cross midnight or a DST change) and the AM/PM split used by `FriendCard` and `YouCard`.

## 2. Replace the shadcn `Button` and `Label` wrappers with plain elements

- **Button** (`src/components/ui/button.jsx`) uses `class-variance-authority` and `@radix-ui/react-slot`. Nothing passes `asChild`, so `Slot` is unused. Swap for a plain `<button>` with a small variant-to-class map.
- **Label** (`src/components/ui/label.jsx`) is a Radix wrapper around `<label>`. Use `<label>` directly.
- **Dependencies that could go:** `class-variance-authority`, `@radix-ui/react-slot`, `@radix-ui/react-label`.
- **Side effect:** also clears the existing `react-refresh/only-export-components` lint error in `button.jsx`.
- **Optional, larger:** `Dialog` (Radix) could become the native `<dialog>` element. It's the one shadcn piece doing real work (focus trap, Esc, scroll lock), so only do this if it's tested carefully.

## 3. Swap React for Preact (optional)

- **How:** alias `react`, `react-dom` to `preact/compat` in `vite.config.js`. No component changes expected.
- **Gain:** React + ReactDOM (about 45 kB gzipped) become under 10 kB.
- **Check:** `@dnd-kit`, `@radix-ui/react-dialog` and `better-auth/react` all work under `preact/compat`, especially drag-to-reorder on touch.
