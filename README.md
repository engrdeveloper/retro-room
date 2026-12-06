# Retro Room

A shared retrospective that turns a sprint, a quarter, or a year of team notes into a story and three goals.

Your team's year, told by your team. No account. The facilitator gets a private link, everyone else joins with a name, and anonymous notes stay anonymous.

## Netlify AI Gateway

Live mode calls `gpt-4.1-mini` through the official OpenAI SDK (`new OpenAI()` with no API key). Netlify injects the gateway credentials at runtime on a deployed site. The model returns structured JSON: themes, a story of the period the team picked, and exactly three goals. Results are stored in `ai_results`, so opening the same reveal again does not call the model. Each live call is recorded in `ai_usage`. The server skips the call when the room, the caller IP, or the global daily cap (150) is exhausted, and shows a story assembled from the notes instead.

`AI_MODE=mock|live`. When the variable is unset, the app uses mock mode. Mock mode is the default in local dev and in tests. It returns deterministic JSON built from the room's real notes, waits briefly so the reveal animation can play, and never calls the gateway. A small "Demo AI" badge appears only in mock mode. Tests refuse to construct a live gateway call even if `AI_MODE` is flipped.

To opt into the gateway after deploy:

```bash
netlify env:set AI_MODE live
```

Then redeploy. The gateway itself becomes active after the first production deploy on a credit-based plan.

## Netlify Database

Rooms, participants, columns, notes, votes, AI results, and the AI usage counter live in Netlify Database. The server uses `getDatabase()` from `@netlify/database` and `db.sql` tagged templates. It reads `NETLIFY_DB_URL`. Schema and the fictional Harbor & Co. demo room are SQL migrations in `netlify/database/migrations`. Netlify applies them on deploy. Locally:

```bash
netlify database migrations apply
```

Run that before `netlify dev` the first time, and again after adding a migration. Do not use `@netlify/neon`, `NETLIFY_DATABASE_URL`, or `drizzle-kit push`.

## Run locally

Node.js 24 and npm.

```bash
npm install
npx playwright install chromium
netlify database migrations apply
AI_MODE=mock netlify dev
```

The app is at http://localhost:8888. `netlify dev` is required because the Vite plugin does not run Netlify Server.

Try the demo room from the landing page, or open it directly:

- Join: `/join/demo-join-harbor2026`
- Story: `/story/demo-story-harbor2026`
- Facilitator (private on a real room; public here because the notes are fictional): `/admin/demo-admin-harbor2026`

## Tests

```bash
npm test
npm run test:e2e
```

Vitest covers period copy, phase changes, vote limits, anonymity, and the API against a local database. Playwright runs two browsers against `netlify dev`: create a 3-month room, join, post an anonymous note, vote, reveal with mock AI, and open the story. Neither suite calls the AI Gateway.

## Deploy

Do this yourself. Nothing in the repo is a secret. `NETLIFY_AUTH_TOKEN` stays in your environment.

```bash
export NETLIFY_AUTH_TOKEN=your-token
npm install
netlify sites:create --name retro-room
netlify deploy --build --prod
```

`sites:create` links the directory. The build uses Node 24 (`NODE_VERSION` in `netlify.toml`), publishes `dist`, and applies database migrations before the deploy goes live.

If the first production deploy fails with `401 Access Denied` on `createSiteDatabase`, run a preview deploy first and then production:

```bash
netlify deploy --build
netlify deploy --build --prod
```

Set `AI_MODE=live` only when you want the gateway. Leave it unset to keep the free mock writer.
