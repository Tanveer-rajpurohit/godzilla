import { clock, useCountdown } from "./useCountdown";

interface Props {
  endsAt: number;
  next: string;
  onEnd: () => void;
}

export function RestTimer({ endsAt, next, onEnd }: Props) {
  const left = useCountdown(endsAt, onEnd);
  return (
    <section className="rest" aria-label="Rest">
      <h2>Rest</h2>
      <p className="huge" role="timer">
        {clock(left)}
      </p>
      <p className="quiet">Breathe slowly. Next: {next}</p>
      <button type="button" className="main" onClick={onEnd}>
        Skip rest
      </button>
    </section>
  );
}
