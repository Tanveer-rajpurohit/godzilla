import { invoke, isTauri } from "@tauri-apps/api/core";
import type { exercises } from "./content/exercises";
import { demo } from "./demo";

export type ExerciseId = keyof typeof exercises;

export interface Item {
  exercise: ExerciseId;
  sets: number;
  low: number;
  high: number;
  restSeconds: number;
  level: number;
  done: number[];
  pain: boolean;
}

export interface Today {
  kind: "Upper" | "Legs" | "Easy";
  streak: number;
  minimum: boolean;
  items: Item[];
  drill: "CopySpeaker" | "ThreeTwoOne" | "OnTheSpot" | "LookBack";
  spoke: boolean;
  socialLevel: number;
  socialDone: boolean | null;
}

export type Change =
  | ["today"]
  | ["log_set", { exercise: ExerciseId; amount: number }]
  | ["undo_set", { exercise: ExerciseId }]
  | ["set_pain", { exercise: ExerciseId; on: boolean }]
  | ["set_minimum", { on: boolean }]
  | ["set_spoke", { on: boolean }]
  | ["log_social", { done: boolean; fear: number }];

/** Today as a day number, in the user's own time zone. */
export function dayNumber(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
}

export const isDemo = !isTauri();

/** Every call changes one thing and returns the fresh Today screen. */
export function send([command, args]: Change): Promise<Today> {
  return isDemo ? demo([command, args] as Change) : invoke<Today>(command, { day: dayNumber(), ...args });
}
