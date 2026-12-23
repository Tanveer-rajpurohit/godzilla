import { expect, test } from "vitest";
import { isNewer } from "./update";

test("knows which version is newer", () => {
  expect(isNewer("v0.2.1", "0.2.0")).toBe(true);
  expect(isNewer("v0.10.0", "0.9.9")).toBe(true);
  expect(isNewer("v1.0.0", "0.9.9")).toBe(true);
  expect(isNewer("v0.2.0", "0.2.0")).toBe(false);
  expect(isNewer("v0.1.9", "0.2.0")).toBe(false);
  expect(isNewer("latest", "0.2.0")).toBe(false);
});
