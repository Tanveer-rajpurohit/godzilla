import { expect, test } from "./app";

test("think for 10 seconds, speak for a minute, with the steps on screen", async ({ app, page }) => {
  await app.tab("Speak");
  await page.getByRole("button", { name: "On the spot" }).click();
  await page.getByLabel(/Record me/).uncheck();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Think", exact: true })).toBeVisible();
  for (const step of ["What", "So what", "Now what"]) await expect(page.getByRole("term").filter({ hasText: new RegExp(`^${step}$`) })).toBeVisible();
  const topic = await page.locator(".topic").innerText();
  await page.clock.runFor(10_500);
  await expect(page.getByRole("heading", { name: "Speak", exact: true })).toBeVisible();
  await expect(page.locator(".topic")).toHaveText(topic);
  await page.clock.runFor(60_500);
  await expect(page.getByText("3 of 8")).toBeVisible();
  await expect(page.locator(".topic")).not.toHaveText(topic);
});
