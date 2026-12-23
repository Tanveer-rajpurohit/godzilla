import { invoke } from "@tauri-apps/api/core";
import type { exercises } from "./content/exercises";
import type { Result } from "./learn/courses";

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

export type DrillId = "CopySpeaker" | "ThreeTwoOne" | "OnTheSpot" | "LookBack";

export interface Today {
  kind: "Upper" | "Legs" | "Easy";
  streak: number;
  minimum: boolean;
  items: Item[];
  drill: DrillId;
  spoke: boolean;
  socialLevel: number;
  socialDone: boolean | null;
  event: { name: string; daysLeft: number } | null;
  quests: { text: string; done: boolean }[];
  light: boolean;
  changed: "chosen" | "rest" | null;
}

export interface WeekDay {
  weekday: number;
  kind: Today["kind"];
  trained: boolean;
  items: Item[];
  blocked: string | null;
}

export interface Learning {
  chapters: { course: string; chapter: string; best: number | null; task: boolean }[];
  due: { id: number; said: string; better: string; why: string }[];
}

export interface Body {
  weights: { day: number; kg: number }[];
  status: "NeedMoreData" | "Steady" | "Dropping";
  target: number | null;
  left: number | null;
  eaten: { id: number; name: string; grams: number }[];
}

export interface Profile {
  feared: string;
  wanted: string;
  refuse: string;
  building: string;
  mission: string;
  boss: string;
  quests: string[];
  rule: string;
  eventName: string;
  eventDay: number | null;
}

export interface Me {
  profile: Profile;
  questsDone: number[];
  active: number[];
  history: { exercise: ExerciseId; day: number; total: number }[];
}

export interface Media {
  id: number;
  day: number;
}

export type MediaKind = "recording" | "photo";

type None = Record<string, never>;

/** Every command: what it needs, and what it gives back. */
export interface Commands {
  today: [None, Today];
  week: [None, WeekDay[]];
  choose_day: [{ weekday: number }, Today];
  log_set: [{ exercise: ExerciseId; amount: number }, Today];
  undo_set: [{ exercise: ExerciseId }, Today];
  set_pain: [{ exercise: ExerciseId; on: boolean }, Today];
  set_minimum: [{ on: boolean }, Today];
  set_spoke: [{ on: boolean }, Today];
  log_social: [{ done: boolean; fear: number }, Today];

  learning: [None, Learning];
  save_result: [{ course: string; chapter: string; reply: Result }, Learning];
  set_task: [{ course: string; chapter: string; on: boolean }, Learning];
  review: [{ id: number; knew: boolean }, Learning];

  body: [None, Body];
  log_weight: [{ kg: number }, Body];
  log_food: [{ name: string; grams: number }, Body];
  delete_food: [{ id: number }, Body];

  me: [None, Me];
  save_profile: [{ profile: Profile }, Me];
  set_quest: [{ number: number; on: boolean }, Me];

  media: [{ kind: MediaKind }, Media[]];
  read_media: [{ id: number }, ArrayBuffer];
  delete_media: [{ id: number }, null];

  backup: [None, string];
  open_link: [{ url: string }, null];
  is_demo: [None, boolean];
}

export type Command = keyof Commands;

export function send<C extends Command>(command: C, args: Commands[C][0]): Promise<Commands[C][1]> {
  return invoke(command, { day: currentDay(), ...args });
}

export async function saveMedia(kind: MediaKind, file: Blob): Promise<void> {
  const mime = file.type.split(";")[0]!;
  await invoke("save_media", await file.arrayBuffer(), { headers: { day: String(currentDay()), kind, mime } });
}

export async function restoreBackup(file: Blob): Promise<void> {
  await invoke("restore", await file.arrayBuffer());
}

/** Today as a day number, in the user's own time zone. */
export function dayNumber(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
}

let current = dayNumber();

/** The day the app is on. It can stay on yesterday for a while, see `turnDay`. */
export const currentDay = () => current;

/** Moves to the real date. Call it only when nobody is in the middle of something. */
export function turnDay(): boolean {
  if (current === dayNumber()) return false;
  current = dayNumber();
  return true;
}

export const showDay = (day: number) =>
  new Date(day * 86_400_000).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

/** The app sends plain sentences as errors. Messages about bad arguments are not meant for people. */
export const problem = (e: unknown) =>
  typeof e === "string" && !e.startsWith("invalid args") ? e : "Something went wrong. Please try again.";
