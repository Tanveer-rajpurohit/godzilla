import { useState } from "react";
import type { Item, Today } from "./backend";
import { exercises } from "./content/exercises";
import { kinds, levelLabel, unit, warmUp } from "./content/levels";
import { challenges, drills } from "./content/speaking";
import { CurrentMove } from "./CurrentMove";
import { Dialog } from "./Dialog";
import { Figure } from "./Figure";
import { Guide } from "./Guide";
import { RestTimer } from "./RestTimer";
import type { Run } from "./useScreen";
import { Week } from "./Week";

interface Props {
  today: Today;
  busy: boolean;
  run: Run<"today">;
  restUntil: number;
  setRestUntil: (at: number) => void;
  onOpen: (tab: "Speak" | "You") => void;
}

const finished = (item: Item) => item.pain || item.done.length >= item.sets;

export function Train({ today, busy, run, restUntil, setRestUntil, onOpen }: Props) {
  const [guide, setGuide] = useState<{ item: Item; video: boolean }>();
  const [warming, setWarming] = useState(false);
  const fresh = today.items.every((i) => i.done.length === 0);
  const current = today.items.find((i) => !finished(i));

  const log = async (item: Item, amount: number) => {
    const next = await run("log_set", { exercise: item.exercise, amount });
    if (next?.items.some((i) => !finished(i))) setRestUntil(Date.now() + item.restSeconds * 1000);
  };

  return (
    <>
      <h1>{kinds[today.kind]}</h1>
      {today.light && <p className="note">Light week: fewer sets, so your body catches up. This is part of getting stronger.</p>}
      {today.changed === "rest" && <p className="note">Easy today, because your muscles need the rest. Your normal plan continues tomorrow.</p>}
      {fresh && current && (
        <button type="button" className="link" onClick={() => setWarming(true)}>
          Warm up first, 5 minutes
        </button>
      )}
      {!current ? (
        <section className="current">
          <h2>Training done</h2>
          <p>Eat something with protein. {today.spoke ? "You have already practised speaking today." : "Now a few minutes of speaking."}</p>
          <button type="button" className="main" onClick={() => onOpen("Speak")}>
            Next: {today.spoke ? "today's challenge" : "speaking"}
          </button>
        </section>
      ) : restUntil ? (
        <RestTimer endsAt={restUntil} next={exercises[current.exercise].name} onEnd={() => setRestUntil(0)} />
      ) : (
        <CurrentMove
          key={`${current.exercise}-${current.done.length}`}
          item={current}
          busy={busy}
          onLog={(amount) => log(current, amount)}
          onPain={() => run("set_pain", { exercise: current.exercise, on: true })}
          onGuide={() => setGuide({ item: current, video: true })}
        />
      )}

      <ol className="moves" aria-label="Today's exercises">
        {today.items.map((item) => {
          const { name } = exercises[item.exercise];
          return (
            <li key={item.exercise} aria-current={item === current ? "step" : undefined} data-done={finished(item)}>
              <button type="button" className="open" onClick={() => setGuide({ item, video: false })}>
                <strong>{name}</strong>
                <span className="quiet">
                  {item.pain
                    ? "Stopped because it hurt. See a doctor if it stays."
                    : `${item.sets} × ${item.low} to ${item.high} ${unit(item.exercise)}, ${levelLabel(item.exercise, item.level).toLowerCase()}`}
                </span>
              </button>
              {item.done.length > 0 && <span className="done">{item.done.join(" ")}</span>}
              {item.pain ? (
                <button type="button" className="link" disabled={busy} onClick={() => run("set_pain", { exercise: item.exercise, on: false })}>
                  It's fine now
                </button>
              ) : (
                item.done.length > 0 && (
                  <button
                    type="button"
                    className="link"
                    disabled={busy}
                    aria-label={`Undo last set of ${name}`}
                    onClick={() => {
                      setRestUntil(0);
                      void run("undo_set", { exercise: item.exercise });
                    }}
                  >
                    Undo
                  </button>
                )
              )}
            </li>
          );
        })}
      </ol>
      {(current || today.minimum) && (
        <button type="button" className="link" disabled={busy} onClick={() => run("set_minimum", { on: !today.minimum })}>
          {today.minimum ? "I can do the full workout" : "Bad day? Do the bare minimum"}
        </button>
      )}
      <Week today={today} busy={busy} run={run} />
      <section className="block" aria-labelledby="quests">
        <h2 id="quests">Quests</h2>
        <ul className="moves" aria-labelledby="quests">
          <Quest name={drills[today.drill].name} about="Today's speaking practice" done={today.spoke} onOpen={() => onOpen("Speak")} />
          <Quest name={challenges[today.socialLevel - 1]!} about="Today's challenge with people" done={today.socialDone === true} onOpen={() => onOpen("Speak")} />
          {today.quests.map((q) => (
            <Quest key={q.text} name={q.text} about="Your own quest" done={q.done} onOpen={() => onOpen("You")} />
          ))}
        </ul>
      </section>
      {warming && (
        <Dialog title="Warm up" onClose={() => setWarming(false)}>
          <ol className="walk">
            {warmUp.map(([name, much]) => (
              <li key={name}>
                <strong>{name}</strong>
                <span>{much}</span>
              </li>
            ))}
          </ol>
          <Figure exercise="WallSlide" />
          <p className="quiet">The last one, wall slides: back to the wall, slide your arms up and down.</p>
          <button type="button" className="main" onClick={() => setWarming(false)}>
            I'm warm
          </button>
        </Dialog>
      )}
      {guide && <Guide item={guide.item} video={guide.video} onClose={() => setGuide(undefined)} />}
    </>
  );
}

function Quest({ name, about, done, onOpen }: { name: string; about: string; done: boolean; onOpen: () => void }) {
  return (
    <li data-done={done}>
      <button type="button" className="open" onClick={onOpen}>
        <strong>{name}</strong>
        <span className="quiet">{done ? "Done" : about}</span>
      </button>
    </li>
  );
}
