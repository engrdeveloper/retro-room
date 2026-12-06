# Retro Room

A shared retrospective that turns a sprint, a shift, a season, or a year of team notes into a story and three goals.

Your team's year, told by your team. It is for cafés, clinics, shops, hotels, warehouses, salons, construction crews, and dev teams. No account. The facilitator gets a private link, everyone else joins with a name or a QR code on the staff poster, and anonymous notes stay anonymous.

## Kinds of team

Creating a room starts with a team type. Each type sets the columns, the periods that make sense for that work, whether anonymous is on by default, and who the brief is addressed to (owner, head office, clinic management, site manager, general manager, or leadership). Columns stay editable. The same wording is passed to mock mode and to the live model.

| Type | Brief goes to | Anonymous by default |
| --- | --- | --- |
| Software team | Leadership | No |
| Restaurant / café | Owner | Yes |
| Shop / retail | Head office | Yes |
| Clinic / healthcare | Clinic management | Yes |
| Hotel / hospitality | General manager | Yes |
| Warehouse / logistics | Site manager | Yes |
| Salon / beauty | Owner | Yes |
| Construction crew | Site manager | Yes |
| Other | Leadership | No |

The landing page links a view-only demo for each seeded type. Opening a demo does not add a participant. Use cases live at `/use-cases`, with a page per type at `/use-cases/:teamType`.

Seeded rooms, all fictional:

- Harbor & Co. (software): `/demo/software`, `/story/demo-story-harbor2026`, `/brief/demo-brief-harbor2026`
- North & Rye (restaurant): `/demo/restaurant`, `/story/demo-story-northrye`
- Lumen General (retail): `/demo/retail`
- Willow Family Clinic: `/demo/clinic`, `/story/demo-story-willow`
- The Marlowe House (hotel): `/demo/hotel`
- Redline Fulfilment (warehouse): `/demo/warehouse`
- Atelier North (salon): `/demo/salon`
- Field & Pine (construction): `/demo/construction`

The join QR is drawn in the browser. The staff poster is `/poster/:joinToken` and prints with "Scan to share how this period went — anonymous."

## Netlify AI Gateway

Live mode calls `gpt-4.1-mini` through the official OpenAI SDK (`new OpenAI()` with no API key). Netlify injects the gateway credentials at runtime on a deployed site. The model returns structured JSON: themes, a story of the period the team picked, exactly three goals, a timeline, a leadership brief, and goal-coach rewrites. Long fields are clipped to the editor limits instead of discarding the reply. Output is capped at 1800 tokens. A failed parse logs the finish reason and length, never the content. Results are stored in `ai_results`, so opening the same reveal again does not call the model. Each live call is recorded in `ai_usage`. The server skips the call when the room, the caller IP, or the global daily cap (150) is exhausted, and shows a story assembled from the notes instead.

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

## Timeline, leadership brief, and goal coach

After the reveal, notes and milestones sit on a timeline for the period the team chose. Weeks for a sprint or a month, months for a quarter, half, or year. Anonymous notes stay anonymous. The facilitator can move a note. Undated notes are placed from the note text.

Themes are marked "Team can change this" or "Needs a decision above the team". The second kind becomes a one-page leadership brief with anonymized quotes, an ask, a reply date, and a workaround. The facilitator can edit it, set Draft / Sent / Answered / Declined / No reply, and share `/brief/:token`. Easy Agile's State of Team Alignment 2026 found that 29% of retro actions fail because they need changes beyond the team's control ([research](https://www.easyagile.com/blog/agile-predictions-insights-2026-team-collaboration-research)).

Before the three goals are accepted, each one is scored Clear or Vague. A vague goal gets a rewrite as a small experiment: an action, "We'll know it worked when…", and a check date. The team can accept the rewrite, edit it, or keep the original. The story and the Markdown export keep the success signal and the check date. The timeline follows the practice of making sense of a period together ([timeline retrospectives](https://www.incrementone.com/perspectives/timeline-retrospectives-making-sense-together)).

Mock mode builds all three from the real notes. Live mode calls `gpt-4.1-mini` for each, caches the result, and counts it against the same per-room, per-IP, and daily limits.

Demo brief: `/brief/demo-brief-harbor2026`

## Tests

```bash
npm test
npm run test:e2e
```

Vitest covers period copy, phase changes, vote limits, anonymity, timeline buckets, brief anonymity, goal-coach scoring, every team preset, team type persistence, mock wording, view-only demos, the use cases page, and the API against a local database. Playwright runs against `netlify dev`: create a 3-month software room, join, post a dated anonymous note, vote, reveal the timeline and themes, export the brief, and accept a vague-goal rewrite. A second test creates a restaurant room (shift periods, anonymous by default, brief addressed to the owner) and opens the clinic demo story from the landing grid. Neither suite calls the AI Gateway.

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
