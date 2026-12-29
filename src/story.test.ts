import { beforeAll, expect, it } from "vitest";
import { capers, first } from "./capers";
import { blocks, free, idle, around, lay, run, start } from "./heat.kit";
import { far, play, solve } from "./story.kit";
import { chapters, ending, goes, grade, par, tale } from "./story";
import { sea } from "./hoods";

beforeAll(lay);
it("tells three chapters with either answer to every question", () => {
  for (const n of [0, 1]) {
    const picks = { kestrel: n, ledger: n, vane: n },
      g = start({ done: first, cash: 0 });
    for (const [i, c] of tale.entries()) {
      g.law.clear();
      if (g.car) g.action()!.run();
      g.place(c.at.x, c.at.z);
      run(g, 0.2);
      expect(g.action()!.label).toBe("Start “" + c.name + "”");
      g.action()!.run();
      const steps = play(g, picks);
      expect(g.job, c.name + ": " + steps.at(-1)).toBeUndefined();
      expect(g.progress, c.name + ": " + g.banner?.line).toBe(first + i + 1);
      expect(steps.length).toBe(
        new Set(c.steps.filter((s) => goes(s, picks)).map((s) => s.text)).size,
      );
    }
    expect(g.paths).toEqual(picks);
    expect(g.banner!.line).toContain(ending(picks));
    expect(g.medals.slice(first).every((m) => m >= 1)).toBe(true);
    expect(g.save().medals).toHaveLength(capers.length);
    expect(start(g.save()).paths).toEqual(picks);
  }
  const ends = [0, 1].flatMap((kestrel) =>
    [0, 1].flatMap((ledger) =>
      [0, 1].map((vane) => ending({ kestrel, ledger, vane })),
    ),
  );
  expect(new Set(ends).size).toBeGreaterThanOrEqual(6);
}, 60000);
it("goes on from every checkpoint with everything the rest needs", () => {
  for (const [i, c] of tale.entries())
    for (const [step, s] of c.steps.entries()) {
      if (!s.save) continue;
      const g = start({ done: first + i, step });
      g.place(c.at.x, c.at.z);
      g.action()!.run();
      expect(g.job!.step, c.name).toBe(step);
      for (const tag of [s.wreck, s.take, s.hook])
        if (tag)
          expect(
            g.cars.some((q) => q.tag === tag),
            c.name + ": " + tag,
          ).toBe(true);
      play(g, { kestrel: 0, ledger: 0, vane: 0 });
      expect(g.progress, c.name + ": " + g.banner?.line).toBe(first + i + 1);
      // Only a job from the start can be fast.
      expect(g.medals[first + i]).toBe(1);
    }
});
it("puts every marker, car and camera in the open", () => {
  for (const c of tale)
    for (const s of c.steps) {
      for (const q of [
        c.at,
        s.pick,
        s.near,
        s.snap,
        ...(s.people ?? []).flatMap((q) => [q, q.to]),
        ...(s.scene?.cast ?? []),
      ])
        if (q) expect(free(q.x, q.z), c.name + JSON.stringify(q)).toBe(true);
      for (const w of s.cars ?? [])
        if (!w.craft)
          expect(free(w.x, w.z, 2.2), c.name + JSON.stringify(w)).toBe(true);
      for (const q of s.scene?.shots ?? [])
        for (const [x, y, z] of [q.from, q.to ?? q.from])
          expect(
            blocks.some(
              (b) =>
                Math.abs(b.x - x) < b.w / 2 &&
                Math.abs(b.z - z) < b.d / 2 &&
                y > (b.base ?? 0) &&
                y < (b.base ?? 0) + (b.h ?? 5),
            ),
            c.name + q.text,
          ).toBe(false);
    }
  expect(tale).toHaveLength(12);
  expect(chapters).toHaveLength(capers.length / 4);
  expect(sea).toBeLessThan(0);
});
it("notices a car that follows too close, or loses one that stays behind", () => {
  const trail = tale.findIndex((c) => c.name === "Paper Trail");
  for (const [away, why] of [
    [8, "noticed"],
    [190, "out of sight"],
  ] as const) {
    const g = start({ done: first + trail });
    g.place(tale[trail].at.x, tale[trail].at.z);
    g.action()!.run();
    solve(g, {});
    run(g, 0.5, {}, () => !!g.stage()?.trail);
    const c = g.cars.find((c) => c.tag === "clerk")!;
    for (let i = 0; i < 60 * 12 && g.job; i++) {
      g.place(c.x + (away > 100 ? 0 : 5), c.z + away);
      g.step(1 / 60, idle, { blocks: around(c), rain: 0 });
    }
    expect(g.job).toBeUndefined();
    expect(g.banner!.line).toContain(why);
  }
});
it("races Kestrel, who really drives", () => {
  const i = tale.findIndex((c) => c.name === "Two Lights"),
    g = start({ done: first + i });
  g.place(tale[i].at.x, tale[i].at.z);
  g.action()!.run();
  solve(g, {});
  run(g, 0.5, {}, () => !!g.stage()?.beat);
  const c = g.cars.find((c) => c.tag === "kestrel")!;
  let t = 0;
  while (g.job && t < 200) {
    t += 1 / 60;
    g.place(c.x - 60, c.z);
    g.step(1 / 60, idle, { blocks: around(c), rain: 0 });
  }
  expect(g.banner!.line).toContain("Kestrel was there first");
  // Fast, and beatable: about 1,300 metres.
  expect(t).toBeGreaterThan(55);
  expect(t).toBeLessThan(110);
});
it("gives medals by time, and a quarter of the pay for a replay", () => {
  for (const c of capers) {
    const t = par(c);
    expect(t, c.name).toBeGreaterThan(40);
    expect(t, c.name).toBeLessThan(700);
    expect([grade(t, t), grade(t * 1.5, t), grade(t * 2, t)]).toEqual([
      3, 2, 1,
    ]);
  }
  const g = start({ done: 3, cash: 0, medals: [1, 0, 7] });
  expect(g.medals).toEqual([1, 0, 3]);
  g.phone.toggle();
  g.choose(g.planning()!.findIndex((r) => r.name === "Story"));
  expect(
    g
      .planning()!
      .map((r) => r.note)
      .slice(0, 2),
  ).toEqual(["3 of 4", "Later"]);
  g.choose(0);
  expect(g.planning()![1].note).toMatch(/^Skipped · gold: \d:\d\d$/);
  g.choose(1);
  expect(g.job!.c.name).toBe("Night Deposit");
  expect(far(g.player, capers[1].at)).toBeLessThan(1);
  play(g, {});
  expect(g.job).toBeUndefined();
  expect(g.progress).toBe(3);
  expect(g.player.cash).toBe(150);
  expect(g.medals[1]).toBe(3);
});
it("reads broken choices and medals from a save", () => {
  const g = start({
    done: 20,
    paths: { kestrel: 9, ledger: "1", vane: 1, x: 1 },
    medals: "no",
  });
  expect(g.paths).toEqual({ vane: 1 });
  expect(g.medals).toEqual(Array(20).fill(1));
});
