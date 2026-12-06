import { clip, quote } from "./text.ts";
import type { PeriodCopy, Theme } from "./types.ts";

export type ThemeControl = "team" | "above";

export type BriefStatus = "draft" | "sent" | "answered" | "declined" | "no_reply";

export const BRIEF_STATUS_LABEL: Record<BriefStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  answered: "Answered",
  declined: "Declined",
  no_reply: "No reply",
};

export const ALIGNMENT_SOURCE =
  "29% of retro actions fail because they need changes beyond the team's control. — Easy Agile, State of Team Alignment 2026";

const ABOVE_PATTERN = /release friday|on-call|deploy process|data pipeline|pipeline|ownerless|budget|hiring|headcount|vendor|legal|compliance|exec|leadership|policy|company-wide|org-wide/;

export function classifyTheme(theme: Pick<Theme, "name" | "summary" | "quotes">): ThemeControl {
  const name = theme.name.toLowerCase();
  const blob = `${name} ${theme.summary} ${theme.quotes.join(" ")}`.toLowerCase();
  const painLike = /where it hurt|pain|stop doing|lacked|mad|sad|frustrated/.test(name);
  if (painLike && ABOVE_PATTERN.test(blob)) return "above";
  if (ABOVE_PATTERN.test(blob) && !/shout|people who|what went right|what we learned|keep doing|glad|liked/.test(name)) {
    return "above";
  }
  return "team";
}

export function themeControl(theme: Theme): ThemeControl {
  return theme.control === "team" || theme.control === "above" ? theme.control : classifyTheme(theme);
}

export type BriefDraft = {
  title: string;
  evidence: string[];
  impact: string;
  alreadyTried: string;
  ask: string;
  replyBy: string;
  workaround: string;
};

function addDays(iso: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + days);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildMockBrief(input: {
  teamName: string;
  period: PeriodCopy;
  themes: Theme[];
  notes: { id: string; body: string }[];
  audience?: string;
}): BriefDraft {
  const audience = input.audience?.trim() || "Leadership";
  const above = input.themes.filter((theme) => themeControl(theme) === "above");
  const evidence = (above.length > 0 ? above.flatMap((theme) => theme.quotes) : input.notes.map((note) => quote(note.body))).slice(0, 4);
  const lead = above[0];
  const quoteLine = evidence[0] ?? "The board did not name a decision that sits above the team.";
  return {
    title: lead ? `Decision needed: ${clip(lead.name, 60)}` : `${input.teamName} has nothing to escalate`,
    evidence,
    impact: lead
      ? `${input.teamName} can keep writing goals, but ${clip(quoteLine, 180)} keeps returning because it sits outside the team's control.`
      : `${input.teamName} can own the actions from this ${input.period.storyTitle}.`,
    alreadyTried: input.notes[0]
      ? `The team already put it on the board in their own words: ${quote(input.notes[0].body)}.`
      : "The team has named the issue in the retro and is asking for a decision rather than another local workaround.",
    ask: lead
      ? `Please, ${audience}, decide who owns "${clip(lead.name, 50)}" and tell ${input.teamName} what will change before ${input.period.nextPeriod}.`
      : `No decision above the team is requested for this ${input.period.storyTitle}.`,
    replyBy: addDays(input.period.end, 14),
    workaround: lead
      ? `Until then, the team can track one local workaround: name a single owner for the next check-in and stop adding parallel fixes.`
      : "No workaround is required.",
  };
}

export function briefToMarkdown(input: BriefDraft & { teamName: string; status: string; periodLabel: string }): string {
  const lines = [
    `# ${input.title}`,
    "",
    `*${input.teamName} · ${input.periodLabel}*`,
    "",
    `Status: ${input.status}`,
    "",
    "## Evidence",
    "",
    ...input.evidence.map((line) => `- ${line}`),
    "",
    "## Impact",
    "",
    input.impact,
    "",
    "## What the team already tried",
    "",
    input.alreadyTried,
    "",
    "## The ask",
    "",
    input.ask,
    "",
    `Reply by: ${input.replyBy}`,
    "",
    "## Workaround the team can own",
    "",
    input.workaround,
    "",
    ALIGNMENT_SOURCE,
    "",
  ];
  return lines.join("\n");
}
