import { getContext } from "@netlify/server";
import { Hono } from "hono";
import { resolveAiMode } from "./ai.ts";
import {
  acceptGoals,
  addColumn,
  addMilestone,
  addNote,
  advancePhase,
  applyTemplate,
  boardForToken,
  castVote,
  clientIpHash,
  chooseRewrite,
  createRoom,
  deleteColumn,
  deleteNote,
  getDemo,
  getStory,
  listDemos,
  moveNote,
  joinPreview,
  joinRoom,
  openAdmin,
  publicDemoBoard,
  readBrief,
  regenerate,
  removeVote,
  renameColumn,
  setBriefStatus,
  setVotesPerPerson,
  updateBrief,
  updateGoals,
} from "./data.ts";
import { HttpError } from "./errors.ts";

const app = new Hono();

app.use("*", async (c, next) => {
  await next();
  c.header("cache-control", "no-store");
});

app.onError((error, c) => {
  if (error instanceof HttpError) {
    return c.json({ error: error.message, code: error.code }, error.status);
  }
  console.error(error);
  return c.json({ error: "Something went wrong.", code: "INTERNAL" }, 500);
});

function requestIp(req: Request): string {
  try {
    const ip = getContext().ip;
    if (ip) return ip;
  } catch {
    // getContext throws outside a Netlify request, including unit tests.
  }
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  return "local";
}

function bearer(req: Request): string {
  const header = req.headers.get("authorization") ?? "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > 50_000) throw new HttpError(413, "That request is too large.", "TOO_LARGE");
  const text = await req.text();
  if (text.length > 50_000) throw new HttpError(413, "That request is too large.", "TOO_LARGE");
  if (!text) return {};
  try {
    const value = JSON.parse(text) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new HttpError(400, "Send a JSON object.", "BAD_JSON");
    }
    return value as Record<string, unknown>;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "Send valid JSON.", "BAD_JSON");
  }
}

app.get("/api/health", (c) => c.json({ ok: true, aiMode: resolveAiMode() }));

app.get("/api/demo", async (c) => c.json(await getDemo()));
app.get("/api/demos", async (c) => c.json(await listDemos()));
app.get("/api/demos/:type", async (c) => c.json(await publicDemoBoard(c.req.param("type"))));

app.post("/api/rooms", async (c) => {
  const body = await readJson(c.req.raw);
  const created = await createRoom({
    teamName: body.teamName,
    facilitatorName: body.facilitatorName,
    periodKind: body.periodKind,
    teamType: body.teamType,
    start: body.start,
    end: body.end,
    ipHash: clientIpHash(requestIp(c.req.raw)),
  });
  return c.json(created, 201);
});

app.get("/api/join/:token", async (c) => c.json(await joinPreview(c.req.param("token"))));

app.post("/api/join/:token", async (c) => {
  const body = await readJson(c.req.raw);
  const joined = await joinRoom(c.req.param("token"), body.displayName, clientIpHash(requestIp(c.req.raw)));
  return c.json(joined, 201);
});

app.get("/api/admin/:token", async (c) => c.json(await openAdmin(c.req.param("token"))));

app.get("/api/story/:token", async (c) => c.json(await getStory(c.req.param("token"))));

app.get("/api/brief/:token", async (c) => c.json(await readBrief(c.req.param("token"))));

app.get("/api/rooms/:id", async (c) => {
  return c.json(await boardForToken(c.req.param("id"), bearer(c.req.raw)));
});

app.post("/api/rooms/:id/notes", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await addNote(c.req.param("id"), bearer(c.req.raw), body, clientIpHash(requestIp(c.req.raw))), 201);
});

app.patch("/api/rooms/:id/notes/:noteId/when", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await moveNote(c.req.param("id"), bearer(c.req.raw), c.req.param("noteId"), body.when));
});

app.delete("/api/rooms/:id/notes/:noteId", async (c) => {
  return c.json(await deleteNote(c.req.param("id"), bearer(c.req.raw), c.req.param("noteId")));
});

app.post("/api/rooms/:id/columns", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await addColumn(c.req.param("id"), bearer(c.req.raw), body.title), 201);
});

app.patch("/api/rooms/:id/columns/:columnId", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await renameColumn(c.req.param("id"), bearer(c.req.raw), c.req.param("columnId"), body.title));
});

app.delete("/api/rooms/:id/columns/:columnId", async (c) => {
  return c.json(await deleteColumn(c.req.param("id"), bearer(c.req.raw), c.req.param("columnId")));
});

app.post("/api/rooms/:id/template", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await applyTemplate(c.req.param("id"), bearer(c.req.raw), body.template));
});

app.patch("/api/rooms/:id/settings", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await setVotesPerPerson(c.req.param("id"), bearer(c.req.raw), body.votesPerPerson));
});

app.post("/api/rooms/:id/phase", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await advancePhase(c.req.param("id"), bearer(c.req.raw), body.phase, clientIpHash(requestIp(c.req.raw))));
});

app.post("/api/rooms/:id/reveal/regenerate", async (c) => {
  return c.json(await regenerate(c.req.param("id"), bearer(c.req.raw), clientIpHash(requestIp(c.req.raw))));
});

app.put("/api/rooms/:id/goals", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await updateGoals(c.req.param("id"), bearer(c.req.raw), body.goals));
});

app.post("/api/rooms/:id/goals/coach", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await chooseRewrite(c.req.param("id"), bearer(c.req.raw), body.index, body.choice, body.experiment));
});

app.post("/api/rooms/:id/goals/accept", async (c) => {
  return c.json(await acceptGoals(c.req.param("id"), bearer(c.req.raw)));
});

app.post("/api/rooms/:id/milestones", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await addMilestone(c.req.param("id"), bearer(c.req.raw), body.title, body.when), 201);
});

app.put("/api/rooms/:id/brief", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await updateBrief(c.req.param("id"), bearer(c.req.raw), body));
});

app.post("/api/rooms/:id/brief/status", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await setBriefStatus(c.req.param("id"), bearer(c.req.raw), body.status));
});

app.post("/api/rooms/:id/votes", async (c) => {
  const body = await readJson(c.req.raw);
  return c.json(await castVote(c.req.param("id"), bearer(c.req.raw), body.noteId), 201);
});

app.delete("/api/rooms/:id/votes/:voteId", async (c) => {
  return c.json(await removeVote(c.req.param("id"), bearer(c.req.raw), c.req.param("voteId")));
});

app.all("/api/*", () => {
  throw new HttpError(404, "Not found.", "NOT_FOUND");
});

export default app;
