# Root & Republic

Mobile-first Progressive Web App for practical self-reliance. V0 covers account creation, contact and marketing profile onboarding, the Workshop Dark Field Guides home, a Quick Start Yard Planner, and a 10-remedy Apothecary Guide.

## Stack

- Next.js 15 (App Router, TypeScript)
- Tailwind CSS
- PostgreSQL via `pg`
- Railway-ready Node server (`0.0.0.0` + `$PORT`)

## Local setup

1. Copy environment variables:

```bash
cp .env.example .env
```

2. Set `DATABASE_URL` to a local Postgres database and choose a `SESSION_SECRET`.

3. Install dependencies, migrate, and start the dev server:

```bash
npm install
npm run db:migrate
npm run dev
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local Next.js development server |
| `npm test` | Unit tests for password hashing, session tokens, cookies, route gating, profile validation, initials, navigation, yard measurements, exclusion math, free canvas/block rotation, canvas fit helpers, crop labels, geocoding helpers, apothecary batch scaling, shopping-list aggregation, frost-date estimates, planting-calendar math, guide source tags, and the skippable app tutorial |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npm start` | Run migrations, then start Next.js on `0.0.0.0:$PORT` |
| `npm run db:migrate` | Apply idempotent SQL migrations |

## Railway

This app is intended for Railway GitHub auto-deploy.

1. Create a Railway project from this repository.
2. Add a PostgreSQL plugin so Railway provides `DATABASE_URL`.
3. Set `SESSION_SECRET` to a long random string.
4. Use the default Node start command (`npm start`). On boot, `scripts/migrate.mjs` applies any pending files in `migrations/` and records them in `schema_migrations`.
5. Set the health check path to `/api/health`. The endpoint returns `200 { "ok": true }`.

`SESSION_SECRET` is required in production. Outside production, a development fallback is used when the variable is unset.

## App flows

- `/` — Create Account / Sign In
- `/onboarding` — Contact details and marketing opt-in
- `/home` — Field Guides hub, with a skippable 5-card Quick Tour on first visit and a `?` Tour button beside the profile avatar
- `/planner` — Yard planner with satellite tracing, exclusion zones, a full-screen true-to-scale 2D canvas, and a Planting Calendar / Gantt view
- `/apothecary` — 10-remedy Apothecary Guide
- `/apothecary/[slug]` — Recipe detail with batch scaler, source tags, and Add to Shopping List
- `/apothecary/shopping-list` — Cumulative shopping list with source filters
- `/survival` — Survival Field Guide foraging cards
- `/survival/foraging/[slug]` — Foraging card with naturalist plate, wild photo, lookalikes, and field notes
- `/farming` — Farming Guide grow cards
- `/farming/[slug]` — Grow card with frost-relative planting and Add to Yard Planner
- `/guides` — Redirects to `/home`
- `/profile` — View/edit profile, reopen the App Tour / Tutorial, and sign out, opened from the header avatar

Accounts without a saved profile receive a session-only cookie and a 15-minute signed token. Closing the browser or waiting out that window returns the visitor to `/`. After the profile is saved, the app issues the normal 30-day session cookie. `/onboarding` includes a sign-out link so a visitor can switch accounts.
