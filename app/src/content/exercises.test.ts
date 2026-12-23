import { expect, test } from "vitest";
import { exercises, guideFor } from "./exercises";
import { levelLabel } from "./levels";

test("every video is short enough to watch before a set", () => {
  for (const [id, { length }] of Object.entries(exercises)) {
    const [minutes = 0, seconds = 0] = length.split(":").map(Number);
    expect(minutes * 60 + seconds, id).toBeLessThanOrEqual(4 * 60);
  }
});

test("the bag stops at 15 kg and then slows down", () => {
  expect(levelLabel("BackpackRow", 0)).toBe("5 kg in the bag");
  expect(levelLabel("BackpackRow", 10)).toBe("15 kg in the bag");
  expect(levelLabel("BackpackRow", 11)).toBe("15 kg in the bag, lower for 4 seconds");
  expect(levelLabel("BackpackRow", 12)).toBe("15 kg in the bag, and pause for 2 seconds");
});

test("the deadlift moves to one leg, with its own video", () => {
  expect(levelLabel("BackpackDeadlift", 3)).toBe("15 kg in the bag");
  expect(levelLabel("BackpackDeadlift", 4)).toContain("One leg, hand on a wall, 5 kg");
  expect(levelLabel("BackpackDeadlift", 9)).toContain("15 kg");
  expect(guideFor("BackpackDeadlift", 4).video).not.toBe(guideFor("BackpackDeadlift", 3).video);
});
