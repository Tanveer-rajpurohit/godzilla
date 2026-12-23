import { describe, expect, test } from "vitest";
import { exercises } from "./content/exercises";
import { ARM, bend, bodyAt, LEG, moves, neckOf, type Point } from "./pose";

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test("every exercise has a figure", () => {
  expect(Object.keys(moves).sort()).toEqual(Object.keys(exercises).sort());
});

describe.each(Object.entries(moves))("%s", (_, move) => {
  test("hands and feet can reach where they should be", () => {
    for (const pose of [move.start, move.end]) {
      const neck = neckOf(pose, move.torso);
      for (const hand of [pose.hand, pose.hand2]) if (hand) expect(distance(neck, hand)).toBeLessThanOrEqual(ARM * 2 + 1.5);
      for (const foot of [pose.foot, pose.foot2]) if (foot) expect(distance(pose.hip, foot)).toBeLessThanOrEqual(LEG * 2 + 1.5);
    }
  });

  test("nothing goes through the floor", () => {
    for (let t = 0; t <= 1; t += 0.1) {
      const { head, back, arm, leg, arm2, leg2 } = bodyAt(move, t);
      const points = [head, ...back, ...arm, ...leg, ...(arm2 ?? []), ...(leg2 ?? [])];
      for (const [, y] of points) expect(y).toBeLessThanOrEqual(101);
    }
  });

  test("the start and end look different", () => {
    expect(bodyAt(move, 0)).not.toEqual(bodyAt(move, 1));
  });
});

test("a limb keeps its length, even when the target is too far", () => {
  for (const target of [[10, 5], [100, 100], [0, 0]] as Point[]) {
    const [a, b, c] = bend([0, 0], target, 17, 1);
    expect(distance(a, b)).toBeCloseTo(17, 1);
    expect(distance(b, c)).toBeCloseTo(17, 1);
  }
});
