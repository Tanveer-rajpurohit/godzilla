import { type PointerEvent, useState } from "react";
import { showDay } from "./backend";

interface Props {
  title: string;
  unit: string;
  points: { day: number; value: number }[];
}

const W = 320;
const H = 130;
const PAD = 12;

export function LineChart({ title, unit, points }: Props) {
  const [chosen, setChosen] = useState<number>();
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return <p className="quiet">The chart starts after two entries.</p>;

  const values = points.map((p) => p.value);
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const x = (day: number) => PAD + ((day - first.day) / (last.day - first.day)) * (W - PAD * 2);
  const y = (value: number) => H - PAD - ((value - low) / span) * (H - PAD * 2);
  const shown = points[chosen ?? points.length - 1] ?? last;

  const choose = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * W;
    const gaps = points.map((p) => Math.abs(x(p.day) - at));
    setChosen(gaps.indexOf(Math.min(...gaps)));
  };

  return (
    <figure className="chart">
      <figcaption>
        <strong>
          {shown.value} {unit}
        </strong>{" "}
        <span className="quiet">{showDay(shown.day)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}, from ${first.value} to ${last.value} ${unit}`} onPointerMove={choose} onPointerDown={choose} onPointerLeave={() => setChosen(undefined)}>
        <line className="axis" x1="0" x2={W} y1={H - 1} y2={H - 1} />
        {chosen !== undefined && <line className="axis" x1={x(shown.day)} x2={x(shown.day)} y1="0" y2={H} />}
        <polyline points={points.map((p) => `${x(p.day)},${y(p.value)}`).join(" ")} />
        <circle cx={x(shown.day)} cy={y(shown.value)} r="5" />
      </svg>
      <details>
        <summary>Show the numbers</summary>
        <table>
          <tbody>
            {points.toReversed().map((p) => (
              <tr key={p.day}>
                <th scope="row">{showDay(p.day)}</th>
                <td>
                  {p.value} {unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
