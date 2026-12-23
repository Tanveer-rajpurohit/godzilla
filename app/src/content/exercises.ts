// Videos were checked on 2026-12-23: each one exists and can be played.
// Keys match the Exercise enum in crates/core.
export interface Guide {
  name: string;
  video: string;
  by: string;
  tips: [string, string, string];
}

const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export const exercises = {
  PushUp: { name: "Push-up", video: yt("y8I66lWtNB8"), by: "Born Fitness", tips: ["Keep your body in one line", "Elbows about 45 degrees out", "Bring your chest to the ledge"] },
  BackpackRow: { name: "Backpack row", video: yt("i1insIGkHUc"), by: "PrimeMVMNT", tips: ["Keep your back flat", "Pull to your belly button", "Pause at the top"] },
  BackpackPress: { name: "Backpack press", video: yt("rtN17U6ZMYg"), by: "Portland State Campus Rec", tips: ["Keep your ribs down", "Press straight up", "Do not lean back"] },
  Dand: { name: "Dand", video: yt("CdH5dT12axE"), by: "Original Strength", tips: ["Start with hips high", "Swoop your chest low", "Keep knees down at first"] },
  BagCarry: { name: "Bag carry", video: yt("rxCHqGoX-bg"), by: "MovementLink", tips: ["Hug the bag high", "Walk tall", "Keep breathing"] },
  Plank: { name: "Plank", video: yt("HAfPYPN60As"), by: "Dr Rachana Jain", tips: ["Elbows under shoulders", "Squeeze your glutes", "Do not let your hips sag"] },
  Baithak: { name: "Baithak", video: yt("vw2OT_-M8ek"), by: "Original Strength", tips: ["Go only as deep as feels good", "Swing your arms", "Keep a smooth pace"] },
  BackpackDeadlift: { name: "Backpack deadlift", video: yt("AwOmz1hk6FU"), by: "Building Might", tips: ["Push your hips back", "Keep the bag close to your legs", "Keep your back flat"] },
  SplitSquat: { name: "Split squat", video: yt("4aqrcebiFZo"), by: "Born Fitness", tips: ["Take a long step", "Lower your back knee", "Keep your front heel down"] },
  CalfRaise: { name: "Calf raise", video: yt("4HQ8Am9IuME"), by: "Mike Dewar", tips: ["Stretch all the way down", "Pause at the top", "Do not bounce"] },
  SidePlank: { name: "Side plank", video: yt("s8Hh8UI0l_Q"), by: "Travis Tarrant", tips: ["Elbow under your shoulder", "Lift your hips", "Knees down at first"] },
  SunSalutation: { name: "Sun salutation", video: yt("GCYlDTL7KVI"), by: "Learn in 3 minutes", tips: ["Move slowly", "One breath for each move", "Never force a stretch"] },
  FaceDownYRaise: { name: "Face-down Y raise", video: yt("DQFTp5n0uh0"), by: "Your House Fitness", tips: ["Thumbs up", "A small lift is enough", "Relax your neck"] },
  WallSlide: { name: "Wall slide", video: yt("9ZBOvVO9JFs"), by: "Nottingham Physio", tips: ["Keep your ribs down", "Go slowly", "Stop before it pinches"] },
  ChinTuck: { name: "Chin tuck", video: yt("gIBoxQ6AlS0"), by: "PostureFlow", tips: ["Pull your chin straight back", "Hold for 5 seconds", "Be gentle"] },
} satisfies Record<string, Guide>;
