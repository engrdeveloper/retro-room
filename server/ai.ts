import { createHash } from "node:crypto";
import { notesForModel } from "../shared/anonymity.ts";
import { normalizeGoals } from "../shared/goals.ts";
import { LIMITS } from "../shared/limits.ts";
import { classifyTheme } from "../shared/classify.ts";
import { clip, quote } from "../shared/text.ts";
import type { AiMode, AiSource, Goal, ModelNote, NoteRecord, PeriodCopy, RevealPayload, Theme } from "../shared/types.ts";
import { envVar, getDb } from "./db.ts";

export const MOCK_DELAY_MS = LIMITS.mockDelayMs;

export type RevealInput = {
  teamName: string;
  period: PeriodCopy;
  notes: ModelNote[];
  voice?: string;
  audience?: string;
};

export type StoredReveal = {
  source: AiSource;
  message: string | null;
  payload: RevealPayload;
  model: string | null;
};

const GLOBAL_CAP_MESSAGE =
  "Today's AI limit has been reached. Here's a story assembled from your notes so the retro can continue.";
const ROOM_CAP_MESSAGE =
  "This room has used its AI generations for today. Here's a story assembled from your notes.";
const IP_CAP_MESSAGE =
  "Too many AI requests from this network. Here's a story assembled from your notes.";
const UNAVAILABLE_MESSAGE =
  "The AI writer is unavailable, so this story was assembled from your notes.";

export function resolveAiMode(): AiMode {
  return envVar("AI_MODE")?.toLowerCase() === "live" ? "live" : "mock";
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

export function budgetDecision(counts: { global: number; room: number; ip: number }):
  | { ok: true }
  | { ok: false; message: string } {
  if (counts.global >= LIMITS.aiDailyCap) return { ok: false, message: GLOBAL_CAP_MESSAGE };
  if (counts.room >= LIMITS.aiPerRoomPerDay) return { ok: false, message: ROOM_CAP_MESSAGE };
  if (counts.ip >= LIMITS.aiPerIpPerHour) return { ok: false, message: IP_CAP_MESSAGE };
  return { ok: true };
}

function byVotes(a: ModelNote, b: ModelNote): number {
  return b.votes - a.votes || a.id.localeCompare(b.id);
}

function bucket(column: string): "win" | "pain" | "learn" | "praise" | "other" {
  const name = column.trim().toLowerCase();
  if (/shout|praise|kudos|thanks/.test(name)) return "praise";
  if (name === "stop" || name === "lacked" || name === "mad" || name === "sad" || /pain|hurt|problem/.test(name)) {
    return "pain";
  }
  if (name === "start" || name === "longed for" || /learn|lesson/.test(name)) return "learn";
  if (name === "continue" || name === "glad" || name === "liked" || /win|ship/.test(name)) return "win";
  return "other";
}

function themeName(column: string): string {
  const names: Record<string, string> = {
    wins: "What went right",
    "pain points": "Where it hurt",
    "what i learned": "What we learned",
    "shout-outs": "People who made it",
    start: "Start doing",
    stop: "Stop doing",
    continue: "Keep doing",
    mad: "What frustrated us",
    sad: "What disappointed us",
    glad: "What we're glad about",
    liked: "What we liked",
    learned: "What we learned",
    lacked: "What we lacked",
    "longed for": "What we longed for",
  };
  return names[column.trim().toLowerCase()] ?? column;
}

function credit(note: ModelNote): string {
  if (note.authorName) return `${note.authorName} wrote ${quote(note.body)}`;
  return quote(note.body);
}

function goal(title: string, detail: string, metric: string): Goal {
  return {
    title: clip(title, LIMITS.goalTitle),
    detail: clip(detail, LIMITS.goalDetail),
    ownerPlaceholder: "Teammate",
    metric: clip(metric, LIMITS.goalMetric),
  };
}

export function buildMockReveal(input: RevealInput): RevealPayload {
  const notes = [...input.notes].sort(byVotes);
  const grouped = new Map<string, ModelNote[]>();
  for (const note of input.notes) {
    const list = grouped.get(note.column) ?? [];
    list.push(note);
    grouped.set(note.column, list);
  }

  const themes: Theme[] = [];
  for (const [column, columnNotes] of grouped) {
    const ordered = [...columnNotes].sort(byVotes);
    const draftTheme = {
      name: themeName(column),
      summary: ordered[0]
        ? `${ordered.length} note${ordered.length === 1 ? "" : "s"} in ${column}. The strongest line: ${clip(ordered[0].body, 140)}`
        : `Notes from ${column}.`,
      count: ordered.length,
      noteIds: ordered.map((note) => note.id),
      quotes: ordered.slice(0, 2).map((note) => quote(note.body)),
    };
    themes.push({ ...draftTheme, control: classifyTheme(draftTheme) });
  }

  const wins = notes.filter((note) => bucket(note.column) === "win");
  const pains = notes.filter((note) => bucket(note.column) === "pain");
  const learned = notes.filter((note) => bucket(note.column) === "learn");
  const praise = notes.filter((note) => bucket(note.column) === "praise");
  const namedPraise = praise.filter((note) => note.authorName);
  const unsignedPraise = praise.filter((note) => !note.authorName);

  const opening = [
    `${input.teamName} sat down for the ${input.period.storyTitle} (${input.period.rangeLabel})${input.voice ? ` as ${input.voice}` : ""}.`,
  ];
  if (wins[0]) opening.push(`What went right showed up in plain language: ${credit(wins[0])}.`);
  else if (notes[0]) opening.push(`The note the room weighed most heavily: ${credit(notes[0])}.`);
  else opening.push("The board was quiet, so the story stays short and the goals stay modest.");

  const middle: string[] = [];
  if (pains[0]) middle.push(`The friction was specific. ${credit(pains[0])}.`);
  if (pains[1]) middle.push(`Alongside it: ${credit(pains[1])}.`);
  if (learned[0]) middle.push(`A lesson to carry into ${input.period.nextPeriod}: ${credit(learned[0])}.`);
  if (!middle.length) middle.push("The notes stayed close together, so this story stays with the words the team actually wrote.");

  const close: string[] = [];
  if (namedPraise[0]) {
    close.push(`${namedPraise[0].authorName} made a point of naming someone: ${quote(namedPraise[0].body)}.`);
  }
  if (unsignedPraise[0]) {
    close.push(`One unsigned note still belongs in the story: ${quote(unsignedPraise[0].body)}.`);
  }
  if (!close.length) close.push(`The next move is ${input.period.goalsHeading.toLowerCase()}, grounded in these notes.`);

  const highlights = notes.slice(0, 3).map((note) => ({
    noteId: note.id,
    text: note.body,
    votes: note.votes,
    why: note.votes > 0 ? `${note.votes} dot${note.votes === 1 ? "" : "s"} on a ${note.column.toLowerCase()} note.` : `From ${note.column}, even before the dots.`,
  }));

  const goals: Goal[] = [
    pains[0]
      ? goal(
          pains[0].body,
          `The board said ${quote(pains[0].body)} Give it an owner before ${input.period.nextPeriod}.`,
          "One change shipped before the next retro",
        )
      : goal(
          "Name the sharpest recurring pain",
          `Choose one pain from this ${input.period.storyTitle} and assign an owner before ${input.period.nextPeriod}.`,
          "One named owner before the next retro",
        ),
    learned[0]
      ? goal(
          `Keep: ${learned[0].body}`,
          `The team learned ${quote(learned[0].body)} Make that the default in ${input.period.nextPeriod}.`,
          "The habit shows up in the next retro's wins",
        )
      : goal(
          "Write decisions down where the work happens",
          `Pick one decision that should be written down before ${input.period.nextPeriod} starts.`,
          "Decisions live in the ticket, not in someone's head",
        ),
    namedPraise[0]
      ? goal(
          "Keep naming the people who carried the work",
          `${namedPraise[0].authorName} wrote ${quote(namedPraise[0].body)} Leave room for that kind of credit in ${input.period.nextPeriod}.`,
          "At least one specific shout-out in the next retro",
        )
      : wins[0]
        ? goal(
            `Protect: ${wins[0].body}`,
            `This worked: ${quote(wins[0].body)} Don't let ${input.period.nextPeriod} bury it.`,
            "The win is still true at the next retro",
          )
        : goal(
            "Protect the habit that made this period easier",
            `Name one practice to keep into ${input.period.nextPeriod}.`,
            "The practice is still in use at the next retro",
          ),
  ];

  return {
    themes,
    story: {
      headline: notes[0] ? `${input.period.storyTitle}: ${clip(notes[0].body, 72)}` : `${input.teamName}'s ${input.period.storyTitle}`,
      paragraphs: [opening.join(" "), middle.join(" "), close.join(" ")],
    },
    highlights,
    goals,
  };
}

const REVEAL_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["themes", "story", "highlights", "goals"],
  properties: {
    themes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "summary", "count", "noteIds", "quotes"],
        properties: {
          name: { type: "string" },
          summary: { type: "string" },
          count: { type: "integer" },
          noteIds: { type: "array", items: { type: "string" } },
          quotes: { type: "array", items: { type: "string" } },
        },
      },
    },
    story: {
      type: "object",
      additionalProperties: false,
      required: ["headline", "paragraphs"],
      properties: {
        headline: { type: "string" },
        paragraphs: { type: "array", items: { type: "string" } },
      },
    },
    highlights: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["noteId", "text", "votes", "why"],
        properties: {
          noteId: { type: "string" },
          text: { type: "string" },
          votes: { type: "integer" },
          why: { type: "string" },
        },
      },
    },
    goals: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "detail", "ownerPlaceholder", "metric"],
        properties: {
          title: { type: "string" },
          detail: { type: "string" },
          ownerPlaceholder: { type: "string" },
          metric: { type: "string" },
        },
      },
    },
  },
} as const;

export function buildLiveMessages(input: RevealInput): { system: string; user: string } {
  const system = [
    "You write a team retrospective story from the notes you are given.",
    `The period is "${input.period.storyTitle}" (${input.period.rangeLabel}).`,
    `The header line is "${input.period.headerPeriod}".`,
    `Call the next period "${input.period.nextPeriod}". The goals heading is "${input.period.goalsHeading}".`,
    "Be warm and specific. Use real note text. Do not invent metrics, names, or events that are not in the notes.",
    "Notes with authorName null were posted anonymously. Never guess, name, or hint at who wrote them.",
    "When authorName is present, you may credit that person, especially on shout-outs.",
    "Group the notes into named themes. Propose exactly 3 concrete goals. Each goal needs a title, detail, an ownerPlaceholder role, and a metric.",
    input.voice ? `Write as if you are facilitating ${input.voice}. Use that workplace's words, not generic software jargon, unless the notes themselves are about software.` : "",
    input.audience ? `When something needs a decision above the team, address the ask to the ${input.audience}.` : "",
    `Keep it short: at most 4 themes with up to 2 quotes each, at most 3 story paragraphs, at most 3 highlights. Goal title and metric under ${LIMITS.goalMetric - 10} characters, ownerPlaceholder under ${LIMITS.goalOwner - 10} characters, detail under ${LIMITS.goalDetail - 100} characters.`,
  ].filter(Boolean).join(" ");
  const user = JSON.stringify({
    teamName: input.teamName,
    period: {
      storyTitle: input.period.storyTitle,
      goalsHeading: input.period.goalsHeading,
      nextPeriod: input.period.nextPeriod,
      headerPeriod: input.period.headerPeriod,
      rangeLabel: input.period.rangeLabel,
    },
    notes: input.notes,
  });
  return { system, user };
}

// The model sometimes writes a goal field longer than the editor allows, or more than three goals.
// Clip each field to its limit and keep the first three instead of discarding the whole reveal.
function normalizeModelGoals(input: unknown): Goal[] | null {
  if (!Array.isArray(input) || input.length < 3) return null;
  const fit = (value: unknown, max: number): string => (typeof value === "string" ? clip(value, max) : "");
  const goals = input.slice(0, 3).map((item) => {
    const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    return {
      title: fit(record.title, LIMITS.goalTitle),
      detail: fit(record.detail, LIMITS.goalDetail),
      ownerPlaceholder: fit(record.ownerPlaceholder, LIMITS.goalOwner),
      metric: fit(record.metric, LIMITS.goalMetric),
    };
  });
  return normalizeGoals(goals);
}

export function parseRevealPayload(raw: string): RevealPayload | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const story = record.story;
  if (!story || typeof story !== "object") return null;
  const storyRecord = story as Record<string, unknown>;
  const headline = typeof storyRecord.headline === "string" ? storyRecord.headline.trim() : "";
  const paragraphs = Array.isArray(storyRecord.paragraphs)
    ? storyRecord.paragraphs.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  if (!headline || paragraphs.length === 0) return null;
  const goals = normalizeModelGoals(record.goals);
  if (!goals) return null;
  const themes: Theme[] = [];
  if (Array.isArray(record.themes)) {
    for (const item of record.themes) {
      if (!item || typeof item !== "object") continue;
      const theme = item as Record<string, unknown>;
      if (typeof theme.name !== "string" || typeof theme.summary !== "string") continue;
      const built = {
        name: clip(theme.name, 80),
        summary: clip(theme.summary, 400),
        count: typeof theme.count === "number" ? theme.count : Array.isArray(theme.noteIds) ? theme.noteIds.length : 0,
        noteIds: Array.isArray(theme.noteIds) ? theme.noteIds.filter((id): id is string => typeof id === "string") : [],
        quotes: Array.isArray(theme.quotes)
          ? theme.quotes.flatMap((line) => (typeof line === "string" ? [clip(line, 180)] : [])).slice(0, 3)
          : [],
      };
      const control = theme.control === "team" || theme.control === "above" ? theme.control : classifyTheme(built);
      themes.push({ ...built, control });
    }
  }
  const highlights = Array.isArray(record.highlights)
    ? record.highlights.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const highlight = item as Record<string, unknown>;
        if (typeof highlight.noteId !== "string" || typeof highlight.text !== "string") return [];
        return [{
          noteId: highlight.noteId,
          text: highlight.text,
          votes: typeof highlight.votes === "number" ? highlight.votes : 0,
          why: typeof highlight.why === "string" ? highlight.why : "",
        }];
      }).slice(0, 5)
    : [];
  return {
    themes,
    story: { headline: clip(headline, 160), paragraphs: paragraphs.slice(0, 4).map((paragraph) => clip(paragraph, 1200)) },
    highlights,
    goals,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function revealInputFromNotes(teamName: string, period: PeriodCopy, notes: NoteRecord[]): RevealInput {
  return { teamName, period, notes: notesForModel(notes) };
}

async function callLiveModel(input: RevealInput): Promise<RevealPayload> {
  if (resolveAiMode() !== "live") {
    throw new Error("Refusing to call the AI Gateway because AI_MODE is not live.");
  }
  if (process.env.VITEST || process.env.PLAYWRIGHT_TEST === "1") {
    throw new Error("Refusing to call the AI Gateway from tests.");
  }
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI();
  const messages = buildLiveMessages(input);
  const completion = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    temperature: 0.4,
    max_tokens: LIMITS.maxOutputTokens,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "retro_reveal",
        strict: true,
        schema: REVEAL_SCHEMA as unknown as { [key: string]: unknown },
      },
    },
    messages: [
      { role: "system", content: messages.system },
      { role: "user", content: messages.user },
    ],
  });
  const text = completion.choices[0]?.message?.content ?? "";
  const parsed = parseRevealPayload(text);
  if (!parsed) {
    const finish = completion.choices[0]?.finish_reason ?? "unknown";
    throw new Error(`Model returned an unexpected shape (finish_reason=${finish}, ${text.length} chars).`);
  }
  return parsed;
}

export async function loadAiCounts(roomId: string, ipHash: string): Promise<{ global: number; room: number; ip: number }> {
  const db = getDb();
  const [global] = await db.sql<{ n: number }>`
    SELECT count(*)::int AS n FROM ai_usage
    WHERE (created_at AT TIME ZONE 'utc')::date = (now() AT TIME ZONE 'utc')::date
  `;
  const [room] = await db.sql<{ n: number }>`
    SELECT count(*)::int AS n FROM ai_usage
    WHERE room_id = ${roomId} AND created_at > now() - interval '1 day'
  `;
  const [ip] = await db.sql<{ n: number }>`
    SELECT count(*)::int AS n FROM ai_usage
    WHERE ip_hash = ${ipHash} AND created_at > now() - interval '1 hour'
  `;
  return { global: Number(global?.n ?? 0), room: Number(room?.n ?? 0), ip: Number(ip?.n ?? 0) };
}

export async function recordAiUse(roomId: string, ipHash: string): Promise<void> {
  await getDb().sql`INSERT INTO ai_usage (room_id, ip_hash) VALUES (${roomId}, ${ipHash})`;
}

export async function composeReveal(input: RevealInput): Promise<StoredReveal> {
  if (resolveAiMode() !== "live") {
    await sleep(MOCK_DELAY_MS);
    return { source: "mock", message: null, payload: buildMockReveal(input), model: null };
  }
  try {
    const payload = await callLiveModel(input);
    return { source: "live", message: null, payload, model: "gpt-4.1-mini" };
  } catch (error) {
    console.error("AI Gateway request failed", error instanceof Error ? error.message : "unknown");
    return { source: "fallback", message: UNAVAILABLE_MESSAGE, payload: buildMockReveal(input), model: null };
  }
}

export function fallbackReveal(input: RevealInput, message: string): StoredReveal {
  return { source: "fallback", message, payload: buildMockReveal(input), model: null };
}
