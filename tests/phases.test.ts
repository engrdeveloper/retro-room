import { describe, expect, test } from "vitest";
import { canAddNote, canEditBoard, canVote, nextPhase, stepOf } from "../shared/phases";

describe("phases", () => {
  test("the room only moves collect, then vote, then reveal", () => {
    expect(nextPhase("collect")).toBe("vote");
    expect(nextPhase("vote")).toBe("reveal");
    expect(nextPhase("reveal")).toBeNull();
  });

  test("step labels follow the phase", () => {
    expect(stepOf("collect").label).toBe("Step 1 of 3");
    expect(stepOf("vote").label).toBe("Step 2 of 3");
    expect(stepOf("reveal").label).toBe("Step 3 of 3");
  });

  test("notes and columns close when voting starts, and votes wait until then", () => {
    expect(canAddNote("collect")).toBe(true);
    expect(canAddNote("vote")).toBe(false);
    expect(canEditBoard("vote")).toBe(false);
    expect(canVote("collect")).toBe(false);
    expect(canVote("vote")).toBe(true);
    expect(canVote("reveal")).toBe(false);
  });
});
