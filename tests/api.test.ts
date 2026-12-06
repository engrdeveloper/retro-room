import { NetlifyDB } from "@netlify/database-dev";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import app from "../server/app";
import { closeDb, getDb } from "../server/db";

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

test("health stays on mock AI", async () => {
  const health = await call("/api/health");
  expect(health.status).toBe(200);
  expect(health.json.aiMode).toBe("mock");
});

test("anonymous notes never leak the author, votes stop at 3, and reveal stays mocked", async () => {
  const created = await call("/api/rooms", jsonBody({
    teamName: "Brightline",
    facilitatorName: "Avery",
    periodKind: "quarter",
  }));
  expect(created.status).toBe(201);
  expect(created.json.board.room.period.headerPeriod).toBe("Q4 in review");
  expect(created.json.board.columns.map((column: { title: string }) => column.title)).toEqual([
    "Wins",
    "Pain points",
    "What I learned",
    "Shout-outs",
  ]);
  const roomId = created.json.board.room.id as string;
  const facilitator = created.json.participantToken as string;
  const adminToken = String(created.json.adminPath).split("/").pop();
  const joinToken = String(created.json.joinPath).split("/").pop();

  const joined = await call(`/api/join/${joinToken}`, jsonBody({ displayName: "SecretPersonXYZ" }));
  expect(joined.status).toBe(201);
  const guest = joined.json.participantToken as string;
  expect(JSON.stringify(joined.json.board)).not.toContain(adminToken);
  expect(JSON.stringify(joined.json.board)).not.toContain(facilitator);

  const pain = created.json.board.columns[1].id as string;
  const note = await call(`/api/rooms/${roomId}/notes`, jsonBody({
    columnId: pain,
    body: "The deploy process is painful.",
    anonymous: true,
  }, guest));
  expect(note.status).toBe(201);
  const anonymous = note.json.notes.find((item: { body: string }) => item.body.includes("deploy"));
  expect(anonymous.anonymous).toBe(true);
  expect(anonymous.authorName).toBeUndefined();
  expect(JSON.stringify(anonymous)).not.toContain("SecretPersonXYZ");

  const [author] = await getDb().sql<{ authorId: string }>`
    SELECT author_id AS "authorId" FROM notes WHERE body = ${"The deploy process is painful."}
  `;
  const boardAsFacilitator = await call(`/api/rooms/${roomId}`, { headers: { authorization: `Bearer ${facilitator}` } });
  expect(JSON.stringify(boardAsFacilitator.json)).not.toContain(author?.authorId);
  const hidden = (boardAsFacilitator.json.notes as Array<{ anonymous?: boolean; body: string }>).find((item) => item.anonymous);
    expect(JSON.stringify(hidden)).not.toContain("SecretPersonXYZ");

  const earlyVote = await call(`/api/rooms/${roomId}/votes`, jsonBody({ noteId: anonymous.id }, facilitator));
  expect(earlyVote.status).toBe(409);

  const toVote = await call(`/api/rooms/${roomId}/phase`, jsonBody({ phase: "vote" }, facilitator));
  expect(toVote.status).toBe(200);
  const lateNote = await call(`/api/rooms/${roomId}/notes`, jsonBody({
    columnId: pain,
    body: "Too late",
    anonymous: false,
  }, facilitator));
  expect(lateNote.status).toBe(409);

  for (let index = 0; index < 3; index += 1) {
    const vote = await call(`/api/rooms/${roomId}/votes`, jsonBody({ noteId: anonymous.id }, facilitator));
    expect(vote.status).toBe(201);
  }
  const fourth = await call(`/api/rooms/${roomId}/votes`, jsonBody({ noteId: anonymous.id }, facilitator));
  expect(fourth.status).toBe(409);
  expect(fourth.json.code).toBe("VOTE_LIMIT");

  const revealed = await call(`/api/rooms/${roomId}/phase`, jsonBody({ phase: "reveal" }, facilitator));
  expect(revealed.status).toBe(200);
  expect(revealed.json.reveal.source).toBe("mock");
  expect(revealed.json.reveal.payload.goals).toHaveLength(3);
  expect(revealed.json.timeline.length).toBeGreaterThan(0);
  expect(JSON.stringify(revealed.json.brief)).not.toContain("SecretPersonXYZ");
  expect(JSON.stringify(revealed.json.brief)).not.toContain(author?.authorId);
  const briefPage = await call(String(revealed.json.brief.path).replace("/brief/", "/api/brief/"));
  expect(briefPage.status).toBe(200);
  expect(JSON.stringify(briefPage.json)).not.toContain("SecretPersonXYZ");
  expect(JSON.stringify(briefPage.json)).not.toContain(author?.authorId);
  expect(JSON.stringify(revealed.json.reveal)).toContain("deploy process");
  expect(JSON.stringify(revealed.json.reveal)).not.toContain("SecretPersonXYZ");
  expect(revealed.json.aiMode).toBe("mock");

  const again = await call(`/api/rooms/${roomId}/reveal/regenerate`, { method: "POST", headers: { authorization: `Bearer ${facilitator}` } });
  expect(again.status).toBe(200);
  expect(again.json.reveal.generation).toBe(2);
  const third = await call(`/api/rooms/${roomId}/reveal/regenerate`, { method: "POST", headers: { authorization: `Bearer ${facilitator}` } });
  expect(third.status).toBe(409);

  const story = await call(`/api/story/${created.json.storyPath.split("/").pop()}`);
  expect(story.status).toBe(200);
  expect(JSON.stringify(story.json)).not.toContain(author?.authorId);
  expect(JSON.stringify(story.json.reveal)).not.toContain("SecretPersonXYZ");
});

test("the seeded demo story is public and does not name anonymous authors", async () => {
  const story = await call("/api/story/demo-story-harbor2026");
  expect(story.status).toBe(200);
  expect(story.json.teamName).toBe("Harbor & Co.");
  expect(story.json.period.headerPeriod).toBe("2026 in review");
  expect(story.json.reveal.payload.goals).toHaveLength(3);
  const [riley] = await getDb().sql<{ id: string }>`
    SELECT id FROM participants WHERE display_name = ${"Riley Quinn"}
  `;
  expect(JSON.stringify(story.json)).not.toContain(riley?.id);
  expect(JSON.stringify(story.json)).not.toContain("demo-admin-harbor2026");
  expect(JSON.stringify(story.json)).not.toContain("demo-participant-riley");
  for (const note of story.json.notes as Array<{ anonymous: boolean; body: string }>) {
    if (note.anonymous) {
      expect(JSON.stringify(note)).not.toContain("Riley");
      expect(note).not.toHaveProperty("authorName");
    }
  }
  expect(JSON.stringify(story.json.reveal)).not.toContain("Riley");
  expect(story.json.reveal.payload.story.headline).toContain("Harbor");
});

test("a full year room asks for goals for the next year", async () => {
  const created = await call("/api/rooms", jsonBody({
    teamName: "Northwind",
    facilitatorName: "Mina",
    periodKind: "year",
  }));
  expect(created.json.board.room.period).toMatchObject({
    storyTitle: "2026 story",
    goalsHeading: "Goals for 2027",
    headerPeriod: "2026 in review",
  });
});

test("the global AI cap returns a fallback and does not record another live call", async () => {
  await database.query(`INSERT INTO ai_usage (ip_hash) SELECT 'cap-test' FROM generate_series(1, 150)`);
  process.env.AI_MODE = "live";
  try {
    const created = await call("/api/rooms", jsonBody({
      teamName: "Capped",
      facilitatorName: "Ned",
      periodKind: "sprint",
    }));
    const roomId = created.json.board.room.id as string;
    const token = created.json.participantToken as string;
    await call(`/api/rooms/${roomId}/phase`, jsonBody({ phase: "vote" }, token));
    const revealed = await call(`/api/rooms/${roomId}/phase`, jsonBody({ phase: "reveal" }, token));
    expect(revealed.json.reveal.source).toBe("fallback");
    expect(revealed.json.reveal.message).toContain("AI limit");
    const [count] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM ai_usage`;
    expect(Number(count?.n)).toBe(150);
  } finally {
    process.env.AI_MODE = "mock";
  }
});
