import type { Change, Item, Today } from "./backend";

// Sample data for the browser demo. It lives in memory and never touches real data.
// The real rules are in crates/core; this only remembers taps.
const item = (exercise: Item["exercise"], sets: number, low: number, high: number, restSeconds: number, level = 0): Item => ({
  exercise, sets, low, high, restSeconds, level, done: [], pain: false,
});

const state: Today = {
  kind: "Upper",
  streak: 12,
  minimum: false,
  items: [
    item("PushUp", 3, 5, 8, 120, 1),
    item("BackpackRow", 3, 8, 12, 90, 2),
    item("BackpackPress", 3, 8, 12, 90),
    item("Dand", 2, 4, 6, 120),
    item("BagCarry", 3, 20, 40, 90),
    item("Plank", 3, 20, 30, 60),
  ],
  drill: "CopySpeaker",
  spoke: false,
  socialLevel: 2,
  socialDone: null,
};

export async function demo(change: Change): Promise<Today> {
  const find = (id: string) => state.items.find((i) => i.exercise === id)!;
  switch (change[0]) {
    case "log_set": find(change[1].exercise).done.push(change[1].amount); break;
    case "undo_set": find(change[1].exercise).done.pop(); break;
    case "set_pain": find(change[1].exercise).pain = change[1].on; break;
    case "set_minimum": state.minimum = change[1].on; break;
    case "set_spoke": state.spoke = change[1].on; break;
    case "log_social": state.socialDone = change[1].done; break;
  }
  const view = structuredClone(state);
  if (view.minimum) view.items = view.items.slice(0, 2).map((i) => ({ ...i, sets: 1 }));
  return view;
}
