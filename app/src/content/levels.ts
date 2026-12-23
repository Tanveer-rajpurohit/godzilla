import type { ExerciseId } from "../backend";

const pushUp = ["Hands on a kitchen counter", "Hands on a low, solid ledge", "Hands on the floor", "Feet on a step"];
const bag = (startKg: number) => (level: number) => `${startKg + level} kg in the bag`;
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
  Plank: steps(["On your elbows", "Squeeze harder", "Feet on a step"]),
  Baithak: thenBag(["Hold a door frame for balance", "No support"]),
  BackpackDeadlift: bag(8),
  SplitSquat: thenBag(["One hand on a wall", "No support"]),
  CalfRaise: thenBag(["Both feet, hand on a wall", "One foot at a time"]),
  SidePlank: steps(["Knees down", "Legs straight", "Top leg lifted"]),
  SunSalutation: steps(["Slow and easy"]),
  FaceDownYRaise: steps(["Arms only", "Hold 3 seconds at the top"]),
  WallSlide: steps(["Back on the wall"]),
  ChinTuck: steps(["Standing at a wall"]),
};

const held = new Set<ExerciseId>(["BagCarry", "Plank", "SidePlank"]);
const eachSide = new Set<ExerciseId>(["SplitSquat", "SidePlank"]);

export const levelLabel = (exercise: ExerciseId, level: number) => labels[exercise](level);
export const unit = (exercise: ExerciseId) =>
  `${held.has(exercise) ? "seconds" : exercise === "SunSalutation" ? "rounds" : "reps"}${eachSide.has(exercise) ? " each side" : ""}`;
export const isHeld = (exercise: ExerciseId) => held.has(exercise);

export const kinds = { Upper: "Upper body", Legs: "Legs", Easy: "Easy Sunday" } as const;
