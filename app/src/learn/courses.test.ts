import { describe, expect, test } from "vitest";
import { buildPrompt, courses, parseCourse, parseResult } from "./courses";

const chapters = courses.flatMap((course) =>
  course.chapters.map((chapter) => ({ course, chapter, name: `${course.title}: ${chapter.title}` })),
);

test("has the four courses with all their chapters", () => {
  expect(courses.map((c) => [c.id, c.chapters.length])).toEqual([
    ["english", 8],
    ["think-fast", 6],
    ["people", 8],
    ["fix-your-life", 7],
  ]);
});

describe.each(chapters)("$name", ({ course, chapter }) => {
  test("is complete", () => {
    // Short enough to understand in two minutes.
    expect(chapter.remember.split(" ").length).toBeLessThanOrEqual(12);
    expect(chapter.lesson.length).toBeGreaterThanOrEqual(3);
    expect(chapter.lesson.length).toBeLessThanOrEqual(5);
    for (const point of chapter.lesson) expect(point.split(" ").length, point).toBeLessThanOrEqual(40);
    expect(chapter.book).toMatch(/, by /);
    for (const part of [chapter.example, chapter.task, chapter.practice]) {
      expect(part.length).toBeGreaterThan(20);
    }
    // Five lines at 2 points each make the score out of 10.
    expect(chapter.score).toHaveLength(5);
  });

  test("prompt has no unfilled gaps", () => {
    const prompt = buildPrompt(course, chapter);
    expect(prompt).not.toMatch(/\{\{|\}\}|undefined/);
    expect(prompt).toContain(chapter.title);
    expect(prompt).toContain(chapter.practice);
    for (const line of chapter.score) expect(prompt).toContain(line);
  });
});

test("a chapter with a missing part is refused", () => {
  expect(() => parseCourse("x", "# X\n\nIntro\n\n## 1. One\n### Lesson\nHi")).toThrow(/One.*Remember/);
});

describe("reading the score back", () => {
  const reply = `Well done today!

SCORE: 7/10
POINTS: 2, 1, 1, 2, 1
GOOD: You kept going: "the thing that opens a bottle"
MISTAKES:
- "I didn't saw it" -> "I didn't see it" (after did, use the normal verb)
- "Where you work?" -> "Where do you work?" (question order)
NEXT: Practise questions with do and did`;

  test("finds the score, mistakes and next step", () => {
    expect(parseResult(reply)).toEqual({
      score: 7,
      good: 'You kept going: "the thing that opens a bottle"',
      mistakes: [
        { said: "I didn't saw it", better: "I didn't see it", why: "after did, use the normal verb" },
        { said: "Where you work?", better: "Where do you work?", why: "question order" },
      ],
      next: "Practise questions with do and did",
    });
  });

  test("copes with bold text, curly quotes and a real arrow", () => {
    const styled = "**SCORE:** 9/10\n**MISTAKES:**\n* “He go” → “He goes” (he, she, it)\n**NEXT:** Slow down";
    expect(parseResult(styled)).toMatchObject({
      score: 9,
      mistakes: [{ said: "He go", better: "He goes", why: "he, she, it" }],
      next: "Slow down",
    });
  });

  test("a perfect round has no mistakes", () => {
    expect(parseResult("SCORE: 10/10\nMISTAKES:\nnone\nNEXT: Harder topic")).toMatchObject({ score: 10, mistakes: [] });
  });

  test("text without a real score is refused", () => {
    expect(parseResult("")).toBeNull();
    expect(parseResult("Great chat!")).toBeNull();
    expect(parseResult("SCORE: 11/10")).toBeNull();
    expect(parseResult("SCORE: total/10")).toBeNull();
  });
});
