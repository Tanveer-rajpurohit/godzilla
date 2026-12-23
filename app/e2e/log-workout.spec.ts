import { expect, test } from "./app";

const done = { name: "Set done" };

test("log a set, rest by itself, then undo", async ({ page }) => {
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", done).click();

  const timer = page.getByRole("timer");
  await expect(timer).toHaveText(/^(2:00|1:59)$/);
  expect(await timer.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  await page.clock.runFor(121_000);
  await expect(page.getByText("Set 2 of 3")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("6");

  await page.getByRole("button", { name: "Undo last set of Push-up" }).click();
  await expect(page.getByText("Set 1 of 3")).toBeVisible();
});

test("sets are still there after closing the app in the middle", async ({ app, page }) => {
  await page.getByRole("button", done).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await app.close();
  const again = await app.open();
  await expect(again.getByText("Set 2 of 3")).toBeVisible();
});

test("finish a whole workout and go on to food", async ({ page }) => {
  await page.getByRole("button", { name: /bare minimum/ }).click();
  await page.getByRole("button", done).click();
  await page.getByRole("button", { name: "Skip rest" }).click();
  await expect(page.getByRole("heading", { name: "One-arm backpack row" })).toBeVisible();
  await page.getByRole("button", done).click();
  await expect(page.getByRole("heading", { name: "Training done" })).toBeVisible();
  await expect(page.getByText("day in a row")).toBeVisible();
  await page.getByRole("button", { name: "Next: log your food" }).click();
  await expect(page.getByRole("heading", { name: "Food and weight" })).toBeVisible();
});

test("holds are timed, and pain stops an exercise", async ({ app }) => {
  const page = await app.open({ date: "2026-12-22T09:00:00" });
  for (const next of ["Baithak", "Split squat", "Calf raise", "Plank"]) {
    await page.getByRole("button", { name: /This hurts/ }).click();
    await expect(page.getByRole("heading", { name: next })).toBeVisible();
  }
  await expect(page.getByText("Stopped because it hurt")).toHaveCount(4);
  await page.getByRole("button", { name: "Start timer" }).click();
  await page.clock.runFor(23_000);
  await expect(page.locator("output")).toHaveText(/^2[34]$/);
  await page.getByRole("button", done).click();
  await expect(page.getByRole("button", { name: "Undo last set of Plank" })).toBeVisible();
});

test("a workout that runs past midnight is not cut off", async ({ app }) => {
  const page = await app.open({ date: "2026-12-21T23:58:00" });
  await page.getByRole("button", done).click();
  await page.clock.runFor(150_000);
  await expect(page.getByText("Set 2 of 3")).toBeVisible();
  await page.getByRole("button", done).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Upper body" })).toBeVisible();
  await page.clock.runFor(11 * 60_000);
  await expect(page.getByRole("heading", { name: "Legs", exact: true })).toBeVisible();
});

test("a new day brings a new workout", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T08:00:00"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("heading", { name: "Legs", exact: true })).toBeVisible();
});
