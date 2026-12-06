import { buildMockBrief, type BriefDraft } from "./classify.ts";
import { proposeExperiment, scoreGoal } from "./coach.ts";
import { clip } from "./text.ts";
import { assignUndatedNote, bucketByKey, summarizeSegment, type TimelineBucket } from "./timeline.ts";
import type { Goal, PeriodCopy } from "./types.ts";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function text(value: unknown, max: number, fallback = ""): string {
  return typeof value === "string" && value.trim() ? clip(value, max) : fallback;
}

function isoDate(value: unknown, fallback: string): string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

export type TimelineModel = {
  placements: { noteId: string; bucketKey: string }[];
  summaries: { bucketKey: string; summary: string }[];
};

export function parseTimelineModel(raw: unknown, input: {
  buckets: TimelineBucket[];
  notes: { id: string; body: string }[];
  milestones: { title: string; bucketKey: string }[];
}): TimelineModel {
  const record = asRecord(raw);
  const knownNotes = new Set(input.notes.map((note) => note.id));
  const placements: TimelineModel["placements"] = [];
  const seen = new Set<string>();
  if (Array.isArray(record.placements)) {
    for (const item of record.placements) {
      const row = asRecord(item);
      const noteId = typeof row.noteId === "string" ? row.noteId : "";
      const bucketKey = typeof row.bucketKey === "string" ? row.bucketKey : "";
      if (!knownNotes.has(noteId) || seen.has(noteId) || !bucketByKey(input.buckets, bucketKey)) continue;
      seen.add(noteId);
      placements.push({ noteId, bucketKey });
    }
  }
  for (const note of input.notes) {
    if (seen.has(note.id)) continue;
    placements.push({ noteId: note.id, bucketKey: assignUndatedNote(note.id, note.body, input.buckets) });
  }
  const summaries: TimelineModel["summaries"] = [];
  const summarySeen = new Set<string>();
  if (Array.isArray(record.summaries)) {
    for (const item of record.summaries) {
      const row = asRecord(item);
      const bucketKey = typeof row.bucketKey === "string" ? row.bucketKey : "";
      const bucket = bucketByKey(input.buckets, bucketKey);
      if (!bucket || summarySeen.has(bucketKey)) continue;
      summarySeen.add(bucketKey);
      const notes = input.notes.filter((note) => placements.find((place) => place.noteId === note.id)?.bucketKey === bucketKey);
      const milestones = input.milestones.filter((item) => item.bucketKey === bucketKey);
      summaries.push({
        bucketKey,
        summary: text(row.summary, 180, summarizeSegment(bucket.label, notes, milestones)),
      });
    }
  }
  for (const bucket of input.buckets) {
    if (summarySeen.has(bucket.key)) continue;
    const notes = input.notes.filter((note) => placements.find((place) => place.noteId === note.id)?.bucketKey === bucket.key);
    const milestones = input.milestones.filter((item) => item.bucketKey === bucket.key);
    summaries.push({ bucketKey: bucket.key, summary: summarizeSegment(bucket.label, notes, milestones) });
  }
  return { placements, summaries };
}

export function parseBriefModel(raw: unknown, fallback: BriefDraft): BriefDraft {
  const record = asRecord(raw);
  const evidence = Array.isArray(record.evidence)
    ? record.evidence.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 6).map((item) => clip(item, 200))
    : [];
  return {
    title: text(record.title, 80, fallback.title),
    evidence: evidence.length > 0 ? evidence : fallback.evidence.slice(0, 6),
    impact: text(record.impact, 400, fallback.impact),
    alreadyTried: text(record.alreadyTried, 400, fallback.alreadyTried),
    ask: text(record.ask, 300, fallback.ask),
    replyBy: isoDate(record.replyBy, fallback.replyBy),
    workaround: text(record.workaround, 300, fallback.workaround),
  };
}

export function parseCoachModel(raw: unknown, goals: Goal[], period: PeriodCopy): Goal[] {
  const record = asRecord(raw);
  const rows = Array.isArray(record.goals) ? record.goals : [];
  return goals.slice(0, 3).map((goal, index) => {
    if (goal.rewriteChoice === "accepted" || goal.rewriteChoice === "kept") return goal;
    const row = asRecord(rows[index]);
    const clarity = row.clarity === "clear" || row.clarity === "vague" ? row.clarity : scoreGoal(goal);
    if (clarity === "clear") return { ...goal, clarity, experiment: null, rewriteChoice: goal.rewriteChoice ?? "pending" };
    const proposed = proposeExperiment(goal, period);
    return {
      ...goal,
      clarity,
      rewriteChoice: "pending" as const,
      experiment: {
        action: text(row.action, 80, proposed.action),
        successSignal: text(row.successSignal, 400, proposed.successSignal),
        checkDate: isoDate(row.checkDate, proposed.checkDate),
      },
    };
  });
}

export function mockTimeline(input: {
  buckets: TimelineBucket[];
  notes: { id: string; body: string }[];
  milestones: { title: string; bucketKey: string }[];
}): TimelineModel {
  return parseTimelineModel({ placements: [], summaries: [] }, input);
}

export function mockBrief(input: Parameters<typeof buildMockBrief>[0]): BriefDraft {
  return buildMockBrief(input);
}
