import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";

const shots = "/opt/cursor/artifacts/screens";
const shotsV2 = "/opt/cursor/artifacts/screens-v2";
mkdirSync(shots, { recursive: true });
mkdirSync(shotsV2, { recursive: true });

test("two people retro a quarter, with an anonymous note that stays anonymous", async ({ browser }) => {
  const facilitator = await browser.newContext();
  const guest = await browser.newContext();
  const pageA = await facilitator.newPage();
  const pageB = await guest.newPage();

  await pageA.goto("/");
  await expect(pageA.getByRole("heading", { name: "Your team's year, told by your team" })).toBeVisible();
  await expect(pageA.getByTestId("demo-ai-badge")).toBeVisible();
  await pageA.screenshot({ path: `${shots}/landing.png` });

  await pageA.getByTestId("start-retro").click();
  await pageA.getByTestId("team-name").fill("Brightline");
  await pageA.getByTestId("facilitator-name").fill("Avery");
  await pageA.getByTestId("period-quarter").check();
  await expect(pageA.getByTestId("period-preview")).toContainText("Q4 story");
  await pageA.screenshot({ path: `${shots}/create-room.png` });
  await pageA.getByTestId("create-room").click();
  await expect(pageA.getByTestId("team-period")).toContainText("Brightline");
  await expect(pageA.getByTestId("team-period")).toContainText("Q4 in review");

  const columns = pageA.getByTestId("column");
  await columns.nth(0).getByTestId("add-note").click();
  await columns.nth(0).getByTestId("note-body").fill("Shipped the onboarding rewrite and cut time-to-first-value in half.");
  await columns.nth(0).getByTestId("note-when").selectOption({ index: 1 });
  await columns.nth(0).getByRole("button", { name: "Add" }).click();
  await pageA.getByTestId("milestone-title").fill("Launched v2");
  await pageA.getByTestId("milestone-when").selectOption({ index: 1 });
  await pageA.getByRole("button", { name: "Add milestone" }).click();
  await columns.nth(2).getByTestId("add-note").click();
  await columns.nth(2).getByTestId("note-body").fill("Writing decisions in the ticket saved us a rewrite.");
  await columns.nth(2).getByRole("button", { name: "Add" }).click();

  await pageA.getByRole("button", { name: "Invite" }).click();
  const joinUrl = await pageA.getByTestId("join-url").inputValue();
  await pageA.keyboard.press("Escape");

  await pageB.goto(joinUrl);
  await pageB.getByTestId("display-name").fill("Blair");
  await pageB.getByRole("button", { name: "Join the retro" }).click();
  await expect(pageB.getByText("Shipped the onboarding rewrite and cut time-to-first-value in half.")).toBeVisible();

  const pain = pageB.getByTestId("column").nth(1);
  await pain.getByTestId("add-note").click();
  await pain.getByTestId("anonymous-toggle").check();
  await pain.getByTestId("note-body").fill("The deploy process is painful and still manual.");
  await pain.getByTestId("note-when").selectOption({ index: 2 });
  await pain.getByRole("button", { name: "Add" }).click();

  const anon = pageA.locator("[data-testid='note-card']", { hasText: "deploy process" });
  await expect(anon).toBeVisible();
  await expect(anon).toContainText("Anonymous");
  await expect(anon).not.toContainText("Blair");
  await pageA.screenshot({ path: `${shots}/board-collect.png` });

  const boardText = await pageA.evaluate(async () => {
    const entry = Object.entries(localStorage).find(([key]) => key.startsWith("retro-room:"));
    if (!entry) return "";
    const session = JSON.parse(entry[1]) as { roomId: string; participantToken: string };
    const response = await fetch(`/api/rooms/${session.roomId}`, {
      headers: { authorization: `Bearer ${session.participantToken}` },
    });
    return response.text();
  });
  const board = JSON.parse(boardText) as { notes: Array<{ body: string; anonymous: boolean; authorName?: string }> };
  const hidden = board.notes.find((note) => note.body.includes("deploy process"));
  expect(hidden?.anonymous).toBe(true);
  expect(hidden?.authorName).toBeUndefined();
  expect(JSON.stringify(hidden)).not.toContain("Blair");

  await pageA.getByTestId("advance-phase").click();
  await expect(pageA.getByText("dots left")).toBeVisible();
  await pageA.locator("[data-testid='note-card']", { hasText: "deploy process" }).getByTestId("vote-button").click();
  await expect(pageB.getByTestId("vote-button").first()).toBeVisible();
  await pageB.locator("[data-testid='note-card']", { hasText: "onboarding" }).getByTestId("vote-button").click();
  await expect(pageA.locator("[data-testid='note-card']", { hasText: "onboarding" }).getByTestId("vote-button")).toContainText("1");
  await pageA.screenshot({ path: `${shots}/board-vote.png` });

  await pageA.getByTestId("advance-phase").click();
  await expect(pageA.getByTestId("timeline")).toBeVisible();
  await expect(pageA.getByTestId("timeline")).toContainText("onboarding");
  await expect(pageA.getByTestId("timeline")).toContainText("deploy process");
  await expect(pageA.getByTestId("timeline")).toContainText("Launched v2");
  const timelineAnon = pageA.locator("[data-testid='timeline-note']", { hasText: "deploy process" });
  await expect(timelineAnon).toBeVisible();
  await expect(timelineAnon).toContainText("Anonymous");
  await expect(timelineAnon).not.toContainText("Blair");
  await pageA.screenshot({ path: `${shotsV2}/timeline.png` });
  await expect(pageA.getByTestId("themes")).toBeVisible();
  await expect(pageA.getByTestId("story-headline")).toBeVisible();
  await expect(pageA.getByTestId("goal")).toHaveCount(3);
  const revealText = await pageA.getByTestId("reveal").innerText();
  expect(revealText.toLowerCase()).toContain("onboarding");
  expect(revealText.toLowerCase()).toContain("deploy");
  expect(revealText).not.toContain("Blair");
  await expect(pageA.getByTestId("brief")).toBeVisible();
  await expect(pageA.getByTestId("brief")).not.toContainText("Blair");
  await pageA.getByTestId("brief").scrollIntoViewIfNeeded();
  await pageA.screenshot({ path: `${shotsV2}/brief.png` });
  await pageA.getByTestId("goal-coach").first().scrollIntoViewIfNeeded();
  await pageA.screenshot({ path: `${shotsV2}/goal-coach.png` });
  await pageA.getByTestId("accept-rewrite").first().click();
  await expect(pageA.getByTestId("success-signal").first()).toBeVisible();
  const briefUrl = await pageA.getByTestId("brief-link").getAttribute("href");
  await pageA.goto(briefUrl ?? "/");
  await expect(pageA.getByTestId("brief-print")).toBeVisible();
  await expect(pageA.getByTestId("brief-print")).not.toContainText("Blair");
  await pageA.screenshot({ path: `${shotsV2}/brief-print.png` });
  await pageA.goBack();
  await pageA.screenshot({ path: `${shots}/board-reveal.png` });
  await expect(pageB.getByTestId("story-headline")).toBeVisible();

  await pageA.getByText("More", { exact: true }).click();
  await pageA.getByRole("link", { name: "Open story" }).click();
  await expect(pageA.getByTestId("story-headline")).toBeVisible();
  await expect(pageA.getByTestId("goal")).toHaveCount(3);
  await expect(pageA.locator("main")).toContainText("deploy process");
  await expect(pageA.locator("main")).not.toContainText("Blair");
  await pageA.screenshot({ path: `${shots}/story.png` });
  await expect(pageA.getByTestId("timeline")).toBeVisible();
  await pageA.screenshot({ path: `${shotsV2}/story.png` });

  await facilitator.close();
  await guest.close();
});
