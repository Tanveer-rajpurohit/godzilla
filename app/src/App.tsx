import { type CSSProperties, useEffect, useRef, useState } from "react";
import monster from "./assets/monster.webp";
import { exit, onBackButtonPress } from "@tauri-apps/api/app";
import { currentDay, send, type Today, turnDay } from "./backend";
import { Eat } from "./Eat";
import { Me } from "./Me";
import { type Tab, TabIcon } from "./TabIcon";
import { Train } from "./Train";
import { UpdateLine } from "./UpdateLine";
import { useScreen } from "./useScreen";

const FULL_HEIGHT_DAYS = 30;
/** Past midnight the app waits until it has been left alone this long. */
const IDLE_MS = 10 * 60_000;
const tabs: Tab[] = ["Train", "Eat", "You"];

export function App() {
  const { data: today, error, busy, run, reload } = useScreen("today");
  const [tab, setTab] = useState<Tab>("Train");
  const [restUntil, setRestUntil] = useState(0);
  const [demo, setDemo] = useState(false);
  const [day, setDay] = useState(currentDay);
  const main = useRef<HTMLElement>(null);
  const touched = useRef(0);

  useEffect(() => void send("is_demo", {}).then(setDemo), []);

  // Start fresh on a new day, but never in the middle of a late workout.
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
    setTab(next);
    void reload();
    main.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  };

  // Android's back button closes what is open, then returns to the first tab, then leaves.
  const back = useRef(() => {});
  back.current = () => {
    const close = document.querySelector<HTMLElement>("dialog[open] [data-back]") ?? document.querySelector<HTMLElement>("[data-back]");
    if (close) close.click();
    else if (tab !== "Train") open("Train");
    else void exit(0);
  };
  useEffect(() => {
    if (!/Android/.test(navigator.userAgent)) return;
    const listener = onBackButtonPress(() => back.current());
    return () => void listener.then((l) => l.unregister());
  }, []);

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
        <UpdateLine />
        {error && <p role="alert">{error}</p>}
        {tab === "Train" && <Train today={today} busy={busy} run={run} restUntil={restUntil} setRestUntil={setRestUntil} onOpen={open} />}
        {tab === "Eat" && <Eat />}
        {tab === "You" && <Me onChange={reload} />}
      </main>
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
