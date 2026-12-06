import { devices, expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const shots = "/opt/cursor/artifacts/screens-v3";
const v4 = "/opt/cursor/artifacts/screens-v4";
const images = path.resolve("public/use-cases");
mkdirSync(shots, { recursive: true });
mkdirSync(v4, { recursive: true });
mkdirSync(images, { recursive: true });

const DEMOS = ["software", "restaurant", "retail", "clinic", "hotel", "warehouse", "salon", "construction"] as const;

test("a restaurant retro addresses the owner, and the clinic demo stays view-only", async ({ page, browser }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "See a demo for your kind of team" })).toBeVisible();
  await page.screenshot({ path: `${shots}/landing.png`, fullPage: true });
  await page.screenshot({ path: `${v4}/after-landing.png`, fullPage: true });

  await page.getByRole("link", { name: "Use cases" }).first().click();
  await expect(page.getByRole("heading", { name: "A retro for the team you actually have" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Why each feature matters" })).toBeVisible();

  await page.goto("/new");
  await page.getByTestId("team-restaurant").check();
  await expect(page.getByTestId("period-shift")).toBeVisible();
  await expect(page.getByTestId("period-sprint")).toHaveCount(0);
  await page.screenshot({ path: `${shots}/create-room.png`, fullPage: true });
  await page.screenshot({ path: `${v4}/after-create-room.png`, fullPage: true });
  await page.getByTestId("team-name").fill("North & Rye");
  await page.getByTestId("facilitator-name").fill("Rosa");
  await page.getByTestId("period-shift").check();
  await page.getByTestId("create-room").click();
  await expect(page.getByTestId("team-period")).toContainText("North & Rye");
  await expect(page.getByRole("region", { name: "What went well on shift" })).toBeVisible();
  const column = page.getByTestId("column").nth(0);
  await column.getByTestId("add-note").click();
  await expect(column.getByTestId("anonymous-toggle")).toBeChecked();
  await column.getByTestId("note-body").fill("Saturday lunch held a twelve-minute ticket.");
  await column.getByRole("button", { name: "Add" }).click();
  await page.getByRole("button", { name: "Invite" }).click();
  await expect(page.getByTestId("join-qr")).toBeVisible();
  await page.getByRole("link", { name: "Print staff poster" }).click();
  await expect(page.getByTestId("staff-poster")).toBeVisible();
  await expect(page.getByRole("heading", { name: "North & Rye" })).toBeVisible();
  await expect(page.getByText("Scan to share how this period went — anonymous.")).toBeVisible();
  await page.screenshot({ path: `${shots}/staff-poster.png` });
  await page.goBack();
  await page.getByTestId("advance-phase").click();
  await expect(page.getByTestId("advance-phase")).toHaveText("Reveal story");
  await page.getByTestId("advance-phase").click();
  await expect(page.getByTestId("brief-audience")).toContainText("Owner brief");
  await page.screenshot({ path: `${v4}/after-reveal.png`, fullPage: true });

  await page.goto("/");
  await page.getByTestId("demo-card-clinic").click();
  await expect(page.getByRole("heading", { name: "Willow held the flu clinic and found a quiet safety hole" })).toBeVisible();
  await expect(page.getByText("Visitor")).toHaveCount(0);
  await page.screenshot({ path: `${shots}/clinic-story.png`, fullPage: true });

  for (const type of DEMOS) {
    await page.goto(`/demo/${type}`);
    await expect(page.getByTestId("demo-board")).toBeVisible();
    await expect(page.getByText("View-only demo")).toBeVisible();
    await page.screenshot({ path: path.join(images, `${type}.png`) });
    if (type === "restaurant") {
      await page.screenshot({ path: `${shots}/restaurant-board.png` });
      await page.screenshot({ path: `${v4}/after-restaurant-board.png` });
    }
  }
  await page.goto("/demo/restaurant");
  await expect(page.getByTestId("timeline")).toBeVisible();
  await page.getByTestId("timeline").screenshot({ path: path.join(images, "timeline.png") });
  await page.goto("/brief/demo-brief-willow");
  await expect(page.getByTestId("brief-audience")).toContainText("Clinic management");
  await page.screenshot({ path: path.join(images, "brief.png") });
  await page.goto("/poster/demo-join-northrye");
  await expect(page.getByRole("heading", { name: "North & Rye" })).toBeVisible();
  await page.screenshot({ path: path.join(images, "qr-poster.png") });

  execFileSync("bash", ["scripts/optimize-use-case-images.sh"], { stdio: "inherit" });

  await page.goto("/use-cases");
  await expect(page.locator("img[alt*='Restaurant / café demo board']")).toBeVisible();
  await page.screenshot({ path: `${shots}/use-cases.png`, fullPage: true });
  await page.screenshot({ path: `${v4}/after-use-cases.png`, fullPage: true });
  await page.goto("/use-cases/clinic");
  await expect(page.getByRole("heading", { level: 1, name: "Clinic / healthcare" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Try the demo" })).toHaveAttribute("href", "/demo/clinic");

  const mobile = await browser.newContext({ ...devices["iPhone 13"] });
  const phone = await mobile.newPage();
  await phone.goto("/join/demo-join-northrye");
  await expect(phone.getByRole("heading", { name: "Join North & Rye" })).toBeVisible();
  await phone.screenshot({ path: `${v4}/after-mobile-join.png` });
  await mobile.close();
});
