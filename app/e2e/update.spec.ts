import { expect, test } from "./app";

test("a newer version is offered, and the same one is not", async ({ app }) => {
  let page = await app.open();
  await expect(page.getByRole("heading", { name: "Upper body" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Update now" })).toHaveCount(0);
  await app.close();

  app.latest = "v99.0.0";
  page = await app.open();
  await expect(page.getByText("Version 99.0.0 is ready")).toBeVisible();
  await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
});
