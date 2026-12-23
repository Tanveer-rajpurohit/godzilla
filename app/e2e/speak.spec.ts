import { expect, test } from "./app";

test("practise, record, play it back and delete it", async ({ app, page }) => {
  await app.tab("Speak");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText(/^(6:00|5:5\d)$/);
  await page.clock.runFor(3000);
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Finish now" }).click();
  await expect(page.getByText("Done today")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  await page.getByRole("button", { name: /^Play First/ }).click();
  const audio = page.locator("audio");
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.readyState)).toBeGreaterThan(1);
  await page.getByRole("button", { name: /^Delete First/ }).click();
  await page.getByRole("button", { name: /^Really delete/ }).click();
  await expect(page.getByRole("heading", { name: "Hear yourself" })).toHaveCount(0);
});

test("no microphone is fine", async ({ app, page }) => {
  await app.tab("Speak");
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText(/will not be recorded/)).toBeVisible();
  await page.clock.runFor(361_000);
  await expect(page.getByText("Done today")).toBeVisible();
});

test("the social challenge is saved", async ({ app, page }) => {
  await app.tab("Speak");
  await expect(page.getByRole("heading", { name: "Make eye contact and greet someone" })).toBeVisible();
  await page.getByRole("slider").fill("3");
  await page.getByRole("button", { name: "I did it" }).click();
  await expect(page.getByText("That took courage")).toBeVisible();
});

test("leaving in the middle asks first, and the microphone goes off", async ({ app, page }) => {
  await page.evaluate(() => {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const mics: MediaStream[] = ((window as unknown as { mics: MediaStream[] }).mics = []);
    navigator.mediaDevices.getUserMedia = async (c) => {
      const stream = await real(c);
      mics.push(stream);
      return stream;
    };
  });
  const live = () => page.evaluate(() => (window as unknown as { mics: MediaStream[] }).mics.flatMap((s) => s.getTracks()).filter((t) => t.readyState === "live").length);
  await app.tab("Speak");
  await page.getByRole("button", { name: "Start", exact: true }).dblclick();
  await expect(page.getByRole("timer")).toBeVisible();
  expect(await live()).toBe(1);

  await app.tab("Eat");
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await app.tab("Eat");
  await page.getByRole("button", { name: "Stop and leave" }).click();
  await expect(page.getByRole("heading", { name: "Food and weight" })).toBeVisible();
  await expect.poll(live).toBe(0);
});
