import { expect, test } from "./app";

test("warns when weight is falling, and refuses nonsense", async ({ app, page }) => {
  const save = async (kg: string) => {
    await app.tab("Eat");
    await app.page.getByLabel(/Weight today/).fill(kg);
    await app.page.getByRole("button", { name: "Save" }).click();
  };
  await save("6");
  await expect(page.getByRole("alert")).toContainText("from 30 to 250");
  await save("60,5");
  await expect(page.getByRole("alert")).toHaveCount(0);

  await app.close();
  const later = await app.open({ date: "2026-12-28T09:00:00" });
  await save("58");
  await expect(later.getByRole("alert")).toContainText("You are losing weight");
  await expect(later.getByRole("img", { name: "Weight, from 60.5 to 58 kg" })).toBeVisible();
});
