import { expect, noSidewaysScroll, test } from "./app";

test("the demo is full of sample data and says so", async ({ app }) => {
  const page = await app.open({ args: ["--demo"], date: null });
  await expect(page.getByText("Demo with sample data")).toBeVisible();
  await expect(page.locator(".streak .huge")).toHaveText("12");
  await app.tab("Learn");
  await expect(page.getByText("1 mistake to review")).toBeVisible();
  await app.tab("Eat");
  await expect(page.getByRole("img", { name: /^Weight, from/ })).toBeVisible();
  await noSidewaysScroll(page);
  await app.tab("You");
  await expect(page.getByRole("heading", { name: "Speak and move with confidence" })).toBeVisible();
  await noSidewaysScroll(page);
});
