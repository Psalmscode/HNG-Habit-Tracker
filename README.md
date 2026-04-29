# Habit Tracker PWA

A mobile-first Progressive Web App for tracking daily habits with streak counting. Built with Next.js App Router, React, TypeScript, and Tailwind CSS. All data persists locally via `localStorage` — no backend required.

---

## Setup

**Requirements:** Node.js 18+

```bash
# Install dependencies
npm install

# Install Playwright browser
npx playwright install chromium
```

---

## Running the App

```bash
# Development server
npm run dev

# Production build + start
npm run build
npm run start
```

Visit `http://localhost:3000`.

---

## Running Tests

```bash
# Unit tests only (with coverage)
npm run test:unit

# Integration / component tests only
npm run test:integration

# End-to-end tests (requires production build + running server)
npm run build
npm run start &
npm run test:e2e

# All tests
npm test
```

A generated coverage report is available in `coverage/index.html`, and the `coverage/` folder is included in the repository so it can be viewed after cloning.

> **Note:** E2E tests require a running production server on port 3000.  
> Integration tests use jsdom and take ~20s to start the environment.

---

## Local Persistence Structure

All data is stored in `localStorage` using three keys:

| Key | Shape | Purpose |
|---|---|---|
| `habit-tracker-users` | `User[]` | All registered accounts (`id`, `email`, `password`, `createdAt`) |
| `habit-tracker-session` | `Session \| null` | Active session (`userId`, `email`). `null` when logged out. |
| `habit-tracker-habits` | `Habit[]` | All habits across all users, filtered by `userId` at runtime. Each habit has a `completions` array of `YYYY-MM-DD` strings. |

The `password` field is stored in plaintext — intentional for this stage which is front-end focused and uses no backend. All reads and writes go through `src/lib/storage.ts`.

---

## PWA Support

Two files in `public/` enable PWA behaviour:

- **`public/manifest.json`** — declares `name`, `short_name`, `start_url`, `display: standalone`, theme/background colours, and 192×512 icons. Linked from `<head>` in `app/layout.tsx`.
- **`public/sw.js`** — a network-first service worker. On the first load it caches the app shell routes (`/`, `/login`, `/signup`, `/dashboard`). Subsequent requests try the network first; on failure they serve from cache. This means the app shell loads offline without a hard crash after the first visit.

The service worker is registered client-side by `src/components/shared/ServiceWorkerRegistrar.tsx` which calls `navigator.serviceWorker.register('/sw.js')` inside a `useEffect`.

---

## Trade-offs and Limitations

- **Plaintext passwords** — authentication is purely local and deterministic. Passwords are stored as-is in `localStorage`. This is intentional per the TRD (front-end only, no external auth service).
- **No token expiry** — sessions persist until explicit logout. There is no refresh or expiry mechanism.
- **Single device** — because everything is in `localStorage`, habits and accounts do not sync across browsers or devices.
- **Daily frequency only** — the `frequency` field on `Habit` is typed as `'daily'` only. Other frequencies are not implemented.
- **No pagination** — all habits for a user are loaded and rendered at once.
- **Static build** — all routes are rendered as static HTML (`○`). The app is fully client-side after hydration.

---

## Test File Map

| File | Behaviour verified |
|---|---|
| `tests/unit/slug.test.ts` | `getHabitSlug` — lowercasing, trimming, space collapsing, stripping special characters |
| `tests/unit/validators.test.ts` | `validateHabitName` — empty rejection, 60-char limit, trimmed return value |
| `tests/unit/streaks.test.ts` | `calculateCurrentStreak` — empty list, today-not-complete, consecutive days, duplicates, broken streaks |
| `tests/unit/habits.test.ts` | `toggleHabitCompletion` — add date, remove date, no mutation, no duplicates |
| `tests/integration/auth-flow.test.tsx` | Signup creates user + session, duplicate email error, login stores session, invalid credentials error |
| `tests/integration/habit-form.test.tsx` | Validation error on empty name, create habit renders card, edit preserves immutable fields, delete requires confirmation, toggle updates streak display |
| `tests/e2e/app.spec.ts` | Full user journeys in a real browser: splash screen, auth redirects, signup, login, habit CRUD, streak update, persistence across reload, logout, offline app shell |
