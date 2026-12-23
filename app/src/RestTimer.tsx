import { useEffect, useState } from "react";

interface Props {
  endsAt: number;
  onEnd: () => void;
}

/** Counts to a fixed end time, so it stays right when the phone was locked. */
export function RestTimer({ endsAt, onEnd }: Props) {
  const [left, setLeft] = useState(() => secondsLeft(endsAt));

  useEffect(() => {
    const tick = () => {
      const now = secondsLeft(endsAt);
      setLeft(now);
      if (now === 0) {
        navigator.vibrate?.(400);
        onEnd();
      }
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt, onEnd]);

  return (
    <section className="rest" aria-label="Rest">
      <h2>Rest</h2>
      <p className="huge" role="timer">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </p>
      <p className="quiet">Breathe slowly. The next set waits for you.</p>
      <button type="button" className="main" onClick={onEnd}>
        Skip rest
      </button>
    </section>
  );
}

const secondsLeft = (endsAt: number) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
