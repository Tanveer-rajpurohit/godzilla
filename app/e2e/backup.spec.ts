import { expect, test } from "./app";

test("save, change something, restore, and refuse a bad file", async ({ app, page }) => {
  await page.getByRole("button", { name: "Set done" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await app.tab("You");
  await page.getByRole("button", { name: "Add a day" }).click();
  await page.getByLabel("What is it?").fill("the big day");
  await page.getByLabel("Date").fill("2026-12-31");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("the big day, 31 Dec 2026")).toBeVisible();
  await page.getByRole("button", { name: "Save a backup" }).click();
  const message = page.getByText(/^Saved to/);
  await expect(message).toBeVisible();
  const file = (await message.innerText()).replace("Saved to ", "");

  await app.tab("Train");
  await page.getByRole("button", { name: "Undo last set of Push-up" }).click();
  await expect(page.getByText("Set 1 of 3")).toBeVisible();

  await app.tab("You");
  await page.getByRole("button", { name: "Change the day" }).click();
  await page.getByLabel("What is it?").fill("something else");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByLabel("Add a photo").setInputFiles("app-icon.png");
  await expect(page.getByRole("img", { name: /^First posture photo/ })).toBeVisible();
  await page.getByLabel("Restore a backup").setInputFiles({ name: "bad.godzilla", mimeType: "", buffer: Buffer.from("hello") });
  await page.getByRole("button", { name: "Replace" }).click();
  await expect(page.getByRole("alert")).toContainText("Your data was not changed");

  await page.getByLabel("Restore a backup").setInputFiles(file);
  await page.getByRole("button", { name: "Replace" }).click();
  await expect(page.getByText("Your backup is back.")).toBeVisible();
  await expect(page.getByRole("img", { name: /posture photo/ })).toHaveCount(0);
  await expect(page.getByText("the big day, 31 Dec 2026")).toBeVisible();
  await app.tab("Train");
  await expect(page.getByText("Set 2 of 3")).toBeVisible();
});
