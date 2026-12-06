import { formatISODate, parseISODate, toISODate } from "./period.ts";
import type { PeriodCopy, PeriodKind } from "./types.ts";

export type TimelineBucket = {
  key: string;
  label: string;
  start: string;
  end: string;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_WORDS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function addDays(iso: string, days: number): string {
  const date = parseISODate(iso);
  if (!date) return iso;
  return toISODate(new Date(date.getTime() + days * 86_400_000));
}

function inclusiveDays(start: string, end: string): number {
  const a = parseISODate(start);
  const b = parseISODate(end);
  if (!a || !b) return 1;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
}

export function timelineGrain(kind: PeriodKind, start: string, end: string): "week" | "month" {
  if (kind === "sprint" || kind === "month") return "week";
  if (kind === "quarter" || kind === "half" || kind === "year") return "month";
  return inclusiveDays(start, end) <= 45 ? "week" : "month";
}

function monthBuckets(start: string, end: string): TimelineBucket[] {
  const startDate = parseISODate(start);
  const endDate = parseISODate(end);
  if (!startDate || !endDate) return [];
  const buckets: TimelineBucket[] = [];
  let cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
  const last = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));
  while (cursor.getTime() <= last.getTime()) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const monthStart = toISODate(new Date(Date.UTC(year, month, 1)));
    const monthEnd = toISODate(new Date(Date.UTC(year, month + 1, 0)));
    const bucketStart = monthStart < start ? start : monthStart;
    const bucketEnd = monthEnd > end ? end : monthEnd;
    buckets.push({
      key: `${year}-${String(month + 1).padStart(2, "0")}`,
      label: `${MONTHS[month]} ${year}`,
      start: bucketStart,
      end: bucketEnd,
    });
    cursor = new Date(Date.UTC(year, month + 1, 1));
  }
  return buckets;
}

function weekBuckets(start: string, end: string, sprint: boolean): TimelineBucket[] {
  const buckets: TimelineBucket[] = [];
  let cursor = start;
  let index = 1;
  while (cursor <= end) {
    const next = addDays(cursor, 6);
    const bucketEnd = next > end ? end : next;
    buckets.push({
      key: cursor,
      label: sprint ? `Week ${index}` : `Week of ${formatISODate(cursor)}`,
      start: cursor,
      end: bucketEnd,
    });
    cursor = addDays(bucketEnd, 1);
    index += 1;
    if (index > 16) break;
  }
  return buckets;
}

export function timelineBuckets(period: Pick<PeriodCopy, "kind" | "start" | "end">): TimelineBucket[] {
  if (period.kind === "shift") {
    return [{ key: period.start, label: "This shift", start: period.start, end: period.end }];
  }
  const grain = timelineGrain(period.kind, period.start, period.end);
  const buckets = grain === "month" ? monthBuckets(period.start, period.end) : weekBuckets(period.start, period.end, period.kind === "sprint");
  return buckets.length > 0 ? buckets : [{ key: period.start, label: formatISODate(period.start), start: period.start, end: period.end }];
}

export function bucketForDate(buckets: TimelineBucket[], iso: string): TimelineBucket | null {
  if (buckets.length === 0) return null;
  const match = buckets.find((bucket) => iso >= bucket.start && iso <= bucket.end);
  if (match) return match;
  if (iso < buckets[0]!.start) return buckets[0]!;
  return buckets[buckets.length - 1]!;
}

export function bucketByKey(buckets: TimelineBucket[], key: string): TimelineBucket | null {
  return buckets.find((bucket) => bucket.key === key) ?? null;
}

export function assignUndatedNote(noteId: string, body: string, buckets: TimelineBucket[]): string {
  const lower = body.toLowerCase();
  const hinted = MONTH_WORDS.findIndex((word) => lower.includes(word));
  if (hinted >= 0) {
    const key = `-${String(hinted + 1).padStart(2, "0")}`;
    const match = buckets.find((bucket) => bucket.key.endsWith(key) || bucket.label.startsWith(MONTHS[hinted]!));
    if (match) return match.key;
  }
  let hash = 0;
  for (const char of noteId) hash = (hash + char.charCodeAt(0)) % 997;
  return buckets[hash % buckets.length]!.key;
}

export function summarizeSegment(label: string, notes: { body: string }[], milestones: { title: string }[]): string {
  const note = notes[0]?.body.replace(/\s+/g, " ").trim();
  const milestone = milestones[0]?.title;
  if (milestone && note) return `${label}: ${milestone}. ${note.length > 90 ? `${note.slice(0, 89).trimEnd()}…` : note}`;
  if (note) return `${label}: ${note.length > 110 ? `${note.slice(0, 109).trimEnd()}…` : note}`;
  if (milestone) return `${label}: ${milestone}.`;
  return `${label} was quiet.`;
}
