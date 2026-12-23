import type { ExerciseId } from "../backend";

// The highest level of each exercise is set by `top_level` in crates/core/src/training.rs.

const pushUp = ["Hands on a kitchen counter", "Hands on a fixed ledge, about 60 cm high", "Hands on a fixed step, about 30 cm high", "Hands on the floor", "Feet on a fixed step, about 30 cm high"];
const HEAVIEST = 15;
/** One more kg each level up to 15, then slower. A bag is not made for more. */
const bag = (startKg: number) => (level: number) => {
  const kg = startKg + level;
  if (kg <= HEAVIEST) return `${kg} kg in the bag`;
  return `${HEAVIEST} kg in the bag, ${["lower for 4 seconds", "and pause for 2 seconds"][Math.min(kg - HEAVIEST, 2) - 1]}`;
};
const bottles = ["Two half-full 1 litre bottles", "Two full 1 litre bottles", "Full bottles, hold 2 seconds at the top", "Two 2 litre bottles"];
const steps = (names: string[]) => (level: number) => names[Math.min(level, names.length - 1)]!;
/** Bodyweight first, then a bag that gains 1 kg a level. */
const thenBag = (names: string[]) => (level: number) =>
  level < names.length ? names[level]! : `Hug a ${3 + level - names.length} kg bag`;

const labels: Record<ExerciseId, (level: number) => string> = {
  PushUp: steps(pushUp),
  BackpackRow: bag(5),
  BackpackPress: bag(4),
  Dand: steps(["Knees down", "Knees down, slower", "Knees up"]),
  BagCarry: bag(8),
  Plank: steps(["On your elbows", "Elbows under your eyes, glutes squeezed", "Elbows a hand further forward", "Elbows forward, feet on a fixed step"]),
  Baithak: thenBag(["Hold a door frame for balance", "No support"]),
  BackpackDeadlift: steps([
    ...[8, 10, 12, 15].map((kg) => `${kg} kg in the bag`),
    ...[5, 7, 9, 11, 13, 15].map((kg) => `One leg, hand on a wall, ${kg} kg in the bag, reps each leg`),
  ]),
  SplitSquat: thenBag(["One hand on a wall", "No support"]),
  CalfRaise: thenBag(["Both feet, hand on a wall", "One foot at a time"]),
  SidePlank: steps(["Knees down", "Legs straight", "Top leg lifted"]),
  SunSalutation: steps(["Slow and easy"]),
  FaceDownYRaise: steps(["Arms only", "Hold 3 seconds at the top"]),
  WallSlide: steps(["Back on the wall"]),
  ChinTuck: steps(["Standing at a wall"]),
  ReverseFly: steps(bottles),
  SideRaise: steps(bottles),
  BackpackCurl: bag(4),
  ReverseCrunch: steps(["Feet tap the floor each time", "Feet stay off the floor", "Lower for 3 seconds", "Straighter legs"]),
};

const held = new Set<ExerciseId>(["BagCarry", "Plank", "SidePlank"]);
const eachSide = new Set<ExerciseId>(["SplitSquat", "SidePlank", "BackpackRow"]);

export const levelLabel = (exercise: ExerciseId, level: number) => labels[exercise](level);
export const unit = (exercise: ExerciseId) =>
  `${held.has(exercise) ? "seconds" : exercise === "SunSalutation" ? "rounds" : "reps"}${eachSide.has(exercise) ? " each side" : ""}`;
export const isHeld = (exercise: ExerciseId) => held.has(exercise);

export const kinds = { Upper: "Upper body", Legs: "Legs", Easy: "Easy day" } as const;

export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export const warmUp = [
  ["March on the spot", "1 minute"],
  ["Big arm circles", "10 each way"],
  ["Easy squats", "10"],
  ["Lean forward from the hips, back flat", "10"],
  ["Wall slides", "10, slowly"],
] as const;
