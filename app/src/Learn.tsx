import { useEffect, useRef, useState } from "react";
import { type Learning, send } from "./backend";
import { buildPrompt, type Chapter, type Course, courses, parseResult, type Result } from "./learn/courses";
import { type Run, useScreen } from "./useScreen";

const PASS = 7;

interface Place {
  course: Course;
  index: number;
}

function progress(data: Learning, course: Course, chapter: Chapter) {
  const saved = data.chapters.find((c) => c.course === course.id && c.chapter === chapter.title);
  const best = saved?.best ?? null;
  const task = saved?.task ?? false;
  return { best, task, passed: task && best !== null && best >= PASS };
}

export function Learn() {
  const { data, error, busy, run } = useScreen("learning");
  const [place, setPlace] = useState<Place>();
  if (!data) return error ? <p role="alert">{error}</p> : null;

  if (place) {
    return (
      <Lesson
        key={`${place.course.id}-${place.index}`}
        {...place}
        data={data}
        busy={busy}
        error={error}
        run={run}
        onBack={() => setPlace(undefined)}
        onNext={() => setPlace({ ...place, index: place.index + 1 })}
      />
    );
  }

  const all = courses.map((course) => ({ course, states: course.chapters.map((chapter) => progress(data, course, chapter)) }));
  const left = all.filter(({ states }) => states.some((s) => !s.passed));
  // Carry on with a course that was started, before opening a new one.
  const now = left.find(({ states }) => states.some((s) => s.task || s.best !== null)) ?? left[0];
  const index = now ? now.states.findIndex((s) => !s.passed) : 0;
  const chapter = now?.course.chapters[index];

  return (
    <>
      <h1>Courses</h1>
      {error && <p role="alert">{error}</p>}
      {data.due[0] && <Review key={data.due[0].id} mistake={data.due[0]} count={data.due.length} busy={busy} run={run} />}
      {now && chapter ? (
        <section className={data.due[0] ? "block" : "current"} aria-label="Up next">
          <p className="quiet">
            Up next: {now.course.title}, chapter {index + 1} of {now.states.length}
          </p>
          <h2>{chapter.title}</h2>
          <p>{chapter.remember}</p>
          <button type="button" className={data.due[0] ? "second" : "main"} onClick={() => setPlace({ course: now.course, index })}>
            {now.states[index]!.best !== null || now.states[index]!.task ? "Carry on" : "Start"}
          </button>
        </section>
      ) : (
        <p>You passed every chapter. Open any of them to practise again.</p>
      )}
      <div className="courses">
        {all.map(({ course, states }) => {
          const passed = states.filter((s) => s.passed).length;
          return (
            <details key={course.id} name="course">
              <summary>
                <h2>{course.title}</h2>
                <span className="quiet">
                  {passed} of {states.length} passed
                </span>
                <span className="parts" aria-hidden="true">
                  {states.map((s, i) => (
                    <i key={course.chapters[i]!.title} data-on={s.passed} />
                  ))}
                </span>
              </summary>
              <ol className="moves chapters">
                {course.chapters.map(({ title }, i) => (
                  <li key={title}>
                    <button type="button" className="open" onClick={() => setPlace({ course, index: i })}>
                      <strong>
                        {i + 1}. {title}
                      </strong>
                    </button>
                    {states[i]!.best !== null && <span className="done">{states[i]!.best}/10</span>}
                  </li>
                ))}
              </ol>
            </details>
          );
        })}
      </div>
    </>
  );
}

function Review({ mistake, count, busy, run }: { mistake: Learning["due"][number]; count: number; busy: boolean; run: Run<"learning"> }) {
  const [shown, setShown] = useState(false);
  return (
    <section className="current" aria-label="Review a mistake">
      <p className="quiet">{count === 1 ? "1 mistake to review" : `${count} mistakes to review`}</p>
      <h2>Say this correctly</h2>
      <p className="topic">{mistake.said}</p>
      {shown ? (
        <>
          <p className="topic better">{mistake.better}</p>
          {mistake.why && <p className="quiet">Why: {mistake.why}</p>}
          <div className="pair">
            <button type="button" className="main" disabled={busy} onClick={() => run("review", { id: mistake.id, knew: true })}>
              I knew it
            </button>
            <button type="button" className="link" disabled={busy} onClick={() => run("review", { id: mistake.id, knew: false })}>
              I forgot
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="main" onClick={() => setShown(true)}>
          Show the answer
        </button>
      )}
    </section>
  );
}

interface LessonProps extends Place {
  data: Learning;
  busy: boolean;
  error: string;
  run: Run<"learning">;
  onBack: () => void;
  onNext: () => void;
}

const steps = ["Learn", "Practise", "Real life"] as const;

function Lesson({ course, index, data, busy, error, run, onBack, onNext }: LessonProps) {
  const chapter = course.chapters[index]!;
  const { best, task, passed } = progress(data, course, chapter);
  const [step, setStep] = useState(0);
  const [reply, setReply] = useState("");
  const [hint, setHint] = useState("");
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<Result>();
  const prompt = buildPrompt(course, chapter);
  const top = useRef<HTMLElement>(null);
  // The last screen may have been scrolled down. Newer browsers return a promise here,
  // which React must not mistake for a clean-up function.
  useEffect(() => void top.current?.scrollIntoView(), [step]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      setHint("Could not copy. Open \"Read the prompt\" and copy it by hand.");
    }
  };

  const save = async () => {
    const parsed = parseResult(reply);
    if (!parsed) {
      setHint('No score found. Copy the whole reply, including the line that starts with "SCORE:".');
      return;
    }
    setHint("");
    const saved = await run("save_result", { course: course.id, chapter: chapter.title, reply: parsed });
    if (saved) {
      setResult(parsed);
      setReply("");
    }
  };

  const scored = best !== null && best >= PASS;
  const complete = [false, scored, task];
  return (
    <article className="lesson" ref={top}>
      <button type="button" className="link" onClick={onBack}>
        All courses
      </button>
      <p className="quiet">
        {course.title}, chapter {index + 1} of {course.chapters.length}
      </p>
      <h2>{chapter.title}</h2>
      <div className="stages" role="group" aria-label="Steps">
        {steps.map((name, i) => (
          <button key={name} type="button" aria-current={i === step ? "step" : undefined} onClick={() => setStep(i)}>
            {name}
            {complete[i] && <span aria-label="done"> ✓</span>}
          </button>
        ))}
      </div>

      {step === 0 && (
        <>
          <p className="remember">{chapter.remember}</p>
          <ul className="tips points">
            {chapter.lesson.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <h3>Example</h3>
          <p className="example">{chapter.example}</p>
          <p className="quiet">Go deeper: {chapter.book}</p>
          <button type="button" className="main" onClick={() => setStep(1)}>
            Practise it
          </button>
        </>
      )}

      {step === 1 && (
        <>
          {result ? (
            <Score result={result} />
          ) : (
            <p>
              Talk with an AI for a few minutes. It scores you out of 10, and 7 passes.{best !== null && ` Your best is ${best}.`}
            </p>
          )}
          {result && (
            <button type="button" className={scored ? "main" : "second"} onClick={() => setStep(2)}>
              Now do it in real life
            </button>
          )}
          <h3>{result ? "Try again" : "How it works"}</h3>
          <ol className="steps">
            <li>
              <button type="button" className={result || copied ? "second" : "main"} onClick={copy}>
                {copied ? "Copied" : "Copy the prompt"}
              </button>
              <details>
                <summary>Read the prompt</summary>
                <pre>{prompt}</pre>
              </details>
            </li>
            <li>
              Paste it into Claude, on your phone or{" "}
              <button type="button" className="link" onClick={() => void send("open_link", { url: "https://claude.ai/new" })}>
                in your browser
              </button>
              . Then switch on voice and talk.
            </li>
            <li>
              <label>
                Say "score me", then paste the reply here
                <textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} />
              </label>
              {(hint || error) && <p role="alert">{hint || error}</p>}
              {reply.trim() && (
                <button type="button" className="main" disabled={busy} onClick={save}>
                  Save my score
                </button>
              )}
            </li>
          </ol>
        </>
      )}

      {step === 2 && (
        <>
          <p>Practice only counts when you use it with real people.</p>
          <label className="check task">
            <input
              type="checkbox"
              checked={task}
              disabled={busy}
              onChange={(e) => run("set_task", { course: course.id, chapter: chapter.title, on: e.target.checked })}
            />
            {chapter.task}
          </label>
          {error && <p role="alert">{error}</p>}
          <p>{passed ? "Chapter passed." : task ? "Now score 7 or more in Practise to pass." : "Tick it when it is done."}</p>
          {passed && index + 1 < course.chapters.length && (
            <button type="button" className="main" onClick={onNext}>
              Next chapter
            </button>
          )}
        </>
      )}
    </article>
  );
}

function Score({ result }: { result: Result }) {
  return (
    <section className="score" aria-label="Your score">
      <p className="huge">
        {result.score}
        <small>/10</small>
      </p>
      {result.good && <p>{result.good}</p>}
      {result.mistakes.length > 0 && (
        <>
          <ul className="tips">
            {result.mistakes.map((m) => (
              <li key={m.said}>
                <s>{m.said}</s> {m.better}
              </li>
            ))}
          </ul>
          <p className="quiet">These come back tomorrow for a quick review.</p>
        </>
      )}
      {result.next && <p>Next: {result.next}</p>}
    </section>
  );
}
