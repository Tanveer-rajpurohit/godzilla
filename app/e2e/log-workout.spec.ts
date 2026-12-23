import { expect, test } from "@playwright/test";

test("log a set, rest by itself, then undo", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "More" }).click();
  await expect(page.getByRole("status")).toHaveText("6");
  await page.getByRole("button", { name: "Set done" }).click();

  await expect(page.getByRole("timer")).toHaveText(/^(2:00|1:59)$/);
  await page.clock.runFor(60_000);
  await expect(page.getByRole("timer")).toHaveText(/^(1:00|0:59)$/);
  await page.clock.runFor(61_000);
  await expect(page.getByText("Set 2 of 3")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("6");

  await page.getByRole("button", { name: "Undo last set of Push-up" }).click();
  await expect(page.getByText("Set 1 of 3")).toBeVisible();
});

test("the last set leads to the next exercise, and pain skips one", async ({ page }) => {
  await page.goto("/");
  for (let set = 1; set <= 3; set++) {
    await page.getByRole("button", { name: "Set done" }).click();
    await page.getByRole("button", { name: "Skip rest" }).click();
  }
  await expect(page.getByRole("heading", { name: "Backpack row" })).toBeVisible();
  await page.getByRole("button", { name: /This hurts/ }).click();
  await expect(page.getByRole("heading", { name: "Backpack press" })).toBeVisible();
  await expect(page.getByText("Stopped because it hurt")).toBeVisible();
});

test("the rest timer fits inside the page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Set done" }).click();
  const overflow = await page.getByRole("timer").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
