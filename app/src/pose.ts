import type { ExerciseId } from "./backend";

export type Point = [number, number];

/** Where the body is at one moment. The floor is at y = 100 and the person faces right. */
export interface Pose {
  hip: Point;
  /** Degrees the back leans forward from standing straight. */
  lean: number;
  hand: Point;
  foot: Point;
  hand2?: Point;
  foot2?: Point;
  /** Head centre, measured from the neck. */
  head?: Point;
}

export interface Move {
  start: Pose;
  end: Pose;
  /** Which way each elbow and knee bends: 1 or -1. */
  elbow?: number;
  elbow2?: number;
  knee?: number;
  /** A shorter back, for someone bent over and facing you. */
  torso?: number;
  /** The same thing in the other hand, such as two bottles. */
  both?: boolean;
  /** A bag held in the hand: x and y from the hand, then width and height. */
  bag?: [number, number, number, number];
  /** Something solid: x, y, width, height. */
  solid?: [number, number, number, number];
  standing?: boolean;
  /** Toes stay here while the heel moves. */
  toe?: Point;
  view?: string;
  /** Seconds for one way. */
  pace?: number;
}

export const TORSO = 34;
export const ARM = 17;
export const LEG = 22;
const HEAD = 10;

/** A straight body from the toes up, for push-ups and planks. */
const straight = (foot: Point, degrees: number, hand: Point, more: Partial<Pose> = {}): Pose => {
  const a = (degrees * Math.PI) / 180;
  return { hip: [foot[0] + 43.9 * Math.cos(a), foot[1] - 43.9 * Math.sin(a)], lean: 90 - degrees, foot, hand, ...more };
};

const stand = (more: Partial<Pose> = {}): Pose => ({ hip: [80, 54.1], lean: 0, foot: [80, 98], hand: [83, 54], ...more });

export const moves: Record<ExerciseId, Move> = {
  PushUp: {
    start: straight([22, 98], 41, [86, 80]),
    end: straight([22, 98], 21, [86, 80]),
    solid: [78, 80, 40, 20],
  },
  BackpackRow: {
    start: { hip: [48, 60], lean: 62, foot: [58, 98], hand: [78, 77], hand2: [66, 74] },
    end: { hip: [48, 60], lean: 62, foot: [58, 98], hand: [63, 61], hand2: [66, 74] },
    bag: [-9, 0, 18, 20],
    standing: true,
  },
  BackpackPress: { start: stand({ hand: [92, 20] }), end: stand({ hand: [83, -11] }), bag: [-11, -18, 22, 18], standing: true },
  Dand: {
    start: { hip: [56, 66], lean: 120, foot: [26, 98], hand: [112, 98] },
    end: { hip: [68, 89], lean: 58, foot: [26, 98], hand: [112, 98] },
    pace: 1.8,
  },
  BagCarry: {
    start: stand({ hip: [80, 56], foot: [68, 98], foot2: [92, 98], hand: [97, 42] }),
    end: stand({ hip: [80, 56], foot: [92, 98], foot2: [68, 98], hand: [97, 42] }),
    bag: [-12, -16, 22, 30],
    standing: true,
    pace: 0.7,
  },
  Plank: { start: straight([24, 98], 12.8, [116, 98]), end: straight([24, 98], 13.8, [116, 98]), pace: 1.6 },
  Baithak: {
    start: stand(),
    end: { hip: [64, 84], lean: 26, foot: [80, 98], hand: [108, 60] },
    standing: true,
  },
  BackpackDeadlift: {
    start: { hip: [58, 62], lean: 56, foot: [74, 98], hand: [86, 76] },
    end: { hip: [74, 54.1], lean: 0, foot: [74, 98], hand: [80, 54] },
    bag: [-10, 0, 20, 20],
    standing: true,
  },
  SplitSquat: {
    start: { hip: [74, 64], lean: 0, foot: [100, 98], foot2: [50, 98], hand: [80, 60] },
    end: { hip: [74, 77], lean: 0, foot: [100, 98], foot2: [50, 98], hand: [80, 73] },
    standing: true,
  },
  CalfRaise: {
    start: { hip: [79, 50.1], lean: 0, foot: [79, 94], hand: [83, 50] },
    end: { hip: [81, 36.1], lean: 0, foot: [81, 80], hand: [85, 36] },
    toe: [89, 88],
    solid: [84, 90, 40, 10],
  },
  SidePlank: {
    start: { hip: [67.8, 95], lean: 66, foot: [24, 98], hand: [112, 99], hand2: [97, 50] },
    end: { hip: [66.2, 86], lean: 81, foot: [24, 98], hand: [112, 99], hand2: [101, 48] },
  },
  SunSalutation: {
    start: stand({ hand: [86, -11] }),
    end: { hip: [72, 56], lean: 126, foot: [80, 98], hand: [98, 98] },
    standing: true,
    pace: 2.4,
  },
  FaceDownYRaise: {
    start: { hip: [66, 96], lean: 90, foot: [22.1, 97], hand: [133, 97] },
    end: { hip: [66, 96], lean: 88, foot: [22.1, 97], hand: [130, 80] },
  },
  WallSlide: {
    start: { hip: [80, 54.7], lean: 0, foot: [87, 98], foot2: [73, 98], hand: [103, 6], hand2: [57, 6] },
    end: { hip: [80, 54.7], lean: 0, foot: [87, 98], foot2: [73, 98], hand: [92, -9], hand2: [68, -9] },
    elbow2: -1,
    solid: [30, -22, 100, 122],
  },
  ReverseFly: {
    start: { hip: [80, 55], lean: 0, foot: [88, 98], foot2: [72, 98], hand: [86, 72], hand2: [74, 72], head: [0, 3] },
    end: { hip: [80, 55], lean: 0, foot: [88, 98], foot2: [72, 98], hand: [112, 36], hand2: [48, 36], head: [0, 3] },
    torso: 12,
    elbow: -1,
    bag: [-3, -5, 6, 14],
    both: true,
  },
  SideRaise: {
    start: { hip: [80, 55], lean: 0, foot: [86, 98], foot2: [74, 98], hand: [93, 52], hand2: [67, 52] },
    end: { hip: [80, 55], lean: 0, foot: [86, 98], foot2: [74, 98], hand: [113, 22], hand2: [47, 22] },
    elbow: -1,
    bag: [-3, -5, 6, 14],
    both: true,
  },
  BackpackCurl: { start: stand({ hand: [86, 53] }), end: stand({ hand: [95, 27] }), bag: [-8, 0, 18, 18], standing: true },
  ReverseCrunch: {
    start: { hip: [80, 95], lean: -90, foot: [104, 97], hand: [77, 98] },
    end: { hip: [79, 86], lean: -105, foot: [92, 50], hand: [77, 98] },
    elbow: -1,
    pace: 1.4,
  },
  ChinTuck: {
    start: stand({ hip: [73, 54.1], foot: [73, 98], hand: [76, 54], head: [9, -8] }),
    end: stand({ hip: [73, 54.1], foot: [73, 98], hand: [76, 54], head: [1, -11] }),
    solid: [58, -22, 6, 122],
    view: "40 -8 80 64",
    standing: true,
  },
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPoint = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** Bends a two-part limb so it reaches the target. Both parts always keep their length. */
export function bend(from: Point, target: Point, part: number, way: number): [Point, Point, Point] {
  const dx = target[0] - from[0];
  const dy = target[1] - from[1];
  const wanted = Math.hypot(dx, dy);
  const reach = Math.min(wanted, part * 2 - 0.01);
  const ux = wanted ? dx / wanted : 1;
  const uy = wanted ? dy / wanted : 0;
  const side = Math.sqrt(part ** 2 - (reach / 2) ** 2) * way;
  return [
    from,
    [from[0] + (ux * reach) / 2 - uy * side, from[1] + (uy * reach) / 2 + ux * side],
    [from[0] + ux * reach, from[1] + uy * reach],
  ];
}

export function neckOf(pose: Pick<Pose, "hip" | "lean">, torso = TORSO): Point {
  const a = (pose.lean * Math.PI) / 180;
  return [pose.hip[0] + torso * Math.sin(a), pose.hip[1] - torso * Math.cos(a)];
}

/** The whole body at `t`, from 0 (start) to 1 (end). */
export function bodyAt(move: Move, t: number) {
  const { start, end } = move;
  const hip = mixPoint(start.hip, end.hip, t);
  const lean = mix(start.lean, end.lean, t);
  const neck = neckOf({ hip, lean }, move.torso);
  const a = (lean * Math.PI) / 180;
  const along: Point = [HEAD * Math.sin(a), -HEAD * Math.cos(a)];
  const head = mixPoint(start.head ?? along, end.head ?? along, t);
  const limb = (from: Point, a: Point | undefined, b: Point | undefined, part: number, way: number) =>
    a && b && bend(from, mixPoint(a, b, t), part, way);
  const arm = bend(neck, mixPoint(start.hand, end.hand, t), ARM, move.elbow ?? 1);
  const leg = bend(hip, mixPoint(start.foot, end.foot, t), LEG, move.knee ?? -1);
  return {
    head: [neck[0] + head[0], neck[1] + head[1]] as Point,
    back: [neck, hip] as Point[],
    arm,
    leg,
    arm2: limb(neck, start.hand2, end.hand2, ARM, move.elbow2 ?? 1),
    leg2: limb(hip, start.foot2, end.foot2, LEG, move.knee ?? -1),
  };
}
