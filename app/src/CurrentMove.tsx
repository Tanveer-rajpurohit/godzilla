import { useEffect, useState } from "react";
import type { Item } from "./backend";
import { exercises } from "./content/exercises";
import { isHeld, levelLabel, unit } from "./content/levels";
import { Figure } from "./Figure";

interface Props {
  item: Item;
  busy: boolean;
  onLog: (amount: number) => void;
  onPain: () => void;
  onGuide: (video: boolean) => void;
}

export function CurrentMove({ item, busy, onLog, onPain, onGuide }: Props) {
  const guide = exercises[item.exercise];
  const held = isHeld(item.exercise);
  const [amount, setAmount] = useState(item.done.at(-1) ?? item.low);
  const [startedAt, setStartedAt] = useState(0);
  const step = held ? 5 : 1;
  const change = (by: number) => setAmount((a) => Math.min(999, Math.max(1, a + by)));

  // A hold counts up by itself, so nobody has to count while shaking.
  useEffect(() => {
    if (!startedAt) return;
    const tick = () => setAmount(Math.min(999, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [startedAt]);

  return (
    <section className="current" aria-labelledby="move">
      <Figure exercise={item.exercise} />
      <p className="quiet">
        Set {item.done.length + 1} of {item.sets}
      </p>
      <h2 id="move">{guide.name}</h2>
      <p>{levelLabel(item.exercise, item.level)}</p>
      <div className="pair">
        <button type="button" className="link" onClick={() => onGuide(true)}>
          Watch video
        </button>
        <button type="button" className="link" onClick={() => onGuide(false)}>
          How to do it
        </button>
      </div>

      <div className="stepper">
        <button type="button" onClick={() => change(-step)} aria-label="Less" disabled={amount <= 1 || startedAt > 0}>
          −
        </button>
        <output className="huge" aria-live={startedAt ? "off" : "polite"}>
          {amount}
        </output>
        <button type="button" onClick={() => change(step)} aria-label="More" disabled={startedAt > 0}>
          +
        </button>
      </div>
      <p className="quiet">
        {unit(item.exercise)}. Aim for {item.low} to {item.high}
      </p>

      {held && !startedAt ? (
        <>
          <button type="button" className="main" onClick={() => setStartedAt(Date.now())}>
            Start timer
          </button>
          <button type="button" className="link" disabled={busy} onClick={() => onLog(amount)}>
            I timed it myself, save {amount} seconds
          </button>
        </>
      ) : (
        <button type="button" className="main" disabled={busy || amount < 1} onClick={() => onLog(amount)}>
          Set done
        </button>
      )}
      <button type="button" className="link" disabled={busy} onClick={onPain}>
        This hurts, stop this exercise
      </button>
    </section>
  );
}
