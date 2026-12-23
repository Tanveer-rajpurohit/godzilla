import { gsap } from "gsap";
import { useEffect, useMemo, useState } from "react";
import type { ExerciseId } from "./backend";
import { exercises } from "./content/exercises";
import { bodyAt, type Move, moves, type Point } from "./pose";

const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The top of the drawing, so floor exercises do not leave an empty space above. */
const highest = (move: Move) =>
  Math.floor(
    Math.min(
      ...[0, 0.25, 0.5, 0.75, 1].flatMap((t) => {
        const { head, arm, arm2, leg } = bodyAt(move, t);
        return [head[1], leg[1][1], leg[2][1], arm[2][1] + (move.bag?.[1] ?? 0), arm2?.[2][1] ?? 100];
      }),
      move.solid?.[1] ?? 100,
    ) - 12,
  );

export function Figure({ exercise }: { exercise: ExerciseId }) {
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const move = moves[exercise];
  const [t, setT] = useState(0);

  useEffect(() => {
    if (still) return;
    const state = { t: 0 };
    const tween = gsap.to(state, {
      t: 1,
      duration: move.pace ?? 1.1,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
      repeatDelay: move.pace && move.pace < 1 ? 0 : 0.25,
      onUpdate: () => setT(state.t),
    });
    return () => void tween.kill();
  }, [move, still]);

  const label = `Stick figure doing: ${exercises[exercise].name}`;
  if (still) {
    return (
      <div className="figure still" role="img" aria-label={`${label}, start and end`}>
        <Body move={move} t={0} />
        <Body move={move} t={1} />
      </div>
    );
  }
  return (
    <div className="figure" role="img" aria-label={label}>
      <Body move={move} t={t} />
    </div>
  );
}

function Body({ move, t }: { move: Move; t: number }) {
  const { head, back, arm, leg, arm2, leg2 } = bodyAt(move, t);
  const hand = arm[2];
  const [bx, by, bw, bh] = move.bag ?? [0, 0, 0, 0];
  const top = highest(move);
  const feet = [leg[2], leg2?.[2]].filter((foot) => foot !== undefined);

  return (
    <svg viewBox={move.view ?? `0 ${top} 160 ${104 - top}`} aria-hidden="true">
      {move.solid && <rect className="solid" x={move.solid[0]} y={move.solid[1]} width={move.solid[2]} height={move.solid[3]} />}
      <line className="floor" x1="0" x2="160" y1="101.5" y2="101.5" />
      <g className="far">
        {arm2 && <polyline points={line(arm2)} />}
        {leg2 && <polyline points={line(leg2)} />}
      </g>
      <g className="near">
        <polyline points={line(leg)} />
        <polyline points={line(back)} />
        {feet.map((foot, i) => {
          const toe: Point | false = move.toe ?? (move.standing === true && [foot[0] + 8, foot[1]]);
          return toe && <polyline key={i} points={line([foot, toe])} />;
        })}
        <circle cx={head[0]} cy={head[1]} r="7" />
      </g>
      {move.bag && <rect className="bag" x={hand[0] + bx} y={hand[1] + by} width={bw} height={bh} rx="3" />}
      {move.both && arm2 && <rect className="bag" x={arm2[2][0] + bx} y={arm2[2][1] + by} width={bw} height={bh} rx="3" />}
      <g className="near">
        <polyline points={line(arm)} />
      </g>
    </svg>
  );
}
