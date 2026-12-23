import { type CSSProperties, useEffect, useRef, useState } from "react";
import monster from "./assets/monster.webp";
import { currentDay, send, type Today, turnDay } from "./backend";
import { walkIn } from "./content/speaking";
import { Dialog } from "./Dialog";
import { Eat } from "./Eat";
import { Learn } from "./Learn";
import { Me } from "./Me";
import { Speak } from "./Speak";
import { type Tab, TabIcon } from "./TabIcon";
import { Train } from "./Train";
import { useScreen } from "./useScreen";

const FULL_HEIGHT_DAYS = 30;
/** Past midnight the app waits until it has been left alone this long. */
const IDLE_MS = 10 * 60_000;
const tabs: Tab[] = ["Train", "Speak", "Learn", "Eat", "You"];

export function App() {
  const { data: today, error, busy, run, reload } = useScreen("today");
  const [tab, setTab] = useState<Tab>("Train");
  const [restUntil, setRestUntil] = useState(0);
  const [walking, setWalking] = useState(false);
  const [demo, setDemo] = useState(false);
  const [day, setDay] = useState(currentDay);
  const [practising, setPractising] = useState(false);
  const [leavingTo, setLeavingTo] = useState<Tab>();
  const main = useRef<HTMLElement>(null);
  const touched = useRef(0);

  useEffect(() => void send("is_demo", {}).then(setDemo), []);

  // Start fresh on a new day, but never in the middle of a late workout or practice.
  useEffect(() => {
    const touch = () => void (touched.current = Date.now());
    const check = () => {
      if (Date.now() - touched.current < IDLE_MS || !turnDay()) return;
      setDay(currentDay());
      setRestUntil(0);
      void reload();
    };
    const id = setInterval(check, 30_000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    document.addEventListener("pointerdown", touch);
    document.addEventListener("keydown", touch);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
      document.removeEventListener("pointerdown", touch);
      document.removeEventListener("keydown", touch);
    };
  }, [reload]);

  const open = (next: Tab) => {
    if (practising && next !== tab && !leavingTo) return setLeavingTo(next);
    if (practising && next === tab) return;
    setLeavingTo(undefined);
    setTab(next);
    void reload();
    main.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  };

  if (!today) {
    return (
      <main className="blank">
        {error && (
          <>
            <p role="alert">{error}</p>
            <button type="button" className="main" onClick={reload}>
              Try again
            </button>
          </>
        )}
      </main>
    );
  }

  return (
    <div className="app" data-tab={tab}>
      <Sky today={today} />
      <nav aria-label="Main" style={{ "--at": tabs.indexOf(tab) } as CSSProperties}>
        {tabs.map((name) => (
          <button key={name} type="button" aria-current={name === tab ? "page" : undefined} onClick={() => open(name)}>
            <TabIcon name={name} />
            {name}
          </button>
        ))}
      </nav>
      <main ref={main} key={day}>
        {demo && <p className="quiet demo">Demo with sample data. Nothing here touches your real data.</p>}
        {error && <p role="alert">{error}</p>}
        {tab === "Train" && <Train today={today} busy={busy} run={run} restUntil={restUntil} setRestUntil={setRestUntil} onOpen={open} />}
        {tab === "Speak" && <Speak today={today} busy={busy} run={run} onPractice={setPractising} />}
        {tab === "Learn" && <Learn />}
        {tab === "Eat" && <Eat />}
        {tab === "You" && <Me onChange={reload} />}
        {tab === "Train" && (
          <button type="button" className="link" onClick={() => setWalking(true)}>
            Going to meet people? Read this first
          </button>
        )}
      </main>
      {leavingTo && (
        <Dialog title="Stop practising?" onClose={() => setLeavingTo(undefined)}>
          <p>This practice will not be saved.</p>
          <div className="pair">
            <button type="button" className="main" onClick={() => setLeavingTo(undefined)}>
              Keep going
            </button>
            <button type="button" className="link" onClick={() => open(leavingTo)}>
              Stop and leave
            </button>
          </div>
        </Dialog>
      )}
      {walking && (
        <Dialog title="Before you walk in" onClose={() => setWalking(false)}>
          <ol className="walk">
            {walkIn.map(([step, how]) => (
              <li key={step}>
                <strong>{step}</strong>
                <span>{how}</span>
              </li>
            ))}
          </ol>
          <p>If they give short answers or turn away, say "Nice talking to you" and go. That is fine.</p>
        </Dialog>
      )}
    </div>
  );
}

function Sky({ today }: { today: Today }) {
  const { streak, event } = today;
  const sunk = 1 - Math.min(streak, FULL_HEIGHT_DAYS) / FULL_HEIGHT_DAYS;
  return (
    <header className="sky">
      <div className="streak">
        <p className="huge">{streak}</p>
        <p>{streak === 1 ? "day in a row" : "days in a row"}</p>
        {event && <p>{event.daysLeft === 0 ? `Today: ${event.name}` : `${event.daysLeft} ${event.daysLeft === 1 ? "day" : "days"} to ${event.name}`}</p>}
      </div>
      <img src={monster} alt="" style={{ "--sunk": sunk } as CSSProperties} />
    </header>
  );
}
