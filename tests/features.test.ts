import { describe, expect, test } from "vitest";
import { buildMockBrief, classifyTheme } from "../shared/classify.ts";
import { proposeExperiment, scoreGoal } from "../shared/coach.ts";
import { parseBriefModel, parseCoachModel, parseTimelineModel } from "../shared/facet-parse.ts";
import { resolvePeriod } from "../shared/period.ts";
import { assignUndatedNote, timelineBuckets, timelineGrain } from "../shared/timeline.ts";
import type { Goal, Theme } from "../shared/types.ts";

const now = new Date(Date.UTC(2026, 11, 6));

describe("timeline buckets", () => {
  test("a sprint uses weeks and a quarter uses months", () => {
    const sprint = resolvePeriod("sprint", undefined, now);
    const quarter = resolvePeriod("quarter", undefined, now);
    const year = resolvePeriod("year", undefined, now);
    if ("error" in sprint || "error" in quarter || "error" in year) throw new Error("period");
    expect(timelineGrain("sprint", sprint.start, sprint.end)).toBe("week");
    expect(timelineBuckets(sprint).map((bucket) => bucket.label)).toEqual(["Week 1", "Week 2"]);
    expect(timelineGrain("quarter", quarter.start, quarter.end)).toBe("month");
    expect(timelineBuckets(quarter).map((bucket) => bucket.key)).toEqual(["2026-09", "2026-10", "2026-11", "2026-12"]);
    expect(timelineBuckets(year)).toHaveLength(12);
    const custom = resolvePeriod("custom", { start: "2026-01-01", end: "2026-01-20" });
    if ("error" in custom) throw new Error("custom");
    expect(timelineGrain("custom", custom.start, custom.end)).toBe("week");
  });

  test("undated notes land on a stable bucket, and a named month wins", () => {
    const period = resolvePeriod("year", undefined, now);
    if ("error" in period) throw new Error("year");
    const buckets = timelineBuckets(period);
    const first = assignUndatedNote("note-a", "No time mentioned", buckets);
    expect(assignUndatedNote("note-a", "No time mentioned", buckets)).toBe(first);
    expect(assignUndatedNote("note-b", "The outage was in October", buckets)).toBe("2026-10");
  });
});

describe("leadership brief", () => {
  test("pain that names a deploy is above the team, and the brief has no author", () => {
    const theme: Theme = {
      name: "Where it hurt",
      summary: "The deploy process is painful.",
      count: 1,
      noteIds: ["n1"],
      quotes: ["The deploy process is painful and still manual."],
    };
    expect(classifyTheme(theme)).toBe("above");
    expect(classifyTheme({ ...theme, name: "What went right", quotes: ["Shipped the onboarding rewrite."] })).toBe("team");
    const period = resolvePeriod("quarter", undefined, now);
    if ("error" in period) throw new Error("period");
    const brief = buildMockBrief({
      teamName: "Brightline",
      period,
      themes: [{ ...theme, control: "above" }],
      notes: [{ id: "n1", body: "The deploy process is painful and still manual." }],
    });
    const json = JSON.stringify(brief);
    expect(json).toContain("deploy process");
    expect(json).not.toContain("SecretPersonXYZ");
    expect(json).not.toContain("author-secret");
    const parsed = parseBriefModel({
      title: "x".repeat(200),
      evidence: ["y".repeat(500), "Second quote"],
      impact: "z".repeat(900),
      ask: "",
    }, brief);
    expect(parsed.title.length).toBeLessThanOrEqual(80);
    expect(parsed.evidence[0]?.length).toBeLessThanOrEqual(200);
    expect(parsed.ask).toBe(brief.ask);
  });
});

describe("goal coach", () => {
  test("a long title is vague and the rewrite is an experiment", () => {
    const vague: Goal = {
      title: "The deploy process is painful and still manual.",
      detail: "It keeps hurting the team.",
      ownerPlaceholder: "Teammate",
      metric: "One change shipped before the next retro",
    };
    const clear: Goal = {
      title: "End release Fridays",
      detail: "Stop shipping on Friday.",
      ownerPlaceholder: "On-call lead",
      metric: "Zero Friday production deploys in Q1",
    };
    expect(scoreGoal(vague)).toBe("vague");
    expect(scoreGoal(clear)).toBe("clear");
    const period = resolvePeriod("quarter", undefined, now);
    if ("error" in period) throw new Error("period");
    const experiment = proposeExperiment(vague, period);
    expect(experiment.successSignal.startsWith("We'll know it worked when")).toBe(true);
    expect(experiment.checkDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const coached = parseCoachModel({
      goals: [
        { clarity: "not-a-real-value", action: "A".repeat(200), successSignal: "We'll know it worked when deploys are boring.", checkDate: "nope" },
        { clarity: "clear" },
        {},
      ],
    }, [vague, clear, { ...vague, title: "Keep the onboarding rewrite working for new hires every time" }], period);
    expect(coached).toHaveLength(3);
    expect(coached[0]?.clarity).toBe("vague");
    expect(coached[0]?.experiment?.action.length).toBeLessThanOrEqual(80);
    expect(coached[0]?.experiment?.checkDate).toBe(experiment.checkDate);
    expect(coached[1]?.clarity).toBe("clear");
  });

  test("timeline parsing fills missing notes instead of rejecting the payload", () => {
    const period = resolvePeriod("quarter", undefined, now);
    if ("error" in period) throw new Error("period");
    const buckets = timelineBuckets(period);
    const parsed = parseTimelineModel({
      placements: [{ noteId: "known", bucketKey: "2026-09" }, { noteId: "nope", bucketKey: "2026-09" }],
      summaries: [{ bucketKey: "2026-09", summary: "S".repeat(400) }],
    }, {
      buckets,
      notes: [{ id: "known", body: "Dated by the model" }, { id: "missing", body: "The model skipped this one" }],
      milestones: [],
    });
    expect(parsed.placements.map((item) => item.noteId).sort()).toEqual(["known", "missing"]);
    expect(parsed.summaries.find((item) => item.bucketKey === "2026-09")?.summary.length).toBeLessThanOrEqual(180);
    expect(parsed.summaries.length).toBe(buckets.length);
  });
});
