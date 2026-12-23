import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.on("console", (m) => { if (m.type() === "error") throw new Error(m.text()); });
  page.on("pageerror", (e) => { throw e; });
  await page.goto("/");
});

test("opens on today's workout, streak and quests", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Upper body" })).toBeVisible();
  await expect(page.getByText("days in a row")).toBeVisible();
  await expect(page.getByRole("list", { name: "Today's exercises" }).getByRole("listitem")).toHaveCount(6);
  await expect(page.getByRole("heading", { name: "Quests" })).toBeVisible();
});

test("nothing is wider than the screen", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Push-up" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("a bad day shrinks the workout and can be switched back", async ({ page }) => {
  const moves = page.getByRole("list", { name: "Today's exercises" }).getByRole("listitem");
  await page.getByRole("button", { name: /bare minimum/ }).click();
  await expect(moves).toHaveCount(2);
  await page.getByRole("button", { name: /full workout/ }).click();
  await expect(moves).toHaveCount(6);
});

test("quests can be finished", async ({ page }) => {
  await page.getByRole("checkbox", { name: /Copy a speaker/ }).check();
  await expect(page.getByRole("checkbox", { name: /Copy a speaker/ })).toBeChecked();
  await page.getByRole("button", { name: "I did it" }).click();
  await expect(page.getByText("That took courage")).toBeVisible();
});
