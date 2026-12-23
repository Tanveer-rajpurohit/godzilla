import { expect, test } from "./app";

test("shows days, a chart, and a countdown on the first screen", async ({ app, page }) => {
  await page.getByRole("button", { name: "Set done" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await app.tab("You");
  await expect(page.getByText("0 of the last 84 days")).toBeVisible();
  await expect(page.getByLabel("Exercise")).toHaveValue("PushUp");

  await page.getByRole("button", { name: "Add a day" }).click();
  await page.getByLabel("What is it?").fill("the big day");
  await page.getByLabel("Date").fill("2026-12-31");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("the big day, 31 Dec 2026")).toBeVisible();
  await app.tab("Train");
  await expect(page.getByText("10 days to the big day")).toBeVisible();

  await app.close();
  const wednesday = await app.open({ date: "2026-12-23T09:00:00" });
  await wednesday.getByRole("button", { name: "More" }).click();
  await wednesday.getByRole("button", { name: "Set done" }).click();
  await expect(wednesday.getByRole("timer")).toBeVisible();
  await app.tab("You");
  await expect(wednesday.getByRole("img", { name: "Push-up, total each workout, from 5 to 6 reps" })).toBeVisible();
});
