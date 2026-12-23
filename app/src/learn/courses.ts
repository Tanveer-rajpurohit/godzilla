import english from "../content/courses/english.md?raw";
import fixYourLife from "../content/courses/fix-your-life.md?raw";
import people from "../content/courses/people.md?raw";
import thinkFast from "../content/courses/think-fast.md?raw";
import template from "../content/scoring-prompt.md?raw";

export interface Chapter {
  title: string;
  /** The whole chapter in one line. */
  remember: string;
  /** Short points, one idea each. */
  lesson: string[];
  example: string;
  task: string;
  practice: string;
  score: string[];
  /** Where the idea comes from. */
  book: string;
}

export interface Course {
  id: string;
  title: string;
  intro: string;
  chapters: Chapter[];
}

export interface Result {
  score: number;
  good: string;
  mistakes: { said: string; better: string; why: string }[];
  next: string;
}

function parseChapter(text: string): Chapter {
  const [heading = "", ...blocks] = text.split(/^### /m);
  const title = heading.replace(/^\d+\.\s*/, "").trim();
  const parts = new Map(
    blocks.map((block) => {
      const end = block.indexOf("\n");
      return [block.slice(0, end).trim(), block.slice(end).trim()] as const;
    }),
  );
  const part = (name: string) => {
    const body = parts.get(name);
    if (!body) throw new Error(`Chapter "${title}" has no ${name}`);
    return body;
  };
  const lines = (name: string) =>
    part(name)
      .split("\n")
      .map((line) => line.replace(/^- /, "").trim());
  return {
    title,
    remember: part("Remember"),
    lesson: lines("Lesson"),
    example: part("Example"),
    task: part("Task"),
    practice: part("Practice"),
    score: lines("Score"),
    book: part("Book"),
  };
}

export function parseCourse(id: string, markdown: string): Course {
  const [head = "", ...chapters] = markdown.replace(/\r\n/g, "\n").split(/^## /m);
  const [title = "", ...intro] = head.trim().split("\n");
  return {
    id,
    title: title.replace(/^# /, ""),
    intro: intro.join("\n").trim(),
    chapters: chapters.map(parseChapter),
  };
}

export const courses: Course[] = [
  parseCourse("english", english),
  parseCourse("think-fast", thinkFast),
  parseCourse("people", people),
  parseCourse("fix-your-life", fixYourLife),
];

/** The full message to paste into an AI app before voice practice. */
export function buildPrompt(course: Course, chapter: Chapter): string {
  const values: Record<string, string> = {
    course: course.title,
    title: chapter.title,
    lesson: [chapter.remember, ...chapter.lesson].join("\n"),
    practice: chapter.practice,
    score: chapter.score.map((line, i) => `${i + 1}. ${line}`).join("\n"),
  };
  return template.replace(/\{\{(\w+)\}\}/g, (gap, key: string) => values[key] ?? gap).trim();
}

/** Reads the result block the AI sends back. Null when there is no valid score. */
export function parseResult(reply: string): Result | null {
  const text = reply.replace(/\*\*/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  const score = Number(/^\s*SCORE:\s*(\d+)\s*\/\s*10\b/m.exec(text)?.[1] ?? NaN);
  if (!(score >= 0 && score <= 10)) return null;

  const line = (name: string) => new RegExp(`^\\s*${name}:[ \\t]*(.*)$`, "m").exec(text)?.[1]?.trim() ?? "";
  const mistakes = [...text.matchAll(/^\s*[-*•]\s*"(.+?)"\s*(?:->|→)\s*"(.+?)"[ \t]*(?:\((.*)\))?/gm)];
  return {
    score,
    good: line("GOOD"),
    mistakes: mistakes.slice(0, 10).map(([, said = "", better = "", why = ""]) => ({ said, better, why })),
    next: line("NEXT"),
  };
}
