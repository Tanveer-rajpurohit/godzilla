import { expect, test } from "./app";

test("protein counts down as you eat", async ({ app, page }) => {
  await app.tab("Eat");
  await page.getByLabel(/Weight today/).fill("60");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("You have had 0 of 96")).toBeVisible();
  await page.getByRole("button", { name: /^Paneer/ }).click();
  await expect(page.getByText("You have had 18 of 96")).toBeVisible();
  await page.getByLabel(/Something else/).fill("lots");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("1 to 200 grams");
  await page.getByLabel(/Something else/).fill("24 g");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("You have had 42 of 96")).toBeVisible();
  await page.getByRole("button", { name: "Remove Paneer, 100 g" }).click();
  await expect(page.getByText("You have had 24 of 96")).toBeVisible();
});
