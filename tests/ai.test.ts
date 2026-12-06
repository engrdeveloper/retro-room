import { afterEach, describe, expect, test, vi } from "vitest";
import {
  budgetDecision,
  buildLiveMessages,
  buildMockReveal,
  composeReveal,
  parseRevealPayload,
  resolveAiMode,
  type RevealInput,
} from "../server/ai";
import { LIMITS } from "../shared/limits";

const input: RevealInput = {
  teamName: "Brightline",
  period: {
    kind: "quarter",
    start: "2026-09-06",
    end: "2026-12-06",
    storyTitle: "Q4 story",
    goalsHeading: "Goals for next quarter",
    nextPeriod: "next quarter",
    headerPeriod: "Q4 in review",
    rangeLabel: "6 Sep 2026 – 6 Dec 2026",
  },
  notes: [
    {
      id: "n1",
      column: "Wins",
      body: "Shipped the onboarding rewrite.",
      votes: 2,
      authorName: "Avery",
    },
    {
      id: "n2",
      column: "Pain points",
      body: "The deploy process is painful.",
      votes: 3,
      authorName: null,
    },
  ],
};

describe("AI mode", () => {
  afterEach(() => {
    process.env.AI_MODE = "mock";
    vi.useRealTimers();
  });

  test("unset and unknown values stay on mock", () => {
    delete process.env.AI_MODE;
    expect(resolveAiMode()).toBe("mock");
    process.env.AI_MODE = "nope";
    expect(resolveAiMode()).toBe("mock");
    process.env.AI_MODE = "live";
    expect(resolveAiMode()).toBe("live");
  });

  test("mock reveal uses the notes, hides anonymous authors, and returns 3 goals", () => {
    const reveal = buildMockReveal(input);
    expect(reveal.goals).toHaveLength(3);
    const text = JSON.stringify(reveal);
    expect(text).toContain("onboarding");
    expect(text).toContain("deploy process");
    expect(text).toContain("Avery");
    expect(text).not.toContain("SecretPersonXYZ");
    expect(reveal.story.paragraphs.length).toBeGreaterThan(0);
  });

  test("the live prompt is the same public notes, with null authors", () => {
    const messages = buildLiveMessages({
      ...input,
      notes: input.notes.map((note) => note.id === "n2" ? { ...note, authorName: null } : note),
    });
    expect(messages.user).toContain("The deploy process is painful.");
    expect(messages.user).not.toContain("SecretPersonXYZ");
    expect(messages.system).toContain("anonymously");
    expect(messages.system).toContain("Q4 story");
  });

  test("the daily cap blocks a live call", () => {
    expect(budgetDecision({ global: LIMITS.aiDailyCap, room: 0, ip: 0 }).ok).toBe(false);
    expect(budgetDecision({ global: 0, room: LIMITS.aiPerRoomPerDay, ip: 0 }).ok).toBe(false);
    expect(budgetDecision({ global: 0, room: 0, ip: LIMITS.aiPerIpPerHour }).ok).toBe(false);
    expect(budgetDecision({ global: 1, room: 1, ip: 1 }).ok).toBe(true);
  });

  test("mock mode does not call the network", async () => {
    const calls: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (target: RequestInfo | URL) => {
      calls.push(String(target));
      throw new Error("network");
    }) as typeof fetch;
    vi.useFakeTimers();
    const pending = composeReveal(input);
    await vi.advanceTimersByTimeAsync(LIMITS.mockDelayMs);
    const result = await pending;
    globalThis.fetch = original;
    expect(result.source).toBe("mock");
    expect(result.payload.goals).toHaveLength(3);
    expect(calls).toEqual([]);
  });

  test("structured output must contain exactly 3 goals", () => {
    expect(parseRevealPayload(JSON.stringify({
      themes: [],
      story: { headline: "Hello", paragraphs: ["There."] },
      highlights: [],
      goals: [{ title: "Only one", detail: "Nope.", ownerPlaceholder: "Teammate", metric: "None" }],
    }))).toBeNull();
  });
});
