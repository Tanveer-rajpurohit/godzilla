import { expect, test } from "./app";

test("the card is one tap from the first screen", async ({ page }) => {
  await page.getByRole("button", { name: /Read this first/ }).click();
  const card = page.getByRole("dialog", { name: "Before you walk in" });
  await expect(card.getByRole("listitem")).toHaveCount(5);
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
});
