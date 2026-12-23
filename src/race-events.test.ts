import { describe, expect, it } from "vitest";
import { drifting, events, flair, medalOf, race } from "./race";

const dt = 1 / 60;
// Steer for the next gate. A slide is held through each corner on request.
function pilot(
  g: ReturnType<typeof race>,
  { pace = 1, slide = false, until = 600 } = {},
) {
  const s = g.state;
  for (let t = 0; t < until && !s.done; t += dt) {
    const q = g.track.gates[s.gate],
      d = Math.hypot(q.x - s.x, q.z - s.z),
      want = Math.atan2(s.x - q.x, s.z - q.z),
      turn = Math.atan2(Math.sin(s.yaw - want), Math.cos(s.yaw - want)),
      line = s.gate === g.track.gates.length - 1,
      limit = (line ? 40 : Math.sqrt(72 + 12 * Math.max(0, d - 14))) * pace;
    // Weave from side to side on the straights.
    const weave = slide && d > 40 ? Math.sin(t * 2.2) : 0;
    g.step(
      dt,
      s.v.speed > limit || (Math.abs(turn) > 0.5 && s.v.speed > 9) ? -1 : 0.8,
      Math.max(-1, Math.min(1, turn * 3 + weave * 1.4)),
      slide && Math.abs(weave) > 0.5,
      [],
    );
  }
  return g;
}
describe("racing events", () => {
  it("removes the last car after every lap of a knockout", () => {
    const heard: string[] = [],
      g = race(0, 0, undefined, (e) => heard.push(e), 0, 1),
      s = g.state;
    expect(events[1]).toBe("Knockout");
    pilot(g);
    expect(s.done).toBe(true);
    expect(s.knocked).toBe(false);
    expect(s.outs).toHaveLength(3);
    expect(new Set(s.outs).size).toBe(3);
    expect(g.rivals!.cars).toHaveLength(0);
    expect(heard).toContain("victory");
    // The winner need not finish a lap that nobody else can.
    expect(s.lap).toBe(3);
  }, 60000);
  it("knocks out a player who is last over the line", () => {
    const g = race(0, 0, undefined, () => {}, 2, 1);
    pilot(g, { pace: 0.45 });
    expect(g.state.knocked).toBe(true);
    expect(g.state.outs).toEqual([]);
    expect(g.rivals!.cars).toHaveLength(3);
    // Nothing changes once it is over.
    for (let i = 0; i < 60; i++) g.step(dt, 1, 0, false, []);
    expect(g.rivals!.cars).toHaveLength(3);
  }, 60000);
  it("gives a knockout rivals even when none were chosen", () => {
    expect(
      race(0, 0, undefined, () => {}, undefined, 1).rivals!.cars,
    ).toHaveLength(3);
    expect(race(0, 0, undefined, () => {}, 2, 2).rivals).toBeUndefined();
  });
  it("scores drifts for ninety seconds and ends the event", () => {
    const scores = [false, true].map((slide) => {
      const g = pilot(
        race(2, 0, undefined, () => {}, undefined, 2),
        { slide },
      );
      expect(g.state.done).toBe(true);
      expect(g.state.total).toBeCloseTo(drifting, 0);
      expect(g.state.chain).toBe(0);
      return g.state.drift;
    });
    console.log("drift", scores);
    expect(scores[1]).toBeGreaterThan(scores[0] * 3);
  }, 60000);
  it("pays more for longer chains", () => {
    expect([0, 119, 120, 400, 9999].map(flair)).toEqual([1, 1, 2, 4, 5]);
    expect([0, 1200, 3000, 99999].map(medalOf)).toEqual([
      undefined,
      "Bronze",
      "Silver",
      "Gold",
    ]);
  });
});
