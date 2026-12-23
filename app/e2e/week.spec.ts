import { expect, noSidewaysScroll, test } from "./app";

test("look at any day, and move a missed workout only when it is safe", async ({ app }) => {
  // Saturday: train legs.
  let page = await app.open({ date: "2026-12-26T09:00:00" });
  await page.getByRole("button", { name: "Set done" }).click();
  await expect(page.getByRole("button", { name: "Saturday, Legs, trained" })).toBeVisible();
  await app.close();

  // Sunday is easy. Legs again is refused, the missed Friday is fine.
  page = await app.open({ date: "2026-12-27T09:00:00" });
  await expect(page.getByRole("heading", { name: "Easy day" })).toBeVisible();
  await page.getByRole("button", { name: "Thursday, Legs" }).click();
  await expect(page.getByRole("dialog").getByRole("listitem")).toHaveCount(8);
  await expect(page.getByText("You trained these muscles yesterday")).toBeVisible();
  await expect(page.getByRole("button", { name: "Do this today" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await noSidewaysScroll(page);
  await page.getByRole("button", { name: "Friday, Upper body" }).click();
  await page.getByRole("button", { name: "Do this today" }).click();
  await expect(page.getByRole("heading", { name: "Upper body" })).toBeVisible();
  await page.getByRole("button", { name: "Set done" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await app.close();

  // Monday would be upper body again, so it turns easy by itself.
  page = await app.open({ date: "2026-12-28T09:00:00" });
  await expect(page.getByRole("heading", { name: "Easy day" })).toBeVisible();
  await expect(page.getByText("your muscles need the rest")).toBeVisible();
});

test("the warm-up is one tap away", async ({ page }) => {
  await page.getByRole("button", { name: /Warm up first/ }).click();
  await expect(page.getByRole("dialog", { name: "Warm up" }).getByRole("listitem")).toHaveCount(5);
  await page.getByRole("button", { name: "I'm warm" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
