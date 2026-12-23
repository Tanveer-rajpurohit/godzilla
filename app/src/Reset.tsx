import { useState } from "react";
import type { Profile } from "./backend";
import { Dialog } from "./Dialog";

type Field = "feared" | "wanted" | "refuse" | "building" | "mission" | "boss" | "rule" | 0 | 1 | 2;

interface Step {
  part: string;
  question: string;
  hint: string;
  field?: Field;
}

export const steps: Step[] = [
  { part: "Morning", field: "feared", question: "It is five years from now and nothing changed. Describe an ordinary Tuesday.", hint: "Where do you wake up? How does your body feel? Who do you talk to? Be honest, nobody else reads this." },
  { part: "Morning", field: "wanted", question: "Now describe the Tuesday you want.", hint: "Same day, same details. What does that person do before noon?" },
  { part: "Daytime", question: "Set three alarms at odd times today.", hint: "At each one ask yourself: am I moving towards the life I want, or away from it? Come back here in the evening." },
  { part: "Evening", field: "refuse", question: "What do you refuse to become? One line.", hint: "I refuse to be the quiet one who watches." },
  { part: "Evening", field: "building", question: "What are you building? One line.", hint: "I am building a strong body and a clear voice." },
  { part: "Evening", field: "mission", question: "Your mission for one year", hint: "What must be true in a year for you to say it worked?" },
  { part: "Evening", field: "boss", question: "Your boss fight for this month", hint: "One hard thing that proves you moved. Give a two-minute talk to friends." },
  { part: "Evening", field: 0, question: "First daily quest", hint: "Small enough for a bad day." },
  { part: "Evening", field: 1, question: "Second daily quest", hint: "Something that makes your boss fight easier." },
  { part: "Evening", field: 2, question: "Third daily quest, if you want one", hint: "Two is enough. Leave it empty if you like." },
  { part: "Evening", field: "rule", question: "One rule you will not break", hint: "Never miss twice." },
];

const read = (p: Profile, field: Field | undefined) => (field === undefined ? "" : typeof field === "number" ? (p.quests[field] ?? "") : p[field]);

const write = (p: Profile, field: Field | undefined, value: string): Profile => {
  if (field === undefined) return p;
  if (typeof field === "number") return { ...p, quests: [0, 1, 2].map((i) => (i === field ? value : (p.quests[i] ?? ""))) };
  return { ...p, [field]: value };
};

/** Continue at the first unanswered question, because this takes a whole day. */
const resumeAt = (p: Profile) => {
  const empty = steps.findIndex((s) => s.field !== undefined && s.field !== 2 && !read(p, s.field));
  // The daytime step comes right before the first evening question.
  return empty === 3 ? 2 : Math.max(0, empty);
};

interface Props {
  profile: Profile;
  save: (profile: Profile) => Promise<unknown>;
  onClose: () => void;
}

export function Reset({ profile, save, onClose }: Props) {
  const [index, setIndex] = useState(() => resumeAt(profile));
  const [draft, setDraft] = useState(profile);
  const [failed, setFailed] = useState(false);
  const step = steps[index]!;
  const last = index === steps.length - 1;

  const go = async (to: number) => {
    // Show the next question at once, so fast typing never lands in the old one.
    if (to < steps.length) setIndex(to);
    const saved = await save(draft);
    setFailed(!saved);
    if (saved && to >= steps.length) onClose();
  };

  const close = async () => {
    const saved = await save(draft);
    setFailed(!saved);
    if (saved) onClose();
  };

  return (
    <Dialog title="One day to reset" onClose={() => void close()}>
      <p className="quiet">
        {step.part}, step {index + 1} of {steps.length}
      </p>
      <form onSubmit={(e) => { e.preventDefault(); void go(index + 1); }}>
        {step.field === undefined ? (
          <>
            <h3>{step.question}</h3>
            <p>{step.hint}</p>
          </>
        ) : (
          <label>
            <h3>{step.question}</h3>
            <span className="quiet">{step.hint}</span>
            <textarea key={index} autoFocus rows={index < 2 ? 6 : 2} maxLength={1500} value={read(draft, step.field)} onChange={(e) => setDraft(write(draft, step.field, e.target.value))} />
          </label>
        )}
        {failed && <p role="alert">That was not saved. Your answer is still here, so press Next to try again.</p>}
        <div className="pair">
          <button type="submit" className="main">
            {last ? "Finish" : "Next"}
          </button>
          {index > 0 && (
            <button type="button" className="link" onClick={() => void go(index - 1)}>
              Back
            </button>
          )}
        </div>
      </form>
      <p className="quiet">
        Your answers are saved as you go. If this brings up heavy feelings, stop and talk to someone you trust.
      </p>
    </Dialog>
  );
}
