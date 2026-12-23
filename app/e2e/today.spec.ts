import { expect, noSidewaysScroll, test } from "./app";

test("the first run shows today's workout", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Upper body" })).toBeVisible();
  await expect(page.getByText("days in a row")).toBeVisible();
  await expect(page.getByRole("list", { name: "Today's exercises" }).getByRole("listitem")).toHaveCount(6);
  const quests = page.getByRole("list", { name: "Quests" });
  await expect(quests.getByRole("listitem")).toHaveCount(2);
  await quests.getByRole("button", { name: /Copy a speaker/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Speaking" })).toBeVisible();
});

test("every tab opens and fits the screen", async ({ app, page, size }) => {
  for (const [tab, heading] of [
    ["Train", "Upper body"],
    ["Speak", "Speaking"],
    ["Learn", "Courses"],
    ["Eat", "Food and weight"],
    ["You", "You"],
  ] as const) {
    await app.tab(tab);
    await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
    await noSidewaysScroll(page);
    // On a wide screen only the right side scrolls.
    if (size.width >= 900) expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  }
});

test("a bad day shrinks the workout and can be switched back", async ({ page }) => {
  const moves = page.getByRole("list", { name: "Today's exercises" }).getByRole("listitem");
  await page.getByRole("button", { name: /bare minimum/ }).click();
  await expect(moves).toHaveCount(2);
  await page.getByRole("button", { name: /full workout/ }).click();
  await expect(moves).toHaveCount(6);
});
