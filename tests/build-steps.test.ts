import { describe, expect, it } from "vitest";
import { countDone } from "@/lib/build-steps";

describe("countDone", () => {
  it("counts only the finished steps", () => {
    const steps = [
      { title: "First", done: true },
      { title: "Second", done: false },
      { title: "Third", done: true },
    ];

    expect(countDone(steps)).toBe(2);
  });

  it("returns 0 for an empty list", () => {
    expect(countDone([])).toBe(0);
  });
});
