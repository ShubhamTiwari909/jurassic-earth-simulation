// Plays any job in a test, step by step, with as little driving as possible.
import { expect } from "vitest";
import { wet } from "./hoods";
import { free, idle, around, run, type Game } from "./heat.kit";

type P = { x: number; z: number };
export const far = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);
const angle = (a: P, b: P) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
const seated = (g: Game, at: P) => {
  if (!g.car) {
    const c = g.make({ x: at.x, z: at.z, model: 0, hp: 1e6 });
    g.place(at.x, at.z + 3.4);
    g.action()!.run();
    expect(g.car, "seat").toBe(c);
  }
  g.place(at.x, at.z, g.car!.y);
  Object.assign(g.car!, { vx: 0, vz: 0 });
  g.car!.v.speed = 0;
};
// Does what the current step asks for, with as little driving as possible.
export function solve(g: Game, picks: Record<string, number>) {
  const s = g.stage()!;
  g.film.next(true);
  g.player.hp = 100;
  g.player.armour = 100;
  if (g.car) Object.assign(g.car, { burning: undefined, flat: undefined });
  if (s.choose) {
    const rows = g.planning()!;
    expect(rows).toHaveLength(2);
    g.choose(picks[s.choose.id]);
  } else if (s.trail) {
    // A driver who keeps a good distance, on the same roads.
    const c = g.cars.find((c) => c.tag === s.trail)!,
      seen: P[] = [];
    const step = g.job!.step;
    let t = 0;
    while (g.job?.step === step && t++ < 60 * 240) {
      seen.push({ x: c.x, z: c.z });
      let i = seen.length - 1;
      while (i > 0 && far(seen[i], c) < 45) i--;
      if (far(seen[i], c) >= 45) g.place(seen[i].x, seen[i].z);
      else g.place(c.x, c.z + 45);
      g.step(1 / 60, idle, { blocks: around(c), rain: 0 });
    }
    expect(t, "the clerk arrives").toBeLessThan(60 * 200);
  } else if (s.snap) {
    if (g.car) g.action()!.run();
    // Some place across the street with a view.
    for (let a = 0; a < 6.28 && g.stage() === s; a += 0.4) {
      const at = {
        x: s.snap.x + Math.cos(a) * (s.r! - 6),
        z: s.snap.z + Math.sin(a) * (s.r! - 6),
      };
      if (!free(at.x, at.z)) continue;
      g.place(at.x, at.z);
      run(
        g,
        2,
        { aim: true, yaw: angle(at, s.snap), pitch: -0.01 },
        () => g.stage() !== s,
      );
    }
  } else if (s.douse) g.job!.heat = s.douse.map(() => 0);
  else if (s.lose) g.law.clear();
  else if (s.fight) {
    for (const q of g.people) if (q.tag === s.fight) q.state = "down";
  } else if (s.wreck) g.cars.find((c) => c.tag === s.wreck)!.hp = 10;
  else if (s.take) {
    const c = g.cars.find((c) => c.tag === s.take)!;
    if (g.car) g.action()!.run();
    // From the shore for a boat, from the side for the rest.
    g.place(c.kind === "boat" ? c.x + 3 : c.x + 3.2, c.z);
    run(g, 0.1);
    expect(g.action()?.label, s.text).toMatch(/^Take/);
    g.action()!.run();
  } else if (s.hook) {
    const van = g.cars.find((c) => c.tag === s.hook)!;
    g.place(van.x, van.z, van.y + 7);
    run(g, 0.4, { trigger: true });
  } else if (s.drop) {
    g.place(s.drop.at.x, s.drop.at.z, 9);
    // The van swings for a while after such a jump.
    run(g, 5);
    run(g, 0.4, { trigger: true });
    run(g, 4);
  } else if (s.pick) seated(g, { x: s.pick.x + 7, z: s.pick.z + 6 });
  else if (s.grab) {
    if (g.car) g.action()!.run();
    const i = s.grab.findIndex((_, i) => !g.job!.got.has(i));
    g.place(s.grab[i].x, s.grab[i].z);
  } else if (s.bring) seated(g, s.bring);
  else if (s.beat) seated(g, s.go!);
  else {
    const to = s.go ?? s.near;
    if (g.car && to && wet(to.x, to.z)) return g.place(to.x, to.z, g.car.y);
    if (g.car) {
      g.car.v.speed = 0;
      g.action()!.run();
    }
    if (to) g.place(to.x, to.z);
  }
}
export const play = (g: Game, picks: Record<string, number>) => {
  const seen: string[] = [];
  for (let n = 0; g.job && n < 90; n++) {
    const s = g.stage()!;
    if (seen.at(-1) !== s.text) seen.push(s.text);
    solve(g, picks);
    run(g, s.pick ? 8 : s.hold ? 3 : 0.3, {}, () => g.stage() !== s);
  }
  return seen;
};
