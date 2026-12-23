import { useEffect, useState } from "react";
import { currentDay, problem, send, type Today, type WeekDay } from "./backend";
import { exercises } from "./content/exercises";
import { kinds, levelLabel, unit, weekdays } from "./content/levels";
import { Dialog } from "./Dialog";
import type { Run } from "./useScreen";

interface Props {
  today: Today;
  busy: boolean;
  run: Run<"today">;
}

/** 0 is Monday. Day 0 of the calendar was a Thursday. */
const todayIndex = () => (currentDay() + 3) % 7;

/** Look at any day of the week, and do a missed one today when that is safe. */
export function Week({ today, busy, run }: Props) {
  const [week, setWeek] = useState<WeekDay[]>();
  const [error, setError] = useState("");
  const [open, setOpen] = useState<number>();
  useEffect(() => void send("week", {}).then(setWeek, (e) => setError(problem(e))), [today]);

  if (!week) return error ? <p role="alert">{error}</p> : null;
  const shown = open === undefined ? undefined : week[open];

  const choose = async (weekday: number) => {
    if (await run("choose_day", { weekday })) setOpen(undefined);
  };

  return (
    <section className="block" aria-labelledby="week">
      <h2 id="week">This week</h2>
      <ol className="week">
        {week.map((d) => {
          const name = weekdays[d.weekday]!;
          return (
            <li key={d.weekday}>
              <button type="button" aria-current={d.weekday === todayIndex() ? "date" : undefined} aria-label={`${name}, ${kinds[d.kind]}${d.trained ? ", trained" : ""}`} onClick={() => setOpen(d.weekday)}>
                <strong>{name.slice(0, 3)}</strong>
                <span>{d.kind}</span>
                <i data-on={d.trained} />
              </button>
            </li>
          );
        })}
      </ol>
      {shown && (
        <Dialog title={weekdays[shown.weekday]!} onClose={() => setOpen(undefined)}>
          <p>{kinds[shown.kind]}</p>
          <ol className="moves">
            {shown.items.map((item) => (
              <li key={item.exercise}>
                <div>
                  <strong>{exercises[item.exercise].name}</strong>
                  <span className="quiet">
                    {item.sets} × {item.low} to {item.high} {unit(item.exercise)}, {levelLabel(item.exercise, item.level).toLowerCase()}
                  </span>
                </div>
              </li>
            ))}
          </ol>
          {shown.blocked ? (
            <p>{shown.blocked}</p>
          ) : (
            <>
              <p>Missed this one? You can do it today instead. The app keeps the days after it safe.</p>
              <button type="button" className="main" disabled={busy} onClick={() => choose(shown.weekday)}>
                Do this today
              </button>
            </>
          )}
        </Dialog>
      )}
    </section>
  );
}
