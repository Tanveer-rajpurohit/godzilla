import { expect, test } from "./app";

for (const [day, date, names] of [
  ["upper", "2026-12-21", ["Push-up", "Backpack row", "Backpack press", "Dand", "Bag carry", "Plank"]],
  ["legs", "2026-12-22", ["Baithak", "Backpack deadlift", "Split squat", "Calf raise", "Side plank", "Face-down Y raise", "Wall slide", "Chin tuck"]],
  ["easy", "2026-12-20", ["Sun salutation"]],
] as const) test(`every ${day} exercise explains itself`, async ({ app }) => {
  const page = await app.open({ date: `${date}T09:00:00` });
  for (const name of names) {
    await page.getByRole("list", { name: "Today's exercises" }).getByRole("button", { name: new RegExp(`^${name}`) }).click();
    const guide = page.getByRole("dialog", { name });
    await expect(guide.getByRole("img", { name: `Stick figure doing: ${name}` })).toBeVisible();
    await expect(guide.locator(".tips li")).toHaveCount(3);
    await expect(guide.getByText(/That is one set/)).toBeVisible();
    await guide.getByRole("button", { name: "Close" }).click();
    await expect(guide).toBeHidden();
  }
});

test("the two help buttons stand apart", async ({ page }) => {
  const video = (await page.getByRole("button", { name: "Watch video" }).boundingBox())!;
  const how = (await page.getByRole("button", { name: "How to do it" }).boundingBox())!;
  expect(how.x - (video.x + video.width)).toBeGreaterThanOrEqual(16);
});

test("the video plays inside the app", async ({ page }) => {
  await page.getByRole("button", { name: "Watch video" }).click();
  const player = page.frameLocator('iframe[title="Push-up video"]');
  await expect(player.locator("video")).toBeAttached({ timeout: 20_000 });
  await expect(player.getByText(/Error 15|unavailable/i)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("the figure moves, and stands still when motion is reduced", async ({ page }) => {
  const arm = page.locator(".current .figure .near polyline").last();
  const before = await arm.getAttribute("points");
  await page.clock.runFor(600);
  await expect(arm).not.toHaveAttribute("points", before!);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".figure.still svg")).toHaveCount(2);
});
