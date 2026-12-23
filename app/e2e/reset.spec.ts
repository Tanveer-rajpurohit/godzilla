import { expect, test } from "./app";

test("the reset saves as you go and ends with a mission and quests", async ({ app, page }) => {
  const dialog = page.getByRole("dialog");
  await app.tab("You");
  await page.getByRole("button", { name: "Start the reset" }).click();
  const next = page.getByRole("button", { name: "Next", exact: true });
  await dialog.getByRole("textbox").fill("Same desk, same scroll");
  await next.click();
  await dialog.getByRole("textbox").fill("Up at seven, train, talk to people");
  await next.click();
  await expect(page.getByRole("heading", { name: /three alarms/ })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  // Closing in the middle of an answer keeps it.
  await page.getByRole("button", { name: "Start the reset" }).click();
  await next.click();
  await dialog.getByRole("textbox").fill("I refuse to hide");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("I refuse to hide")).toBeVisible();

  // Later the same day it continues where it stopped.
  await page.getByRole("button", { name: "Change my answers" }).click();
  await expect(page.getByRole("heading", { name: /What are you building/ })).toBeVisible();
  for (const answer of ["I am building a clear voice", "Speak with confidence", "Two-minute talk", "Train", "Speak", ""]) {
    await dialog.getByRole("textbox").fill(answer);
    await next.click();
  }
  await dialog.getByRole("textbox").fill("Never miss twice");
  await page.getByRole("button", { name: "Finish" }).click();

  await expect(page.getByRole("heading", { name: "Speak with confidence" })).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(2);
  await page.getByRole("checkbox", { name: "Train" }).click();
  await expect(page.getByText("1 of the last 84 days")).toBeVisible();
});
