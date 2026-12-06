import { NetlifyDB } from "@netlify/database-dev";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import app from "../server/app";
import { buildMockReveal } from "../server/ai";
import { closeDb, getDb } from "../server/db";
import { buildMockBrief } from "../shared/classify";
import { resolvePeriod } from "../shared/period";
import { DEMO_ROOMS, TEAM_PRESETS, TEAM_TYPES, teamPreset } from "../shared/teams";

let database: NetlifyDB;

beforeAll(async () => {
  process.env.AI_MODE = "mock";
  database = new NetlifyDB({ logger: () => undefined });
  const url = await database.start();
  process.env.NETLIFY_DB_URL = url;
  await database.applyMigrations(path.resolve("netlify/database/migrations"));
});

afterAll(async () => {
  await closeDb();
  await database.stop();
});

async function call(pathname: string, init: RequestInit = {}) {
  const response = await app.request(`http://localhost${pathname}`, init);
  const json = await response.json().catch(() => null);
  return { status: response.status, json };
}

function jsonBody(body: unknown, token?: string): RequestInit {
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  };
}

test("every team preset is complete", () => {
  for (const id of TEAM_TYPES) {
    const preset = TEAM_PRESETS[id];
    expect(preset.id).toBe(id);
    expect(preset.columns.length).toBeGreaterThanOrEqual(3);
    expect(preset.columns.every((column) => column.title && column.placeholder)).toBe(true);
    expect(preset.periods.some((option) => option.kind === "custom")).toBe(true);
    expect(preset.briefAudience.length).toBeGreaterThan(0);
    expect(preset.voice.length).toBeGreaterThan(0);
    expect(preset.problem.length).toBeGreaterThan(0);
    expect(preset.how.length).toBeGreaterThan(0);
    expect(preset.milestoneExamples.length).toBeGreaterThan(0);
  }
  expect(DEMO_ROOMS.clinic.story).toBe("demo-story-willow");
  expect(teamPreset("nope").id).toBe("software");
});

test("mock reveal and the brief use the team's own words", () => {
  const period = resolvePeriod("month");
  if ("error" in period) throw new Error(period.error);
  const voice = teamPreset("restaurant").voice;
  const reveal = buildMockReveal({
    teamName: "North & Rye",
    period,
    voice,
    audience: "Owner",
    notes: [{ id: "n1", column: "What slowed service", body: "The pass died on Saturday.", votes: 2, authorName: null }],
  });
  expect(reveal.story.paragraphs.join(" ")).toContain(voice);
  const brief = buildMockBrief({
    teamName: "North & Rye",
    period,
    audience: "Owner",
    notes: [{ id: "n1", body: "The pass died on Saturday." }],
    themes: [{
      name: "What slowed service",
      summary: "The pass died on Saturday.",
      count: 1,
      noteIds: ["n1"],
      quotes: ["The pass died on Saturday."],
      control: "above",
    }],
  });
  expect(brief.ask.startsWith("Please, Owner,")).toBe(true);
});

test("a restaurant room keeps its type, and a demo view adds nobody", async () => {
  const [before] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM participants`;
  const created = await call("/api/rooms", jsonBody({
    teamName: "North & Rye",
    facilitatorName: "Rosa",
    teamType: "restaurant",
    periodKind: "shift",
  }));
  expect(created.status).toBe(201);
  expect(created.json.board.room.teamType).toBe("restaurant");
  expect(created.json.board.room.anonymousDefault).toBe(true);
  expect(created.json.board.columns.map((column: { title: string }) => column.title)).toEqual(
    teamPreset("restaurant").columns.map((column) => column.title),
  );
  expect(created.json.board.room.period.headerPeriod).toBe("Shift in review");

  const rejected = await call("/api/rooms", jsonBody({
    teamName: "Nope",
    facilitatorName: "Rosa",
    teamType: "spaceship",
    periodKind: "month",
  }));
  expect(rejected.status).toBe(400);

  const wrongPeriod = await call("/api/rooms", jsonBody({
    teamName: "North & Rye",
    facilitatorName: "Rosa",
    teamType: "restaurant",
    periodKind: "sprint",
  }));
  expect(wrongPeriod.status).toBe(400);

  const roomId = created.json.board.room.id as string;
  const token = created.json.participantToken as string;
  const columnId = created.json.board.columns[1].id as string;
  const noted = await call(`/api/rooms/${roomId}/notes`, jsonBody({
    columnId,
    body: "The pass died whenever two steaks landed together, and hiring a third pair of hands is a budget decision.",
    anonymous: true,
  }, token));
  expect(noted.status).toBe(201);
  const voting = await call(`/api/rooms/${roomId}/phase`, jsonBody({ phase: "vote" }, token));
  expect(voting.status).toBe(200);
  const revealed = await call(`/api/rooms/${roomId}/phase`, jsonBody({ phase: "reveal" }, token));
  expect(revealed.status).toBe(200);
  expect(revealed.json.brief.ask).toContain("Please, Owner,");
  expect(JSON.stringify(revealed.json.reveal)).toContain("a restaurant team talking about the shift");

  const demo = await call("/api/demos/clinic");
  expect(demo.status).toBe(200);
  expect(demo.json.room.readOnly).toBe(true);
  expect(demo.json.room.teamName).toBe("Willow Family Clinic");
  expect(demo.json.you.isFacilitator).toBe(false);
  expect(JSON.stringify(demo.json)).not.toContain("demo-participant-clinic");
  const [after] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM participants`;
  expect(after.n).toBe(before.n + 1);
});
