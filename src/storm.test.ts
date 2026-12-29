import { beforeAll, describe, expect, it } from "vitest";
import { blocks, free, lay, run, start, type Game } from "./heat.kit";
import { bed, sea } from "./hoods";
import {
  calls,
  deepest,
  depth,
  length,
  low,
  partAt,
  parts,
  shelters,
  warning,
} from "./storm";
import { tills } from "./crosstown";

beforeAll(lay);
const night = { dark: 1 };
const go = (g: Game, x: number, z: number, y = 0) =>
  Object.assign(g.player, { x, z, y, vy: 0 });
// A storm that has been going for so many seconds.
function out(seconds = 1, save = {}) {
  const g = start({ cash: 100, ...save });
  run(g, 0.1, {}, undefined, night);
  expect(g.storm.invite()).toBe(true);
  run(g, warning + 0.2, {}, () => g.storm.stage === "on", night);
  wait(g, seconds);
  return g;
}
// Time passes without anybody being hit by anything.
const wait = (g: Game, seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) {
    g.player.hp = 100;
    g.storm.step(0.05);
  }
};
const act = (g: Game, label: string) => {
  run(g, 1 / 30, {}, undefined, night);
  expect(g.action()?.label ?? "").toContain(label);
  g.action()!.run();
};
describe("the storm", () => {
  it("floods real streets, and nothing else", () => {
    for (const q of low) {
      expect(depth(q.x, q.z)).toBe(deepest);
      expect(free(q.x, q.z), q.x + "," + q.z).toBe(true);
      expect(depth(q.x + (q.up ? 14 : 0), q.z + (q.up ? 0 : 14))).toBe(0);
    }
    expect(depth(33, 84)).toBe(0);
  });
  it("puts everybody where somebody can be reached", () => {
    for (const c of calls) {
      if (c.by === "boat") expect(bed(c.x, c.z)).toBeLessThan(sea - 1);
      if (c.by === "street") expect(depth(c.x, c.z)).toBeGreaterThan(0.2);
    }
    // Both roofs are real, and nothing stands on them.
    const air = calls.filter((c) => c.by === "air");
    expect(air).toHaveLength(2);
    for (const c of air) {
      const tops = blocks
        .filter(
          (q) =>
            Math.abs(q.x - c.x) < q.w / 2 + 2 &&
            Math.abs(q.z - c.z) < q.d / 2 + 2,
        )
        .map((q) => (q.base ?? 0) + (q.h ?? 0));
      expect(Math.abs(Math.max(...tops) - c.y)).toBeLessThan(0.3);
    }
    parts.forEach((q, i) => {
      expect(partAt(q.box.x, q.box.z)).toBe(i);
      // Somebody can stand in front of it.
      expect(
        [-1.4, 1.4].some(
          (d) => free(q.box.x + d, q.box.z) || free(q.box.x, q.box.z + d),
        ),
        q.name,
      ).toBe(true);
    });
  });
  it("warns first, lasts four minutes and leaves nothing behind", () => {
    const g = start({ cash: 100 });
    run(g, 0.1, {}, undefined, night);
    g.storm.invite();
    expect(g.storm.stage).toBe("warned");
    expect(g.storm.invite()).toBe(false);
    run(g, warning - 1, {}, undefined, night);
    expect(g.storm.stage).toBe("warned");
    run(g, 1.5, {}, undefined, night);
    expect(g.storm.stage).toBe("on");
    wait(g, length + 1);
    expect(g.storm.stage).toBe("none");
    expect(g.people.some((q) => q.tag === "storm")).toBe(false);
    expect(g.storm.mask).toBe(0);
    expect(g.storm.weather(5)).toBeUndefined();
    expect(g.player.cash).toBe(100);
  });
  it("comes by itself on the third night only", () => {
    const g = start();
    const dusk = () => {
      run(g, 0.1, {}, undefined, { dark: 0 });
      run(g, 0.1, {}, undefined, night);
    };
    dusk();
    dusk();
    expect(g.storm.stage).toBe("none");
    dusk();
    expect(g.storm.stage).toBe("warned");
  });
  it("asks for the evening only when it is day", () => {
    const g = start();
    run(g, 0.1, {}, undefined, { dark: 0 });
    g.storm.invite();
    expect(g.storm.evening).toBe(true);
    expect(g.storm.evening).toBe(false);
  });
  it("slows cars and walkers down in deep water", () => {
    const pace = (flooded: boolean) => {
      const g = flooded ? out(70) : start();
      go(g, -100, 80);
      const z = g.player.z;
      run(g, 3, { forward: 1, run: true }, undefined, night);
      return z - g.player.z;
    };
    expect(pace(true)).toBeLessThan(pace(false) * 0.8);
  });
  it("cuts the power by quarter, and a fuse brings it back", () => {
    const g = out(30);
    expect(g.storm.lit(3)).toBe(false);
    expect(g.storm.lit(0)).toBe(true);
    const { box } = parts[3];
    go(g, box.x, box.z + 1.4);
    act(g, "Change the fuses");
    run(g, 4.2, {}, undefined, night);
    expect(g.storm.lit(3)).toBe(true);
    expect(g.player.cash).toBe(250);
    // It stays on for the rest of the night.
    wait(g, 20);
    expect(g.storm.lit(3)).toBe(true);
  });
  it("pays for help in the street once", () => {
    const g = out(),
      c = calls[0];
    go(g, c.x + 1.6, c.z);
    run(g, 0.2, {}, undefined, night);
    expect(g.people.filter((q) => q.tag === "storm")).toHaveLength(1);
    act(g, "Help them");
    expect(g.player.cash).toBe(250);
    run(g, 0.2, {}, undefined, night);
    expect(g.action()?.label ?? "").not.toContain("Help them");
    expect(g.storm.stats.saved).toBe(1);
    expect(g.save().storm).toEqual({ saved: 1, fixed: 0 });
  });
  for (const [by, craft, to] of [
    ["boat", "speeder", 1],
    ["air", undefined, 0],
  ] as const)
    it("brings somebody home by " + by, () => {
      const g = out(),
        c = calls.find((c) => c.by === by)!,
        up = by === "air" ? 5 : 0;
      // Board somewhere quiet, then be there.
      go(g, 9.4, 133);
      const ride = g.make({
        kind: by === "boat" ? "boat" : "heli",
        craft,
        x: 12,
        z: 133,
      });
      run(g, 1 / 60, {}, undefined, night);
      g.action()!.run();
      expect(g.car).toBe(ride);
      Object.assign(ride, { x: c.x + 4, z: c.z, y: c.y + up });
      go(g, ride.x, ride.z, ride.y);
      act(g, "Take them on board");
      expect(g.storm.aboard).toBe(1);
      expect(g.player.cash).toBe(100);
      // High above does not count, low beside it does.
      Object.assign(ride, { x: shelters[to].x, z: shelters[to].z, y: 30 });
      ride.v.speed = 0;
      g.storm.step(0.05);
      expect(g.storm.aboard).toBe(1);
      ride.y = by === "air" ? 3 : 0;
      Object.assign(g.player, { x: ride.x, z: ride.z });
      ride.v.speed = 0;
      g.storm.step(0.05);
      expect(g.storm.aboard).toBe(0);
      expect(g.player.cash).toBe(350);
    });
  it("drops signs only beside people on foot, and never kills", () => {
    const g = out(20);
    go(g, -11.5, -140);
    let hits = 0,
      signs = 0,
      // One may lie there already.
      had = !!g.storm.sign;
    for (let i = 0; i < 60 * 60; i++) {
      const hp = g.player.hp;
      g.storm.step(1 / 60);
      if (g.storm.sign && !had) signs++;
      had = !!g.storm.sign;
      // Somebody stubborn stands right under it.
      if (g.storm.sign && !g.storm.sign.done)
        go(g, g.storm.sign.at.x, g.storm.sign.at.z);
      if (g.player.hp < hp) hits++;
    }
    expect(signs).toBeGreaterThan(0);
    expect(hits).toBe(signs);
    expect(g.player.hp).toBeGreaterThan(20);
  });
  it("lets a dark shop be emptied without an alarm, unless somebody looks", () => {
    const g = out(30),
      till = tills[0];
    go(g, till.x, till.z);
    act(g, "Empty the dark");
    expect(g.law.stars).toBe(0);
    const w = g.storm.watchman!;
    expect(w).toBeDefined();
    const spot = { x: till.x, z: till.z + 6 };
    Object.assign(w, { ...spot, y: 0, post: [spot, spot], yaw: 0 });
    run(g, 1, {}, undefined, night);
    expect(g.law.heat ?? g.law.stars).toBeGreaterThan(0);
  });
  it("reads damaged saves without harm", () => {
    for (const storm of [null, 5, { saved: "x", fixed: -3 }, { saved: 1e99 }]) {
      const g = start({ storm });
      expect(Number.isFinite(g.storm.stats.saved)).toBe(true);
      expect(g.storm.stats.fixed).toBe(0);
    }
  });
  it("has weather that rises and falls", () => {
    const g = out(60);
    const peak = g.storm.weather(5)!;
    expect(peak.rain).toBe(1);
    let flash = 0;
    for (let t = 0; t < 40; t += 0.05)
      flash = Math.max(flash, g.storm.weather(t)!.flash);
    expect(flash).toBeGreaterThan(0.4);
    expect(flash).toBeLessThanOrEqual(1);
  });
});
