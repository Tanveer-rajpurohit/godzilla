import { getVersion } from "@tauri-apps/api/app";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { currentDay, type ExerciseId, type Me as MeData, type Media, problem, restoreBackup, saveMedia, send, showDay } from "./backend";
import { exercises } from "./content/exercises";
import { isHeld } from "./content/levels";
import { LineChart } from "./LineChart";
import { Reset } from "./Reset";
import { type Run, useScreen } from "./useScreen";

interface Props {
  /** Something the red side shows has changed, such as the streak or the countdown. */
  onChange: () => void;
}

export function Me({ onChange }: Props) {
  const { data, error, busy, run, reload } = useScreen("me");
  const [resetting, setResetting] = useState(false);
  const [restores, setRestores] = useState(0);
  if (!data) return error ? <p role="alert">{error}</p> : null;

  const { profile } = data;
  const quests = profile.quests.map((text, number) => ({ text, number })).filter((q) => q.text.trim());
  const started = Boolean(profile.refuse || profile.building || profile.mission);
  const change: Run<"me"> = async (command, args) => {
    const next = await run(command, args);
    if (next) onChange();
    return next;
  };

  return (
    <>
      <h1>You</h1>
      {error && <p role="alert">{error}</p>}

      <section className="current" aria-label="Mission">
        {started ? (
          <>
            <p className="quiet">This year</p>
            <h2>{profile.mission || profile.building}</h2>
            {profile.boss && <p>Boss fight this month: {profile.boss}</p>}
            {profile.refuse && <p>{profile.refuse}</p>}
            {profile.rule && <p>Rule: {profile.rule}</p>}
          </>
        ) : (
          <>
            <h2>Decide who you are becoming</h2>
            <p>One day of honest questions. You leave with a mission for the year, a boss fight for the month and small daily quests.</p>
          </>
        )}
        {quests.map(({ text, number }) => (
          <label className="check" key={number}>
            <input type="checkbox" checked={data.questsDone.includes(number)} disabled={busy} onChange={(e) => change("set_quest", { number, on: e.target.checked })} />
            {text}
          </label>
        ))}
        <button type="button" className={started ? "link" : "main"} onClick={() => setResetting(true)}>
          {started ? "Change my answers" : "Start the reset"}
        </button>
      </section>

      <Progress data={data} />
      <Countdown key={`day-${restores}`} data={data} busy={busy} run={change} />
      <Photos key={`photos-${restores}`} />
      <Backup
        onRestored={async () => {
          await reload();
          onChange();
          // Forget old dates and photos, which belong to the replaced data.
          setRestores((n) => n + 1);
        }}
      />

      <Version />

      {resetting && <Reset profile={profile} save={(p) => change("save_profile", { profile: p })} onClose={() => setResetting(false)} />}
    </>
  );
}

const WEEKS = 12;

function Progress({ data }: { data: MeData }) {
  const trained = [...new Set(data.history.map((h) => h.exercise))];
  const [chosen, setChosen] = useState<ExerciseId>();
  const exercise = chosen ?? trained[0];
  const today = currentDay();
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => today - WEEKS * 7 + 1 + i);
  const active = new Set(data.active);
  const count = days.filter((d) => active.has(d)).length;

  return (
    <section className="block" aria-labelledby="progress">
      <h2 id="progress">Progress</h2>
      <p>
        You showed up on {count} of the last {days.length} days.
      </p>
      <div className="heat" aria-hidden="true">
        {days.map((d) => (
          <i key={d} data-on={active.has(d)} title={showDay(d)} />
        ))}
      </div>
      {exercise && (
        <>
          <label>
            Exercise
            <select value={exercise} onChange={(e) => setChosen(e.target.value as ExerciseId)}>
              {trained.map((id) => (
                <option key={id} value={id}>
                  {exercises[id].name}
                </option>
              ))}
            </select>
          </label>
          <LineChart
            key={exercise}
            title={`${exercises[exercise].name}, total each workout`}
            unit={isHeld(exercise) ? "seconds" : "reps"}
            points={data.history.filter((h) => h.exercise === exercise).map((h) => ({ day: h.day, value: h.total }))}
          />
        </>
      )}
    </section>
  );
}

function Countdown({ data, busy, run }: { data: MeData; busy: boolean; run: Run<"me"> }) {
  const { profile } = data;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.eventName);
  const [date, setDate] = useState(profile.eventDay === null ? "" : new Date(profile.eventDay * 86_400_000).toISOString().slice(0, 10));

  const save = async (eventName: string, eventDay: number | null) => {
    if (await run("save_profile", { profile: { ...profile, eventName, eventDay } })) setEditing(false);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save(name.trim(), Math.floor(Date.parse(date) / 86_400_000));
  };
  const remove = () => {
    setName("");
    setDate("");
    void save("", null);
  };

  return (
    <section className="block" aria-labelledby="countdown">
      <h2 id="countdown">Count down to a day</h2>
      {editing ? (
        <form className="fields" onSubmit={submit}>
          <label>
            What is it?
            <input value={name} maxLength={60} required pattern=".*\S.*" onChange={(e) => setName(e.target.value)} placeholder="The wedding" />
          </label>
          <label>
            Date
            <input type="date" value={date} required onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="pair">
            <button type="submit" className="main" disabled={busy}>
              Save
            </button>
            {profile.eventDay !== null && (
              <button type="button" className="link" disabled={busy} onClick={remove}>
                Remove
              </button>
            )}
          </div>
        </form>
      ) : (
        <>
          <p>{profile.eventDay === null ? "It shows on the first screen, so you know how long you have." : `${profile.eventName}, ${showDay(profile.eventDay)}`}</p>
          <button type="button" className="link" onClick={() => setEditing(true)}>
            {profile.eventDay === null ? "Add a day" : "Change the day"}
          </button>
        </>
      )}
    </section>
  );
}

const PHOTO_SIZE = 1280;

/** Makes the photo smaller, which also removes the place and time stored inside it. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_SIZE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no image"))), "image/jpeg", 0.85));
}

function Photos() {
  const [photos, setPhotos] = useState<Media[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(() => send("media", { kind: "photo" }).then(setPhotos, (e) => setError(problem(e))), []);
  useEffect(() => void load(), [load]);

  const add = async (file: File | undefined) => {
    if (!file) return;
    try {
      await saveMedia("photo", await shrink(file));
      setError("");
      await load();
    } catch (e) {
      setError(typeof e === "string" ? e : "That photo could not be opened. Try a JPG or PNG.");
    }
  };

  const first = photos[0];
  const latest = photos.length > 1 ? photos.at(-1) : undefined;
  return (
    <section className="block" aria-labelledby="posture">
      <h2 id="posture">Posture photo</h2>
      <p>Once a month, stand side-on and take a photo. It never leaves this device.</p>
      {error && <p role="alert">{error}</p>}
      <div className="photos">
        {first && <Photo key={first.id} media={first} name="First" onDeleted={load} />}
        {latest && <Photo key={latest.id} media={latest} name="Latest" onDeleted={load} />}
      </div>
      <label className="file">
        Add a photo
        <input type="file" accept="image/*" onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
    </section>
  );
}

function Photo({ media, name, onDeleted }: { media: Media; name: string; onDeleted: () => void }) {
  const [url, setUrl] = useState("");
  const [sure, setSure] = useState(false);
  useEffect(() => {
    let made = "";
    let gone = false;
    void send("read_media", { id: media.id }).then((bytes) => {
      if (gone) return;
      made = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" }));
      setUrl(made);
    });
    return () => {
      gone = true;
      URL.revokeObjectURL(made);
    };
  }, [media.id]);

  return (
    <figure>
      {url && <img src={url} alt={`${name} posture photo, ${showDay(media.day)}`} />}
      <figcaption>
        {name}, {showDay(media.day)}
      </figcaption>
      <button type="button" className="link" onClick={() => (sure ? void send("delete_media", { id: media.id }).then(onDeleted) : setSure(true))}>
        {sure ? "Really delete?" : `Delete ${name.toLowerCase()} photo`}
      </button>
    </figure>
  );
}

function Backup({ onRestored }: { onRestored: () => Promise<void> }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();

  const attempt = async (work: () => Promise<string>) => {
    setMessage("");
    setError("");
    try {
      setMessage(await work());
    } catch (e) {
      setError(problem(e));
    }
  };

  return (
    <section className="block" aria-labelledby="backup">
      <h2 id="backup">Backup</h2>
      <p>One file with everything: workouts, food, weight and photos. Keep a copy somewhere safe, and use it to move to a new phone or PC.</p>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <button type="button" className="second" onClick={() => attempt(async () => `Saved to ${await send("backup", {})}`)}>
        Save a backup
      </button>
      {file ? (
        <>
          <p>Replace everything in the app with {file.name}?</p>
          <div className="pair">
            <button
              type="button"
              className="main"
              onClick={() =>
                attempt(async () => {
                  setFile(undefined);
                  await restoreBackup(file);
                  await onRestored();
                  return "Your backup is back.";
                })
              }
            >
              Replace
            </button>
            <button type="button" className="link" onClick={() => setFile(undefined)}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <label className="file">
          Restore a backup
          {/* No file type: Android closes the app when it does not know the ending. */}
          <input type="file" onChange={(e) => { setFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      )}
    </section>
  );
}

function Version() {
  const [version, setVersion] = useState("");
  useEffect(() => void getVersion().then(setVersion), []);
  return <p className="block quiet">Version {version}. New versions show up here by themselves.</p>;
}
