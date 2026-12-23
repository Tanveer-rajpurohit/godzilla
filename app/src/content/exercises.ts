import type { ExerciseId } from "../backend";

// Videos were checked on 2026-12-23: each one exists and can be played.
// Keys match the Exercise enum in crates/core.
export interface Guide {
  name: string;
  video: string;
  by: string;
  /** Minutes and seconds. Kept short, so it can be watched before a set. */
  length: string;
  tips: [string, string, string];
}

const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export const exercises = {
  PushUp: { name: "Push-up", video: yt("y8I66lWtNB8"), by: "Born Fitness", length: "0:20", tips: ["Keep your body in one line", "Elbows about 45 degrees out", "Bring your chest to the ledge"] },
  BackpackRow: { name: "One-arm backpack row", video: yt("NKaFDVuMoQs"), by: "myFIT Personal Training", length: "0:41", tips: ["Other forearm on your front thigh", "Keep your back flat", "Pull to your hip and pause"] },
  BackpackPress: { name: "Backpack press", video: yt("rtN17U6ZMYg"), by: "Portland State Campus Rec", length: "0:32", tips: ["Keep your ribs down", "Press straight up", "Do not lean back"] },
  Dand: { name: "Dand", video: yt("CdH5dT12axE"), by: "Original Strength", length: "2:17", tips: ["Start with hips high", "Swoop your chest low", "Keep knees down at first"] },
  BagCarry: { name: "Bag carry", video: yt("rxCHqGoX-bg"), by: "MovementLink", length: "3:37", tips: ["Hug the bag high", "Walk tall", "Keep breathing"] },
  Plank: { name: "Plank", video: yt("pvIjsG5Svck"), by: "Children's Hospital Colorado", length: "1:06", tips: ["Squeeze your glutes", "Keep a straight line from head to heels", "Stop if your lower back sags or hurts"] },
  Baithak: { name: "Baithak", video: yt("vw2OT_-M8ek"), by: "Original Strength", length: "2:56", tips: ["Go only as deep as feels good", "Heels can stay down", "Keep a smooth pace"] },
  BackpackDeadlift: { name: "Backpack deadlift", video: yt("AwOmz1hk6FU"), by: "Building Might", length: "0:25", tips: ["Push your hips back", "Keep the bag close to your legs", "Keep your back flat"] },
  SplitSquat: { name: "Split squat", video: yt("4aqrcebiFZo"), by: "Born Fitness", length: "0:14", tips: ["Take a long step", "Lower your back knee", "Keep your front heel down"] },
  CalfRaise: { name: "Calf raise", video: yt("4HQ8Am9IuME"), by: "Mike Dewar", length: "0:47", tips: ["Stretch all the way down", "Pause at the top", "Do not bounce"] },
  SidePlank: { name: "Side plank", video: yt("s8Hh8UI0l_Q"), by: "Travis Tarrant", length: "2:00", tips: ["Elbow under your shoulder", "Lift your hips", "Knees down at first"] },
  SunSalutation: { name: "Sun salutation", video: yt("GCYlDTL7KVI"), by: "Learn in 3 minutes", length: "3:39", tips: ["Move slowly", "One breath for each move", "Never force a stretch"] },
  FaceDownYRaise: { name: "Face-down Y raise", video: yt("DQFTp5n0uh0"), by: "Your House Fitness", length: "0:45", tips: ["Thumbs up", "A small lift is enough", "Relax your neck"] },
  WallSlide: { name: "Wall slide", video: yt("9ZBOvVO9JFs"), by: "Nottingham Physio", length: "0:30", tips: ["Keep your ribs down", "Go slowly", "Stop before it pinches"] },
  ChinTuck: { name: "Chin tuck", video: yt("qfYcLXhCjWw"), by: "Potomac Valley Orthopaedic Associates", length: "1:29", tips: ["Pull your chin straight back", "Hold for 5 seconds", "Be gentle"] },
  ReverseFly: { name: "Bottle reverse fly", video: yt("kFbx_KdzUKY"), by: "OriGym", length: "0:53", tips: ["Push your hips back, back flat", "Soft elbows, open your arms wide", "Do not shrug or swing"] },
  SideRaise: { name: "Bottle side raise", video: yt("qPP9vJ03KSc"), by: "[P]rehab", length: "0:19", tips: ["Lift slightly in front of you", "Stop at shoulder height", "Lower for 2 seconds"] },
  BackpackCurl: { name: "Backpack curl", video: yt("cBSD6mQIPQk"), by: "Nuffield Health", length: "0:35", tips: ["Hold the bag by its top handle", "Elbows stay by your ribs", "Do not lean back"] },
  ReverseCrunch: { name: "Reverse crunch", video: yt("lmSP-c1X_iY"), by: "Bodybuilding.com", length: "0:42", tips: ["Curl your hips off the floor", "Do not swing your legs", "Lower slowly"] },
} satisfies Record<string, Guide>;

/** From this level the deadlift is on one leg, which needs its own video. */
const ONE_LEG_FROM = 4;
const oneLeg: Guide = {
  name: exercises.BackpackDeadlift.name,
  video: yt("Iok3nSFXLUU"),
  by: "The Barbell Physio",
  length: "0:15",
  tips: ["Fingertips on a wall for balance", "Hips stay level", "Keep your back flat"],
};

export const guideFor = (id: ExerciseId, level: number): Guide =>
  id === "BackpackDeadlift" && level >= ONE_LEG_FROM ? oneLeg : exercises[id];
