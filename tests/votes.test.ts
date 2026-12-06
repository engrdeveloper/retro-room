import { describe, expect, test } from "vitest";
import { canCastVote, votesRemaining } from "../shared/votes";

describe("dot votes", () => {
  test("each person stops at their allowance", () => {
    expect(votesRemaining(0, 3)).toBe(3);
    expect(votesRemaining(2, 3)).toBe(1);
    expect(votesRemaining(3, 3)).toBe(0);
    expect(canCastVote(2, 3)).toBe(true);
    expect(canCastVote(3, 3)).toBe(false);
    expect(canCastVote(4, 3)).toBe(false);
  });
});
