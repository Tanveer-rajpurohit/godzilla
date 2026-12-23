import { useState } from "react";
import type { Item } from "./backend";
import { exercises } from "./content/exercises";
import { isHeld, levelLabel, unit } from "./content/levels";

interface Props {
  item: Item;
  busy: boolean;
  onLog: (amount: number) => void;
  onPain: () => void;
}

export function CurrentMove({ item, busy, onLog, onPain }: Props) {
  const guide = exercises[item.exercise];
  const [amount, setAmount] = useState(item.done.at(-1) ?? item.low);
  const step = isHeld(item.exercise) ? 5 : 1;
  const change = (by: number) => setAmount((a) => Math.min(999, Math.max(1, a + by)));

  return (
    <section className="current" aria-labelledby="move">
      <p className="quiet">
        Set {item.done.length + 1} of {item.sets}
      </p>
      <h2 id="move">{guide.name}</h2>
      <p>{levelLabel(item.exercise, item.level)}</p>

      <div className="stepper">
        <button type="button" onClick={() => change(-step)} aria-label="Less" disabled={amount <= 1}>
          −
        </button>
        <output className="huge" aria-live="polite">
          {amount}
        </output>
        <button type="button" onClick={() => change(step)} aria-label="More">
          +
        </button>
      </div>
      <p className="quiet">
        {unit(item.exercise)}. Aim for {item.low} to {item.high}
      </p>

      <button type="button" className="main" disabled={busy} onClick={() => onLog(amount)}>
        Set done
      </button>

      <ul className="tips">
        {guide.tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
      <button type="button" className="link" disabled={busy} onClick={onPain}>
        This hurts, stop this exercise
      </button>
    </section>
  );
}
