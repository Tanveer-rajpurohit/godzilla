import { expect, test } from "./app";

const reply = `SCORE: 8/10
POINTS: 2, 2, 1, 2, 1
GOOD: You kept going
MISTAKES:
- "I didn't saw it" -> "I didn't see it" (after did)
NEXT: Questions with did`;

test("read, copy the prompt, save the score, pass, and review the mistake tomorrow", async ({ app, page }) => {
  await app.tab("Learn");
  for (const course of ["English", "Think on the spot", "Talk with people, and girls", "Fix your life"]) {
    await expect(page.getByRole("heading", { name: course, exact: true })).toBeVisible();
  }
  // The next chapter is one tap away, and any other can be opened from its course.
  await expect(page.getByRole("region", { name: "Up next" })).toContainText("Stop translating");
  await page.getByRole("heading", { name: "Think on the spot" }).click();
  await page.getByRole("button", { name: "2. What, So what, Now what" }).click();
  await expect(page.getByText("chapter 2 of 6")).toBeVisible();
  await page.getByRole("button", { name: "All courses" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { name: "Stop translating" })).toBeInViewport();
  await page.getByRole("button", { name: "Practise it" }).click();
  await expect(page.getByRole("button", { name: "Save my score" })).toHaveCount(0);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async (text) => void ((window as unknown as { copied: string }).copied = text);
  });
  await page.getByRole("button", { name: "Copy the prompt" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toContain("Stop translating");

  await page.getByRole("textbox").fill("Great job!");
  await page.getByRole("button", { name: "Save my score" }).click();
  await expect(page.getByRole("alert")).toContainText("No score found");

  await page.getByRole("textbox").fill(reply);
  await page.getByRole("button", { name: "Save my score" }).click();
  await expect(page.getByLabel("Your score")).toContainText("8/10");
  await page.getByRole("button", { name: "Now do it in real life" }).click();
  await page.getByRole("checkbox").click();
  await expect(page.getByText("Chapter passed.")).toBeVisible();
  await page.getByRole("button", { name: "Next chapter" }).click();
  await expect(page.getByText("chapter 2 of 8")).toBeVisible();
  await page.getByRole("button", { name: "All courses" }).click();
  await expect(page.getByText("1 of 8 passed")).toBeVisible();

  await app.close();
  const tomorrow = await app.open({ date: "2026-12-22T09:00:00" });
  await app.tab("Learn");
  await tomorrow.getByRole("button", { name: "Show the answer" }).click();
  await expect(tomorrow.getByText("I didn't see it")).toBeVisible();
  await tomorrow.getByRole("button", { name: "I knew it" }).click();
  await expect(tomorrow.getByText("to review")).toHaveCount(0);
});
