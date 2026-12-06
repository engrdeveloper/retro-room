import { describe, expect, test } from "vitest";
import { resolvePeriod } from "../shared/period";

const now = new Date(Date.UTC(2026, 11, 6, 15, 0, 0));

describe("period copy", () => {
  test("a full year becomes a 2026 story with goals for 2027", () => {
    const period = resolvePeriod("year", undefined, now);
    expect(period).toMatchObject({
      storyTitle: "2026 story",
      goalsHeading: "Goals for 2027",
      headerPeriod: "2026 in review",
      nextPeriod: "2027",
      start: "2026-01-01",
      end: "2026-12-06",
    });
  });

  test("three months becomes a quarter story", () => {
    const period = resolvePeriod("quarter", undefined, now);
    expect(period).toMatchObject({
      storyTitle: "Q4 story",
      goalsHeading: "Goals for next quarter",
      headerPeriod: "Q4 in review",
      nextPeriod: "next quarter",
      start: "2026-09-06",
      end: "2026-12-06",
    });
  });

  test("a sprint, a month, and a half each get their own language", () => {
    expect(resolvePeriod("sprint", undefined, now)).toMatchObject({
      storyTitle: "Sprint story",
      goalsHeading: "Goals for the next sprint",
      headerPeriod: "Sprint in review",
      start: "2026-11-23",
      end: "2026-12-06",
    });
    expect(resolvePeriod("month", undefined, now)).toMatchObject({
      storyTitle: "Month story",
      goalsHeading: "Goals for next month",
      headerPeriod: "December in review",
    });
    expect(resolvePeriod("half", undefined, now)).toMatchObject({
      storyTitle: "H2 story",
      goalsHeading: "Goals for the next half",
      headerPeriod: "H2 2026 in review",
    });
  });

  test("custom ranges keep the dates the team picked", () => {
    const period = resolvePeriod("custom", { start: "2026-03-01", end: "2026-03-20" }, now);
    expect(period).toMatchObject({
      storyTitle: "Team story",
      goalsHeading: "Goals for the next period",
      start: "2026-03-01",
      end: "2026-03-20",
    });
    expect(resolvePeriod("custom", { start: "2026-05-02", end: "2026-05-01" }, now)).toEqual({
      error: "The start date has to be on or before the end date.",
    });
  });
});
