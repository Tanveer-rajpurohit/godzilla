import { expect, noSidewaysScroll, test } from "./app";

test("the demo is full of sample data and says so", async ({ app }) => {
  const page = await app.open({ args: ["--demo"], date: null });
  await expect(page.getByText("Demo with sample data")).toBeVisible();
  await expect(page.locator(".streak .huge")).toHaveText("12");
  await app.tab("Eat");
  await expect(page.getByRole("img", { name: /^Weight, from/ })).toBeVisible();
  await noSidewaysScroll(page);
  await app.tab("You");
  await expect(page.getByRole("heading", { name: "Strong, straight and calm" })).toBeVisible();
  await noSidewaysScroll(page);
});
