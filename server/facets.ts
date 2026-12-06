import { randomUUID } from "node:crypto";
import { buildMockBrief, themeControl, type BriefDraft } from "../shared/classify.ts";
import { acceptRewrite, coachGoals, keepOriginal } from "../shared/coach.ts";
import { mockBrief, mockTimeline, parseBriefModel, parseCoachModel, parseTimelineModel } from "../shared/facet-parse.ts";
import { bucketByKey, bucketForDate, summarizeSegment, timelineBuckets } from "../shared/timeline.ts";
import type { Goal, Milestone, PeriodCopy, PublicBrief, Theme, TimelineColumn } from "../shared/types.ts";
import { budgetDecision, loadAiCounts, recordAiUse, resolveAiMode } from "./ai.ts";
import { getDb } from "./db.ts";
import { LIMITS } from "../shared/limits.ts";
import { newToken } from "./tokens.ts";

type Placement = { noteId: string; bucketKey: string; origin: "author" | "ai" | "facilitator" };
type DatedNote = { id: string; body: string; anonymous: boolean; authorName: string | null; occurredOn: string | null };

function dateOnly(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value));
  return match?.[1] ?? null;
}

function logShape(kind: string, finish: string, length: number): void {
  console.error(`Model returned an unexpected shape for ${kind} (finish_reason=${finish}, ${length} chars).`);
}

async function askModel(name: string, schema: Record<string, unknown>, system: string, user: string): Promise<unknown> {
  if (resolveAiMode() !== "live") throw new Error("mock");
  if (process.env.VITEST || process.env.PLAYWRIGHT_TEST === "1") {
    throw new Error("Refusing to call the AI Gateway from tests.");
  }
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI();
  const completion = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    temperature: 0.3,
    max_tokens: LIMITS.maxOutputTokens,
    response_format: {
      type: "json_schema",
      json_schema: { name, strict: false, schema },
    },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const text = completion.choices[0]?.message?.content ?? "";
  try {
    return JSON.parse(text);
  } catch {
    logShape(name, completion.choices[0]?.finish_reason ?? "unknown", text.length);
    throw new Error(`Model returned an unexpected shape (finish_reason=${completion.choices[0]?.finish_reason ?? "unknown"}, ${text.length} chars).`);
  }
}

async function liveOrMock<T>(roomId: string, ipHash: string, run: () => Promise<T>, fallback: () => T): Promise<T> {
  if (resolveAiMode() !== "live") return fallback();
  const decision = budgetDecision(await loadAiCounts(roomId, ipHash));
  if (!decision.ok) return fallback();
  await recordAiUse(roomId, ipHash);
  try {
    return await run();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "AI facet failed");
    return fallback();
  }
}

export async function persistFacets(input: {
  roomId: string;
  ipHash: string;
  period: PeriodCopy;
  teamName: string;
  themes: Theme[];
  notes: { id: string; body: string; occurredOn: string | null }[];
  goals: Goal[];
  audience?: string;
}): Promise<void> {
  const buckets = timelineBuckets(input.period);
  const milestones = await getDb().sql<{ title: string; occurredOn: unknown }>`
    SELECT title, occurred_on AS "occurredOn" FROM milestones WHERE room_id = ${input.roomId}
  `;
  const milestoneBuckets = milestones.flatMap((item) => {
    const iso = item.occurredOn instanceof Date
      ? `${item.occurredOn.getFullYear()}-${String(item.occurredOn.getMonth() + 1).padStart(2, "0")}-${String(item.occurredOn.getDate()).padStart(2, "0")}`
      : String(item.occurredOn).slice(0, 10);
    const bucket = bucketForDate(buckets, iso);
    return bucket ? [{ title: item.title, bucketKey: bucket.key }] : [];
  });
  const undated = input.notes.filter((note) => !note.occurredOn);
  const timelineInput = { buckets, notes: undated.map((note) => ({ id: note.id, body: note.body })), milestones: milestoneBuckets };
  const timeline = await liveOrMock(
    input.roomId,
    input.ipHash,
    async () => parseTimelineModel(await askModel(
      "retro_timeline",
      { type: "object", additionalProperties: true, properties: {
        placements: { type: "array" },
        summaries: { type: "array" },
      } },
      `Place undated retro notes onto these time buckets and write one short line per bucket. Use only the bucket keys given. Never invent authors. Keep each summary under 160 characters. ${input.period.storyTitle}.`,
      JSON.stringify({ buckets: buckets.map((bucket) => ({ key: bucket.key, label: bucket.label })), notes: timelineInput.notes, milestones: milestoneBuckets }),
    ), timelineInput),
    () => mockTimeline(timelineInput),
  );
  for (const place of timeline.placements) {
    await getDb().sql`
      INSERT INTO note_placements (note_id, room_id, bucket_key, origin)
      VALUES (${place.noteId}, ${input.roomId}, ${place.bucketKey}, 'ai')
      ON CONFLICT (note_id) DO UPDATE SET bucket_key = EXCLUDED.bucket_key
      WHERE note_placements.origin = 'ai'
    `;
  }
  for (const summary of timeline.summaries) {
    await getDb().sql`
      INSERT INTO timeline_segments (room_id, bucket_key, summary)
      VALUES (${input.roomId}, ${summary.bucketKey}, ${summary.summary})
      ON CONFLICT (room_id, bucket_key) DO UPDATE SET summary = EXCLUDED.summary
    `;
  }

  const fallbackBrief = buildMockBrief({
    teamName: input.teamName,
    period: input.period,
    themes: input.themes,
    notes: input.notes.map((note) => ({ id: note.id, body: note.body })),
    audience: input.audience,
  });
  const above = input.themes.filter((theme) => themeControl(theme) === "above").map((theme) => ({
    name: theme.name,
    quotes: theme.quotes,
  }));
  const brief = await liveOrMock(
    input.roomId,
    input.ipHash,
    async () => parseBriefModel(await askModel(
      "retro_brief",
      { type: "object", additionalProperties: true, properties: {
        title: { type: "string" },
        evidence: { type: "array", items: { type: "string" } },
        impact: { type: "string" },
        alreadyTried: { type: "string" },
        ask: { type: "string" },
        replyBy: { type: "string" },
        workaround: { type: "string" },
      } },
      `Write a one-page brief for the ${input.audience || "Leadership"}. Evidence must be quotes from the notes only. Never include author names. Address the ask to the ${input.audience || "Leadership"}. Keep title under 80 characters, evidence items under 180, and the other fields under 300.`,
      JSON.stringify({ team: input.teamName, period: input.period.storyTitle, themes: above, replyBy: fallbackBrief.replyBy }),
    ), fallbackBrief),
    () => mockBrief({
      teamName: input.teamName,
      period: input.period,
      themes: input.themes,
      notes: input.notes.map((note) => ({ id: note.id, body: note.body })),
      audience: input.audience,
    }),
  );
  await upsertBrief(input.roomId, brief);

  const coached = await liveOrMock(
    input.roomId,
    input.ipHash,
    async () => parseCoachModel(await askModel(
      "retro_coach",
      { type: "object", additionalProperties: true, properties: { goals: { type: "array" } } },
      "Score each goal clear or vague. For a vague goal, rewrite it as a two-week experiment with action, successSignal starting with We'll know it worked when, and checkDate YYYY-MM-DD. Keep the first 3 goals. Action under 80 characters.",
      JSON.stringify({ goals: input.goals.map((goal) => ({ title: goal.title, detail: goal.detail, metric: goal.metric })), periodEnd: input.period.end }),
    ), input.goals, input.period),
    () => coachGoals(input.goals, input.period),
  );
  await getDb().sql`
    UPDATE rooms SET goals = ${JSON.stringify(coached)}::jsonb, updated_at = now()
    WHERE id = ${input.roomId} AND goals_accepted = false
  `;
}

async function upsertBrief(roomId: string, brief: BriefDraft): Promise<void> {
  const [existing] = await getDb().sql<{ status: string }>`
    SELECT status FROM leadership_briefs WHERE room_id = ${roomId}
  `;
  if (existing && existing.status !== "draft") return;
  const evidence = JSON.stringify(brief.evidence);
  if (!existing) {
    await getDb().sql`
      INSERT INTO leadership_briefs (id, room_id, brief_token, title, evidence, impact, already_tried, ask, reply_by, workaround, status)
      VALUES (${randomUUID()}, ${roomId}, ${newToken()}, ${brief.title}, ${evidence}::jsonb, ${brief.impact}, ${brief.alreadyTried}, ${brief.ask}, ${brief.replyBy}, ${brief.workaround}, 'draft')
    `;
    return;
  }
  await getDb().sql`
    UPDATE leadership_briefs
    SET title = ${brief.title}, evidence = ${evidence}::jsonb, impact = ${brief.impact},
        already_tried = ${brief.alreadyTried}, ask = ${brief.ask}, reply_by = ${brief.replyBy},
        workaround = ${brief.workaround}, updated_at = now()
    WHERE room_id = ${roomId} AND status = 'draft'
  `;
}

export function assembleTimeline(input: {
  period: PeriodCopy;
  notes: DatedNote[];
  placements: Placement[];
  summaries: { bucketKey: string; summary: string }[];
  milestones: { id: string; title: string; occurredOn: string }[];
}): { timeline: TimelineColumn[]; milestones: Milestone[]; whenById: Map<string, { key: string; label: string }> } {
  const buckets = timelineBuckets(input.period);
  const placement = new Map(input.placements.map((item) => [item.noteId, item]));
  const whenById = new Map<string, { key: string; label: string }>();
  const notesByBucket = new Map<string, TimelineColumn["notes"]>();
  for (const note of input.notes) {
    const placed = placement.get(note.id);
    const fromDate = note.occurredOn ? bucketForDate(buckets, note.occurredOn) : null;
    const bucket = fromDate ?? (placed ? bucketByKey(buckets, placed.bucketKey) : null);
    if (!bucket) continue;
    const origin = placed?.origin === "facilitator" ? "facilitator" : fromDate ? "author" : "ai";
    whenById.set(note.id, { key: bucket.key, label: bucket.label });
    const list = notesByBucket.get(bucket.key) ?? [];
    list.push({
      id: note.id,
      body: note.body,
      anonymous: note.anonymous,
      origin,
      ...(note.anonymous ? {} : { authorName: note.authorName ?? "Someone" }),
    });
    notesByBucket.set(bucket.key, list);
  }
  const milestones: Milestone[] = [];
  const milestonesByBucket = new Map<string, Milestone[]>();
  for (const item of input.milestones) {
    const bucket = bucketForDate(buckets, item.occurredOn);
    if (!bucket) continue;
    const milestone = { id: item.id, title: item.title, whenKey: bucket.key, whenLabel: bucket.label };
    milestones.push(milestone);
    const list = milestonesByBucket.get(bucket.key) ?? [];
    list.push(milestone);
    milestonesByBucket.set(bucket.key, list);
  }
  const summaryByKey = new Map(input.summaries.map((item) => [item.bucketKey, item.summary]));
  const timeline = buckets.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    start: bucket.start,
    end: bucket.end,
    summary: summaryByKey.get(bucket.key) ?? summarizeSegment(bucket.label, notesByBucket.get(bucket.key) ?? [], milestonesByBucket.get(bucket.key) ?? []),
    notes: notesByBucket.get(bucket.key) ?? [],
    milestones: milestonesByBucket.get(bucket.key) ?? [],
  }));
  return { timeline, milestones, whenById };
}

export async function loadFacets(roomId: string, period: PeriodCopy, notes: DatedNote[]): Promise<{
  timeline: TimelineColumn[];
  milestones: Milestone[];
  whenById: Map<string, { key: string; label: string }>;
  brief: PublicBrief | null;
}> {
  const db = getDb();
  const placements = await db.sql<Placement>`
    SELECT note_id AS "noteId", bucket_key AS "bucketKey", origin FROM note_placements WHERE room_id = ${roomId}
  `;
  const summaries = await db.sql<{ bucketKey: string; summary: string }>`
    SELECT bucket_key AS "bucketKey", summary FROM timeline_segments WHERE room_id = ${roomId}
  `;
  const milestoneRows = await db.sql<{ id: string; title: string; occurredOn: unknown }>`
    SELECT id, title, occurred_on AS "occurredOn" FROM milestones WHERE room_id = ${roomId} ORDER BY occurred_on ASC
  `;
  const assembled = assembleTimeline({
    period,
    notes,
    placements,
    summaries,
    milestones: milestoneRows.map((row) => ({
      id: row.id,
      title: row.title,
      occurredOn: row.occurredOn instanceof Date
        ? `${row.occurredOn.getFullYear()}-${String(row.occurredOn.getMonth() + 1).padStart(2, "0")}-${String(row.occurredOn.getDate()).padStart(2, "0")}`
        : String(row.occurredOn).slice(0, 10),
    })),
  });
  const [briefRow] = await db.sql<{
    token: string;
    title: string;
    evidence: unknown;
    impact: string;
    alreadyTried: string;
    ask: string;
    replyBy: unknown;
    workaround: string | null;
    status: PublicBrief["status"];
  }>`
    SELECT brief_token AS token, title, evidence, impact, already_tried AS "alreadyTried", ask,
           reply_by AS "replyBy", workaround, status
    FROM leadership_briefs WHERE room_id = ${roomId}
  `;
  const evidence = Array.isArray(briefRow?.evidence)
    ? briefRow.evidence.filter((item): item is string => typeof item === "string")
    : typeof briefRow?.evidence === "string"
      ? JSON.parse(briefRow.evidence) as string[]
      : [];
  return {
    timeline: assembled.timeline,
    milestones: assembled.milestones,
    whenById: assembled.whenById,
    brief: briefRow ? {
      title: briefRow.title,
      evidence,
      impact: briefRow.impact,
      alreadyTried: briefRow.alreadyTried,
      ask: briefRow.ask,
      replyBy: dateOnly(briefRow.replyBy),
      workaround: briefRow.workaround,
      status: briefRow.status,
      path: `/brief/${briefRow.token}`,
    } : null,
  };
}

export async function publicBrief(token: string): Promise<{
  teamName: string;
  periodLabel: string;
  teamType: string;
  brief: PublicBrief;
} | null> {
  const [row] = await getDb().sql<{
    teamName: string;
    teamType: string;
    periodKind: PeriodCopy["kind"];
    periodStart: unknown;
    periodEnd: unknown;
    title: string;
    evidence: unknown;
    impact: string;
    alreadyTried: string;
    ask: string;
    replyBy: unknown;
    workaround: string | null;
    status: PublicBrief["status"];
    token: string;
  }>`
    SELECT r.team_name AS "teamName", r.team_type AS "teamType", r.period_kind AS "periodKind", r.period_start AS "periodStart", r.period_end AS "periodEnd",
           b.title, b.evidence, b.impact, b.already_tried AS "alreadyTried", b.ask, b.reply_by AS "replyBy",
           b.workaround, b.status, b.brief_token AS token
    FROM leadership_briefs b JOIN rooms r ON r.id = b.room_id
    WHERE b.brief_token = ${token}
  `;
  if (!row) return null;
  const evidence = Array.isArray(row.evidence) ? row.evidence.filter((item): item is string => typeof item === "string") : [];
  return {
    teamName: row.teamName,
    teamType: row.teamType || "software",
    periodLabel: `${dateOnly(row.periodStart) ?? ""} – ${dateOnly(row.periodEnd) ?? ""}`,
    brief: {
      title: row.title,
      evidence,
      impact: row.impact,
      alreadyTried: row.alreadyTried,
      ask: row.ask,
      replyBy: dateOnly(row.replyBy),
      workaround: row.workaround,
      status: row.status,
      path: `/brief/${row.token}`,
    },
  };
}

export { acceptRewrite, keepOriginal };
