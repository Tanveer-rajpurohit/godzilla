import { useState } from "react";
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

  return (
    <>
      <h1>Courses</h1>
      {error && <p role="alert">{error}</p>}
      {data.due[0] && <Review key={data.due[0].id} mistake={data.due[0]} count={data.due.length} busy={busy} run={run} />}
      {courses.map((course) => {
        const states = course.chapters.map((chapter) => progress(data, course, chapter));
        const next = states.findIndex((s) => !s.passed);
        return (
          <section className="block" key={course.id} aria-labelledby={course.id}>
            <h2 id={course.id}>{course.title}</h2>
            <p className="quiet">
              {states.filter((s) => s.passed).length} of {states.length} chapters passed
            </p>
            <ol className="moves chapters">
              {course.chapters.map((chapter, index) => {
                const { best, task, passed } = states[index]!;
                return (
                  <li key={chapter.title} aria-current={index === next ? "step" : undefined} data-done={passed}>
                    <button type="button" className="open" onClick={() => setPlace({ course, index })}>
                      <strong>
                        {index + 1}. {chapter.title}
                      </strong>
                      {!passed && (best !== null || task) && (
                        <span className="quiet">{best !== null && best >= PASS ? "Real-life task still to do" : task ? "Score 7 to pass" : "Score 7 and do the task to pass"}</span>
                      )}
                    </button>
                    {best !== null && <span className="done">{best}/10</span>}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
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

function Lesson({ course, index, data, busy, error, run, onBack, onNext }: LessonProps) {
  const chapter = course.chapters[index]!;
  const { best, task, passed } = progress(data, course, chapter);
  const [reply, setReply] = useState("");
  const [hint, setHint] = useState("");
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<Result>();
  const prompt = buildPrompt(course, chapter);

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

  return (
    <article className="lesson">
      <button type="button" className="link" onClick={onBack}>
        All courses
      </button>
      <p className="quiet">
        {course.title}, chapter {index + 1} of {course.chapters.length}
      </p>
      <h2>{chapter.title}</h2>
      <p>{chapter.lesson}</p>
      <h3>Example</h3>
      <p>{chapter.example}</p>

      <h3>Practise with AI</h3>
      <ol className="steps">
        <li>
          <button type="button" className="main" onClick={copy}>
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
            <textarea rows={5} value={reply} onChange={(e) => setReply(e.target.value)} />
          </label>
          {(hint || error) && <p role="alert">{hint || error}</p>}
          <button type="button" className="main" disabled={busy || !reply.trim()} onClick={save}>
            Save my score
          </button>
        </li>
      </ol>

      {result && (
        <section className="score" aria-label="Your score">
          <p className="huge">
            {result.score}
            <small>/10</small>
          </p>
          {result.good && <p>{result.good}</p>}
          {result.mistakes.length > 0 && (
            <ul className="tips">
              {result.mistakes.map((m) => (
                <li key={m.said}>
                  <s>{m.said}</s> {m.better}
                </li>
              ))}
            </ul>
          )}
          {result.mistakes.length > 0 && <p className="quiet">These come back tomorrow for a quick review.</p>}
          {result.next && <p>Next: {result.next}</p>}
        </section>
      )}

      <h3>Do it in real life</h3>
      <label className="check">
        <input
          type="checkbox"
          checked={task}
          disabled={busy}
          onChange={(e) => run("set_task", { course: course.id, chapter: chapter.title, on: e.target.checked })}
        />
        {chapter.task}
      </label>

      <p className="quiet">
        {passed ? "Chapter passed." : `To pass: score 7 or more and do the task.${best === null ? "" : ` Your best so far is ${best}.`}`}
      </p>
      {index + 1 < course.chapters.length && (
        <button type="button" className={passed ? "main" : "link"} onClick={onNext}>
          Next chapter
        </button>
      )}
    </article>
  );
}
