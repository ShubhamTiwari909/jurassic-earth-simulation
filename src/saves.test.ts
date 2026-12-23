import { expect, it } from "vitest";
import { restore } from "./jobs";
import { careerKey, jobsKey, separate } from "./saves";
function shelf(start: Record<string, string> = {}) {
  const m = new Map(Object.entries(start));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}
const account = JSON.stringify({
  version: 1,
  cash: 240,
  owned: [true, false],
  job: -1,
  step: 0,
});
it("moves an old job account out of the way of Dead Streets", () => {
  const s = shelf({ [careerKey]: account });
  separate(s);
  s.setItem(careerKey, '{"tags":5}');
  separate(s);
  expect(restore(s.getItem(jobsKey)).cash).toBe(240);
});
it("leaves a Dead Streets career and damaged saves alone", () => {
  for (const raw of ['{"tags":150}', "{", "7", "null"]) {
    const s = shelf({ [careerKey]: raw });
    separate(s);
    expect(s.getItem(jobsKey)).toBeNull();
    expect(s.getItem(careerKey)).toBe(raw);
  }
});
