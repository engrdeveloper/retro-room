import { describe, expect, test } from "vitest";
import { notesForModel, toPublicNote } from "../shared/anonymity";
import { toMarkdown } from "../shared/markdown";
import type { NoteRecord, PeriodCopy } from "../shared/types";

const secret = "SecretPersonXYZ";
const anonymous: NoteRecord = {
  id: "note-1",
  columnId: "col-1",
  columnTitle: "Pain points",
  body: "The deploy process is painful.",
  anonymous: true,
  createdAt: "2026-12-06T00:00:00.000Z",
  authorId: "author-secret",
  authorName: secret,
  voteCount: 2,
};

describe("anonymity", () => {
  test("public notes drop the author name and id", () => {
    const pub = toPublicNote(anonymous, "someone-else", []);
    expect(pub.anonymous).toBe(true);
    expect(pub).not.toHaveProperty("authorName");
    expect(pub).not.toHaveProperty("authorId");
    expect(JSON.stringify(pub)).not.toContain(secret);
    expect(JSON.stringify(pub)).not.toContain("author-secret");
  });

  test("the author's own response still does not reveal their name", () => {
    const pub = toPublicNote(anonymous, "author-secret", ["vote-1"]);
    expect(pub.mine).toBe(true);
    expect(JSON.stringify(pub)).not.toContain(secret);
  });

  test("named notes keep the display name", () => {
    const pub = toPublicNote({ ...anonymous, anonymous: false, authorName: "Avery" }, null, []);
    expect(pub.authorName).toBe("Avery");
  });

  test("the model payload and markdown never receive an anonymous author", () => {
    const model = notesForModel([anonymous]);
    expect(model[0]?.authorName).toBeNull();
    expect(JSON.stringify(model)).not.toContain(secret);
    const period = {
      kind: "quarter",
      start: "2026-09-06",
      end: "2026-12-06",
      storyTitle: "Q4 story",
      goalsHeading: "Goals for next quarter",
      nextPeriod: "next quarter",
      headerPeriod: "Q4 in review",
      rangeLabel: "6 Sep 2026 – 6 Dec 2026",
    } satisfies PeriodCopy;
    const markdown = toMarkdown({
      teamName: "Brightline",
      period,
      headline: "Q4 story",
      paragraphs: ["The deploy process is painful."],
      themes: [],
      highlights: [],
      goals: [{
        title: "Fix deploys",
        detail: "Make them boring.",
        ownerPlaceholder: "Teammate",
        metric: "One change shipped",
      }, {
        title: "Write decisions down",
        detail: "In the ticket.",
        ownerPlaceholder: "Teammate",
        metric: "Visible next retro",
      }, {
        title: "Protect the win",
        detail: "Keep the onboarding rewrite.",
        ownerPlaceholder: "Teammate",
        metric: "Still true next retro",
      }],
      goalsAccepted: false,
    });
    expect(markdown).not.toContain(secret);
    expect(markdown).toContain("Goals for next quarter");
  });
});
