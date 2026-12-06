import { LIMITS } from "./limits.ts";
import type { PeriodCopy, PeriodKind } from "./types.ts";
import { PERIOD_KINDS } from "./types.ts";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function isPeriodKind(value: unknown): value is PeriodKind {
  return typeof value === "string" && (PERIOD_KINDS as readonly string[]).includes(value);
}

export function utcToday(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function formatISODate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${SHORT[(month ?? 1) - 1]} ${year}`;
}

export function toISODate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseISODate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year!, (month ?? 1) - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== (month ?? 1) - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const day = date.getUTCDate();
  const first = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(day, lastDay)));
}

export function periodCopy(kind: PeriodKind, start: string, end: string): PeriodCopy {
  const endDate = parseISODate(end) ?? utcToday();
  const year = endDate.getUTCFullYear();
  const quarter = Math.floor(endDate.getUTCMonth() / 3) + 1;
  const half = endDate.getUTCMonth() < 6 ? 1 : 2;
  const rangeLabel = kind === "year" ? String(year) : `${formatISODate(start)} – ${formatISODate(end)}`;

  switch (kind) {
    case "shift":
      return {
        kind,
        start,
        end,
        storyTitle: "Shift story",
        goalsHeading: "Goals for the next shift",
        nextPeriod: "the next shift",
        headerPeriod: "Shift in review",
        rangeLabel,
      };
    case "week":
      return {
        kind,
        start,
        end,
        storyTitle: "Week story",
        goalsHeading: "Goals for next week",
        nextPeriod: "next week",
        headerPeriod: "Week in review",
        rangeLabel,
      };
    case "sprint":
      return {
        kind,
        start,
        end,
        storyTitle: "Sprint story",
        goalsHeading: "Goals for the next sprint",
        nextPeriod: "the next sprint",
        headerPeriod: "Sprint in review",
        rangeLabel,
      };
    case "month":
      return {
        kind,
        start,
        end,
        storyTitle: "Month story",
        goalsHeading: "Goals for next month",
        nextPeriod: "next month",
        headerPeriod: `${MONTHS[endDate.getUTCMonth()]} in review`,
        rangeLabel,
      };
    case "quarter":
      return {
        kind,
        start,
        end,
        storyTitle: `Q${quarter} story`,
        goalsHeading: "Goals for next quarter",
        nextPeriod: "next quarter",
        headerPeriod: `Q${quarter} in review`,
        rangeLabel,
      };
    case "half":
      return {
        kind,
        start,
        end,
        storyTitle: `H${half} story`,
        goalsHeading: "Goals for the next half",
        nextPeriod: "the next half",
        headerPeriod: `H${half} ${year} in review`,
        rangeLabel,
      };
    case "season": {
      const month = endDate.getUTCMonth();
      const season = month === 11 || month <= 1 ? "Winter" : month <= 4 ? "Spring" : month <= 7 ? "Summer" : "Autumn";
      return {
        kind,
        start,
        end,
        storyTitle: `${season} story`,
        goalsHeading: "Goals for next season",
        nextPeriod: "next season",
        headerPeriod: `${season} in review`,
        rangeLabel,
      };
    }
    case "year":
      return {
        kind,
        start,
        end,
        storyTitle: `${year} story`,
        goalsHeading: `Goals for ${year + 1}`,
        nextPeriod: String(year + 1),
        headerPeriod: `${year} in review`,
        rangeLabel,
      };
    case "custom":
      return {
        kind,
        start,
        end,
        storyTitle: "Team story",
        goalsHeading: "Goals for the next period",
        nextPeriod: "the next period",
        headerPeriod: `${rangeLabel} in review`,
        rangeLabel,
      };
  }
}

export function resolvePeriod(
  kind: PeriodKind,
  custom?: { start?: string; end?: string },
  now = new Date(),
): PeriodCopy | { error: string } {
  const end = utcToday(now);
  let start: Date;
  if (kind === "custom") {
    const startDate = custom?.start ? parseISODate(custom.start) : null;
    const endDate = custom?.end ? parseISODate(custom.end) : null;
    if (!startDate || !endDate) return { error: "Choose a start and end date." };
    if (startDate.getTime() > endDate.getTime()) {
      return { error: "The start date has to be on or before the end date." };
    }
    const days = Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1;
    if (days > LIMITS.maxCustomDays) return { error: "Custom ranges can be up to 800 days." };
    return periodCopy(kind, toISODate(startDate), toISODate(endDate));
  }

  switch (kind) {
    case "shift":
      start = end;
      break;
    case "week":
      start = addDays(end, -6);
      break;
    case "sprint":
      start = addDays(end, -13);
      break;
    case "month":
      start = addMonths(end, -1);
      break;
    case "quarter":
      start = addMonths(end, -3);
      break;
    case "half":
      start = addMonths(end, -6);
      break;
    case "season": {
      const month = end.getUTCMonth();
      const year = end.getUTCFullYear();
      if (month === 11) start = new Date(Date.UTC(year, 11, 1));
      else if (month <= 1) start = new Date(Date.UTC(month === 0 ? year - 1 : year, 11, 1));
      else if (month <= 4) start = new Date(Date.UTC(year, 2, 1));
      else if (month <= 7) start = new Date(Date.UTC(year, 5, 1));
      else start = new Date(Date.UTC(year, 8, 1));
      break;
    }
    case "year":
      start = new Date(Date.UTC(end.getUTCFullYear(), 0, 1));
      break;
    default:
      return { error: "Choose a period." };
  }
  return periodCopy(kind, toISODate(start), toISODate(end));
}
