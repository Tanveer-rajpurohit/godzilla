import path from "node:path";
import { expect, test } from "./app";

test("leg days have the posture routine", async ({ app }) => {
  const page = await app.open({ date: "2026-12-22T09:00:00" });
  for (const name of ["Face-down Y raise", "Wall slide", "Chin tuck"]) await expect(page.getByText(name)).toBeVisible();
});

test("photos are kept on the device, compared, and deleted", async ({ app, page }) => {
  await app.tab("You");
  const add = page.getByLabel("Add a photo");
  const photo = path.resolve("app-icon.png");
  await add.setInputFiles(photo);
  await expect(page.getByRole("img", { name: /^First posture photo/ })).toBeVisible();
  await add.setInputFiles(photo);
  await expect(page.getByRole("img", { name: /^Latest posture photo/ })).toBeVisible();
  await page.getByRole("button", { name: "Delete latest photo" }).click();
  await page.getByRole("button", { name: "Really delete?" }).click();
  await expect(page.getByRole("img", { name: /^Latest/ })).toHaveCount(0);

  await add.setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("not a photo") });
  await expect(page.getByRole("alert")).toContainText("could not be opened");
});
