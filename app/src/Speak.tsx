import { useCallback, useEffect, useRef, useState } from "react";
import { type DrillId, type Media, problem, saveMedia, send, showDay, type Today } from "./backend";
import { challenges, drills, type Phase, shape } from "./content/speaking";
import { type Recording, startRecording } from "./recorder";
import { clock, useCountdown } from "./useCountdown";
import type { Run } from "./useScreen";

interface Props {
  today: Today;
  busy: boolean;
  run: Run<"today">;
  onWalkIn: () => void;
  /** Tells the app a practice is running, so it asks before leaving. */
  onPractice: (on: boolean) => void;
}

const CLIPS = "https://www.youtube.com/results?search_query=one+minute+english+speech+with+subtitles";

export function Speak({ today, busy, run, onWalkIn, onPractice }: Props) {
  const [id, setId] = useState<DrillId>(today.drill);
  const [phases, setPhases] = useState<Phase[]>();
  const [record, setRecord] = useState(true);
  const [note, setNote] = useState("");
  const [recordings, setRecordings] = useState<Media[]>([]);
  const [starting, setStarting] = useState(false);
  const recording = useRef<Recording>(undefined);
  const here = useRef(true);
  const drill = drills[id];

  const loadRecordings = useCallback(() => send("media", { kind: "recording" }).then(setRecordings, (e) => setNote(problem(e))), []);
  useEffect(() => {
    here.current = true;
    void loadRecordings();
    return () => {
      here.current = false;
      recording.current?.cancel();
    };
  }, [loadRecordings]);

  const start = async () => {
    setNote("");
    setStarting(true);
    if (record) {
      try {
        const mic = await startRecording();
        // The question about the microphone can outlive this screen.
        if (!here.current) return mic.cancel();
        recording.current = mic;
      } catch {
        setNote("Your microphone is off, so this will not be recorded. You can still practise.");
      }
    }
    setStarting(false);
    setPhases(drill.phases());
  };

  const practising = phases !== undefined;
  useEffect(() => {
    onPractice(practising);
    return () => onPractice(false);
  }, [practising, onPractice]);

  const cancel = () => {
    recording.current?.cancel();
    recording.current = undefined;
    setPhases(undefined);
  };

  const finish = async () => {
    const current = recording.current;
    recording.current = undefined;
    setPhases(undefined);
    await run("set_spoke", { on: true });
    if (!current) return;
    try {
      await saveMedia("recording", await current.stop());
      await loadRecordings();
    } catch (e) {
      setNote(problem(e));
    }
  };

  return (
    <>
      <div className="title">
        <h1>Speaking</h1>
        <button type="button" className="link" onClick={onWalkIn}>
          Before you walk in
        </button>
      </div>
      {note && <p role="alert">{note}</p>}

      {phases ? (
        <Drill phases={phases} onDone={finish} onCancel={cancel} />
      ) : (
        <section className="current">
          <p className="quiet">{today.spoke ? "Done today. Practise again if you like." : "Today's practice"}</p>
          <h2>{drill.name}</h2>
          <p>{drill.how}</p>
          {id === "CopySpeaker" && (
            <button type="button" className="link" onClick={() => void send("open_link", { url: CLIPS })}>
              Find a clip on YouTube
            </button>
          )}
          <label className="check">
            <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} />
            Record me. It stays on this device.
          </label>
          <button type="button" className="main" disabled={busy || starting} onClick={start}>
            Start
          </button>
          <div className="choices" role="group" aria-label="Choose a practice">
            {(Object.keys(drills) as DrillId[]).map((d) => (
              <button key={d} type="button" aria-pressed={d === id} onClick={() => setId(d)}>
                {drills[d].name}
              </button>
            ))}
          </div>
        </section>
      )}

      <Challenge today={today} busy={busy} run={run} />

      {recordings.length > 0 && (
        <section className="block" aria-labelledby="recordings">
          <h2 id="recordings">Hear yourself</h2>
          <p className="quiet">Your first recording and the latest 14 are kept.</p>
          <ul className="rows">
            {recordings.map((r, i) => (
              <Sound key={r.id} media={r} name={i === 0 ? `First, ${showDay(r.day)}` : showDay(r.day)} onDeleted={loadRecordings} />
            )).reverse()}
          </ul>
        </section>
      )}
    </>
  );
}

function Drill({ phases, onDone, onCancel }: { phases: Phase[]; onDone: () => void; onCancel: () => void }) {
  const [step, setStep] = useState(() => ({ index: 0, endsAt: Date.now() + phases[0]!.seconds * 1000 }));
  const phase = phases[step.index]!;
  const left = useCountdown(step.endsAt, () => {
    const next = phases[step.index + 1];
    if (next) setStep({ index: step.index + 1, endsAt: Date.now() + next.seconds * 1000 });
    else onDone();
  });

  return (
    <section className="rest" aria-label="Practice">
      <p className="quiet">
        {step.index + 1} of {phases.length}
      </p>
      <h2>{phase.label}</h2>
      {phase.topic && <p className="topic">{phase.topic}</p>}
      <p className="huge" role="timer">
        {clock(left)}
      </p>
      {phase.topic && (
        <dl className="shape">
          {shape.map(([name, how]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{how}</dd>
            </div>
          ))}
        </dl>
      )}
      <button type="button" className="main" onClick={onDone}>
        Finish now
      </button>
      <button type="button" className="link" onClick={onCancel}>
        Cancel, do not save
      </button>
    </section>
  );
}

function Challenge({ today, busy, run }: { today: Today; busy: boolean; run: Run<"today"> }) {
  const [fear, setFear] = useState(5);
  return (
    <section className="block" aria-labelledby="challenge">
      <p className="quiet">Today's challenge, level {today.socialLevel} of 6</p>
      <h2 id="challenge">{challenges[today.socialLevel - 1]}</h2>
      {today.socialDone === null ? (
        <>
          <label className="slider">
            How scary was it? <b>{fear}</b> out of 10
            <input type="range" min="0" max="10" value={fear} onChange={(e) => setFear(Number(e.target.value))} />
          </label>
          <div className="pair">
            <button type="button" className="main" disabled={busy} onClick={() => run("log_social", { done: true, fear })}>
              I did it
            </button>
            <button type="button" className="link" disabled={busy} onClick={() => run("log_social", { done: false, fear })}>
              Not today
            </button>
          </div>
        </>
      ) : (
        <>
          <p>{today.socialDone ? "Done. That took courage." : "Skipped. Try again tomorrow."}</p>
          {!today.socialDone && (
            <button type="button" className="link" disabled={busy} onClick={() => run("log_social", { done: true, fear })}>
              I did it after all
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Sound({ media, name, onDeleted }: { media: Media; name: string; onDeleted: () => void }) {
  const [url, setUrl] = useState("");
  const [sure, setSure] = useState(false);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  const play = async () => setUrl(URL.createObjectURL(new Blob([await send("read_media", { id: media.id })])));
  const remove = async () => {
    await send("delete_media", { id: media.id });
    onDeleted();
  };

  return (
    <li>
      <span>{name}</span>
      {url ? (
        <audio src={url} controls autoPlay />
      ) : (
        <button type="button" className="link" aria-label={`Play ${name}`} onClick={play}>
          Play
        </button>
      )}
      <button type="button" className="link" aria-label={sure ? `Really delete ${name}` : `Delete ${name}`} onClick={() => (sure ? void remove() : setSure(true))}>
        {sure ? "Really delete?" : "Delete"}
      </button>
    </li>
  );
}
