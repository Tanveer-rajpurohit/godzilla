import { useCallback, useEffect, useState } from "react";
import monster from "./assets/monster.webp";
import { type Change, dayNumber, isDemo, type Item, send, type Today } from "./backend";
import { CurrentMove } from "./CurrentMove";
import { challenges, drills, kinds, levelLabel, unit } from "./content/levels";
import { exercises } from "./content/exercises";
import { RestTimer } from "./RestTimer";

const FULL_HEIGHT_DAYS = 30;
const finished = (item: Item) => item.pain || item.done.length >= item.sets;

export function App() {
  const [today, setToday] = useState<Today>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [restUntil, setRestUntil] = useState(0);

  const run = useCallback(async (change: Change) => {
    setBusy(true);
    try {
      const next = await send(change);
      setToday(next);
      setError("");
      return next;
    } catch (e) {
      setError(typeof e === "string" ? e : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  // Load now, and again when the app comes back on a new day.
  useEffect(() => {
    let day = dayNumber();
    void run(["today"]);
    const onShow = () => {
      if (document.visibilityState === "visible" && day !== dayNumber()) {
        day = dayNumber();
        setRestUntil(0);
        void run(["today"]);
      }
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [run]);

  const endRest = useCallback(() => setRestUntil(0), []);

  if (!today) {
    return (
      <main className="blank">
        {error && (
          <>
            <p role="alert">{error}</p>
            <button type="button" className="main" onClick={() => run(["today"])}>
              Try again
            </button>
          </>
        )}
      </main>
    );
  }

  const current = today.items.find((i) => !finished(i));

  const log = async (item: Item, amount: number) => {
    const next = await run(["log_set", { exercise: item.exercise, amount }]);
    if (next?.items.some((i) => !finished(i))) setRestUntil(Date.now() + item.restSeconds * 1000);
  };

  return (
    <div className="app">
      <header className="sky">
        <div className="streak">
          <p className="huge">{today.streak}</p>
          <p>{today.streak === 1 ? "day in a row" : "days in a row"}</p>
        </div>
        <img
          src={monster}
          alt=""
          style={{ "--sunk": 1 - Math.min(today.streak, FULL_HEIGHT_DAYS) / FULL_HEIGHT_DAYS } as React.CSSProperties}
        />
      </header>

      <main>
        <div className="title">
          <h1>{kinds[today.kind]}</h1>
          {isDemo && <span className="quiet">Demo</span>}
        </div>
        {error && <p role="alert">{error}</p>}

        {!current ? (
          <section className="current">
            <h2>Training done</h2>
            <p>Eat something with protein, then do your two quests.</p>
          </section>
        ) : restUntil ? (
          <RestTimer endsAt={restUntil} onEnd={endRest} />
        ) : (
          <CurrentMove
            key={`${current.exercise}-${current.done.length}`}
            item={current}
            busy={busy}
            onLog={(amount) => log(current, amount)}
            onPain={() => run(["set_pain", { exercise: current.exercise, on: true }])}
          />
        )}

        <ol className="moves" aria-label="Today's exercises">
          {today.items.map((item) => (
            <li key={item.exercise} aria-current={item === current ? "step" : undefined} data-done={finished(item)}>
              <div>
                <strong>{exercises[item.exercise].name}</strong>
                <span className="quiet">
                  {item.pain
                    ? "Stopped because it hurt"
                    : `${item.sets} × ${item.low} to ${item.high} ${unit(item.exercise)}, ${levelLabel(item.exercise, item.level).toLowerCase()}`}
                </span>
              </div>
              {item.done.length > 0 && <span className="done">{item.done.join(" ")}</span>}
              {item.pain ? (
                <button type="button" className="link" disabled={busy} onClick={() => run(["set_pain", { exercise: item.exercise, on: false }])}>
                  It's fine now
                </button>
              ) : (
                item.done.length > 0 && (
                  <button
                    type="button"
                    className="link"
                    disabled={busy}
                    aria-label={`Undo last set of ${exercises[item.exercise].name}`}
                    onClick={() => {
                      endRest();
                      void run(["undo_set", { exercise: item.exercise }]);
                    }}
                  >
                    Undo
                  </button>
                )
              )}
            </li>
          ))}
        </ol>
        <button type="button" className="link" disabled={busy} onClick={() => run(["set_minimum", { on: !today.minimum }])}>
          {today.minimum ? "I can do the full workout" : "Bad day? Do the bare minimum"}
        </button>

        <Quests today={today} busy={busy} run={run} />
      </main>
    </div>
  );
}

interface QuestProps {
  today: Today;
  busy: boolean;
  run: (change: Change) => Promise<Today | undefined>;
}

function Quests({ today, busy, run }: QuestProps) {
  const [fear, setFear] = useState(5);
  const [drill, how] = drills[today.drill];

  return (
    <section className="quests" aria-labelledby="quests">
      <h2 id="quests">Quests</h2>
      <label className="quest">
        <input type="checkbox" checked={today.spoke} disabled={busy} onChange={(e) => run(["set_spoke", { on: e.target.checked }])} />
        <span>
          <strong>{drill}</strong>
          <span className="quiet">{how}</span>
        </span>
      </label>

      <div className="social">
        <strong>{challenges[today.socialLevel - 1]}</strong>
        {today.socialDone === null ? (
          <>
            <label>
              How scary was it? <b>{fear}</b> out of 10
              <input type="range" min="0" max="10" value={fear} onChange={(e) => setFear(Number(e.target.value))} />
            </label>
            <div className="pair">
              <button type="button" className="main" disabled={busy} onClick={() => run(["log_social", { done: true, fear }])}>
                I did it
              </button>
              <button type="button" className="link" disabled={busy} onClick={() => run(["log_social", { done: false, fear }])}>
                Not today
              </button>
            </div>
          </>
        ) : (
          <p className="quiet">{today.socialDone ? "Done. That took courage." : "Skipped. Try again tomorrow."}</p>
        )}
      </div>
    </section>
  );
}
