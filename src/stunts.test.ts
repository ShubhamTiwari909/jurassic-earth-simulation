import { describe, expect, it } from "vitest";
import { Scene } from "three";
import { CityPhysics } from "./physics";
import { initial, restore, type Pose } from "./navigation";
import { aim, glide, surface, swing, unfold, type Line } from "./aerial";
import {
  deckTop,
  loopTop,
  onTracks,
  struck,
  trackAction,
  trackFloor,
} from "./tracks";
import { lines, regionalTrain } from "./regional";
import { half, schedule, track } from "./transit";
import { motorPool } from "./vehicles";
import type { Block } from "./types";

const dt = 1 / 60;
function walker(start: Partial<Pose>, blocks: Block[] = []) {
  const p: Pose = { ...initial(), ...start },
    sim = new CityPhysics();
  sim.reset(p, blocks);
  return {
    p,
    sim,
    advance(vx: number, vz: number, seconds = dt) {
      for (let t = 0; t < seconds - 1e-6; t += dt) {
        p.time += dt;
        sim.step(p, vx * dt, vz * dt, dt, blocks);
      }
    },
  };
}

describe("railway surfaces", () => {
  it("supports running along both straight lines and falling off the edge", () => {
    for (const [i, l] of lines.entries()) {
      const at = l.vertical ? { x: l.axis, z: -1200 } : { x: -1200, z: l.axis };
      const { p, sim, advance } = walker({ ...at, streetY: deckTop(i) + 0.05 });
      advance(l.vertical ? 0 : 6, l.vertical ? 6 : 0, 5);
      expect(sim.feet).toBeCloseTo(deckTop(i), 1);
      expect((l.vertical ? p.z : p.x) + 1200).toBeGreaterThan(27);
      expect(onTracks(p)).toBe(true);
      expect(restore("city", JSON.stringify({ version: 1, p }))).toEqual(p);
      advance(l.vertical ? 4 : 0, l.vertical ? 0 : 4, 4.5);
      expect(sim.feet).toBeLessThan(0.01);
      expect(sim.takeLanding()).toBeGreaterThan(12);
    }
  });
  it("follows the whole city loop, bends included, without a gap", () => {
    const start = track(20);
    const { p, sim, advance } = walker({
      x: start.x,
      z: start.y,
      streetY: loopTop + 0.05,
      time: 40,
    });
    let d = 20;
    for (let i = 0; i < 60 * 95; i++) {
      const here = track(d);
      while (Math.hypot(track(d).x - p.x, track(d).y - p.z) < 1.5) d += 0.5;
      const q = track(d),
        n = Math.hypot(q.x - p.x, q.y - p.z);
      advance((9 * (q.x - p.x)) / n, (9 * (q.y - p.z)) / n);
      if (sim.feet < loopTop - 0.3)
        throw Error("fell at " + here.x + "," + here.y);
    }
    expect(d).toBeGreaterThan(half * 0.6);
  });
  it("leaves moving trains anywhere and lands on the beam", () => {
    for (const start of [
      { rail: 0 },
      { rail: 1 },
      { deck: "train" as const },
    ]) {
      const p: Pose = { ...initial(), time: 45, ...start };
      const q =
        p.rail === undefined
          ? track(schedule(p.time).d)
          : regionalTrain(p.rail, p.time);
      p.x = q.x;
      p.z = "z" in q ? q.z : q.y;
      if (p.rail !== undefined) p.time = 60;
      if (p.rail !== undefined) Object.assign(p, regionalXZ(p.rail, p.time));
      const action = trackAction(p)!;
      expect(action.label).toBe("Jump off the train");
      const out = action.run()!;
      expect(p.rail ?? p.deck).toBeUndefined();
      expect(out.tumble).toBeGreaterThan(1);
      const { sim, advance } = walker({ ...p, streetY: out.y });
      sim.launch(out);
      expect(sim.tumbling).toBeGreaterThan(1);
      advance(0, 0, 3);
      expect(sim.tumbling).toBe(0);
      expect(sim.feet).toBeGreaterThan(8);
    }
    function regionalXZ(rail: number, time: number) {
      const { x, z } = regionalTrain(rail, time);
      return { x, z };
    }
  });
  it("throws a runner clear of a passing train in every direction", () => {
    for (const [i, l] of lines.entries())
      for (const side of [-1, 1]) {
        const q = regionalTrain(i, 60),
          p: Pose = { ...initial(), time: 60, x: q.x, z: q.z };
        if (l.vertical) p.x += side * 0.5;
        else p.z += side * 0.5;
        const hit = struck(p, deckTop(i))!;
        expect(Math.sign(l.vertical ? hit.vx : hit.vz)).toBe(side);
      }
    const d = schedule(60).d,
      q = track(d + 5);
    expect(
      struck({ ...initial(), time: 60, x: q.x, z: q.y }, loopTop),
    ).toBeTruthy();
    expect(
      struck({ ...initial(), time: 60, x: q.x, z: q.y }, 0),
    ).toBeUndefined();
  });
  it("climbs from platforms and street stairs and back again", () => {
    const p: Pose = { ...initial(), time: 60, x: 3, z: -96, deck: 0 };
    const out = trackAction(p)!.run()!;
    p.streetY = out.y;
    expect(trackFloor(p.x, p.z, 9)).toBe(loopTop);
    trackAction(p)!.run();
    expect(p.deck).toBe(0);
    const q: Pose = { ...initial(), x: 700, z: 0 };
    q.x = 712;
    q.z = 300;
    const up = trackAction(q)!.run()!;
    q.streetY = up.y;
    expect(trackFloor(q.x, q.z, 22)).toBe(21);
    expect(trackAction(q)!.label).toBe("Stairs down to the street");
  });
});

describe("gliding", () => {
  function flight(dive: number, turn = 0) {
    const g = unfold(0, 261, 11),
      p = { x: 0, z: 0, yaw: 0 };
    let seconds = 0;
    while (glide(g, p, dt, dive, turn, []) === "flying" && seconds < 400)
      seconds += dt;
    return { g, p, seconds, distance: Math.hypot(p.x, p.z) };
  }
  it("covers over a kilometre from the tower and trades it for speed in a dive", () => {
    const level = flight(0),
      steep = flight(1);
    expect(level.distance).toBeGreaterThan(1500);
    expect(level.distance).toBeLessThan(3500);
    expect(steep.seconds).toBeLessThan(level.seconds / 3);
    expect(steep.g.speed).toBeGreaterThan(24);
    expect(flight(0, 0.5).distance).toBeLessThan(level.distance);
  });
  it("gains height from a dive but less than it spent", () => {
    const g = unfold(0, 200, 11, 0),
      p = { x: 0, z: 0, yaw: 0 };
    for (let i = 0; i < 240; i++) glide(g, p, dt, 1, 0, []);
    const low = g.y;
    let peak = low;
    for (let i = 0; i < 240; i++) {
      glide(g, p, dt, -0.6, 0, []);
      peak = Math.max(peak, g.y);
    }
    expect(peak).toBeGreaterThan(low + 3);
    expect(peak).toBeLessThan(200);
  });
  it("lands on roofs and crashes into walls", () => {
    const roof: Block[] = [{ x: 0, z: -120, w: 60, d: 60, h: 40 }];
    const run = (y: number) => {
      const g = unfold(0, y, 13, 0),
        p = { x: 0, z: 0, yaw: 0 };
      for (let i = 0; i < 6000; i++) {
        const s = glide(g, p, dt, 0, 0, roof);
        if (s !== "flying") return { s, y: g.y, z: p.z };
      }
    };
    expect(run(51)).toMatchObject({ s: "landed", y: 40 });
    expect(run(30)!.s).toBe("crashed");
    expect(run(30)!.z).toBeGreaterThan(-90);
  });
});

describe("grapple", () => {
  const tower: Block[] = [{ x: 0, z: -40, w: 24, d: 24, h: 50 }];
  type At = ReturnType<typeof swing>;
  const still = { x: 0, z: 0 };
  function ride(
    line: Line,
    p: Pose,
    y: number,
    seconds: number,
    push = still,
    winch = 0,
    watch: (at: At) => void = () => {},
  ) {
    let at: At = { y, state: "moving" },
      t = 0;
    while (at.state === "moving" && t < seconds) {
      at = swing(line, p, at.y, dt, push, winch, tower);
      watch(at);
      t += dt;
    }
    return { ...at, t };
  }
  it("swings to the wall, runs up it and climbs onto the roof", () => {
    const p = { ...initial(), pitch: 0.6 },
      line = aim(p, 0, tower)!;
    expect(line.land.y).toBe(50);
    expect(line.edge.y).toBeCloseTo(50.15);
    expect(Math.abs(line.edge.z + 28)).toBeLessThan(0.2);
    const seen = new Set<string>();
    let walls = 0;
    const at = ride(line, p, 0, 12, still, 0, (a) => {
      seen.add(line.phase);
      if (line.wall) walls++;
      // Never inside the building.
      if (a.y < 49) expect(p.z).toBeGreaterThan(-27.7);
    });
    expect([...seen]).toEqual(["throw", "swing", "vault"]);
    expect(walls).toBeGreaterThan(20);
    expect(at.state).toBe("standing");
    expect(surface(p.x, p.z, at.y + 0.1, tower)).toBe(50);
    const { sim, advance } = walker({ ...p, streetY: at.y + 0.05 }, tower);
    advance(0, 0, 1);
    expect(sim.feet).toBeCloseTo(50, 1);
  });
  it("hangs like a pendulum and carries speed into the release", () => {
    const p: Pose = { ...initial(), x: 16, z: 0, yaw: 0.35, pitch: 0.7 };
    const line = aim(p, 12, tower)!;
    // Hanging on keeps the rope at one length.
    line.phase = "swing";
    line.length = Math.hypot(
      p.x - line.edge.x,
      13.1 - line.edge.y,
      p.z - line.edge.z,
    );
    const energy = (y: number) =>
      9.81 * y + (line.v.x ** 2 + line.v.y ** 2 + line.v.z ** 2) / 2;
    const before = energy(12),
      length = line.length;
    let low = 12,
      fast = 0;
    ride(line, p, 12, 1.6, still, -1, (a) => {
      low = Math.min(low, a.y);
      fast = Math.max(fast, Math.hypot(line.v.x, line.v.y, line.v.z));
      expect(
        Math.hypot(
          p.x - line.edge.x,
          a.y + 1.1 - line.edge.y,
          p.z - line.edge.z,
        ),
      ).toBeLessThan(length + 0.05);
      // Drag may take energy away. Nothing may add any.
      expect(energy(a.y)).toBeLessThan(before + 1);
    });
    expect(low).toBeLessThan(9);
    expect(fast).toBeGreaterThan(6);
    expect(line.length).toBeCloseTo(length, 1);
    const { sim, advance } = walker({ ...p, streetY: 30 });
    sim.launch({ y: 30, vx: 12, vy: 5, vz: 0, tumble: 0 });
    advance(0, 0, 1);
    expect(sim.velocity.x).toBeGreaterThan(10);
  });
  it("ignores open sky, distant walls, low walls and blocked lines", () => {
    expect(aim({ ...initial(), pitch: 1.4 }, 0, tower)).toBeUndefined();
    expect(aim({ ...initial(), z: 160, pitch: 0.1 }, 0, tower)).toBeUndefined();
    expect(
      aim(initial(), 0, [{ x: 0, z: -20, w: 20, d: 4, h: 1.7 }]),
    ).toBeUndefined();
    expect(
      aim({ ...initial(), pitch: 0.1 }, 0, [
        ...tower,
        { x: 0, z: -15, w: 40, d: 6, h: 4, base: 28 },
      ]),
    ).toBeUndefined();
  });
});

it("jumps out of a moving vehicle, which rolls to a stop on its own", () => {
  const motors = motorPool(new Scene());
  const p: Pose = { ...initial(), x: 1400, z: 1403, yaw: Math.PI / 2 };
  Object.assign(p, { vehicle: 0, trafficVehicle: true });
  motors.sync(p);
  expect(motors.leap(p, [])).toBeUndefined();
  motors.v.speed = 18;
  const x = p.x,
    out = motors.leap(p, [])!.run();
  expect(p.vehicle).toBeUndefined();
  expect(out.vx).toBeLessThan(-10);
  expect(out.tumble).toBeGreaterThan(1);
  expect(Math.abs(p.z - 1403)).toBeGreaterThan(1.5);
  const before = motors.parking.length;
  for (let i = 0; i < 60 * 6; i++) motors.step(p, dt, 0, 0, false, 0, []);
  expect(motors.parking.length).toBeGreaterThanOrEqual(before + 1);
  expect(
    motors.parking.some(
      (b) => Math.abs(b.z - 1403) < 0.5 && x - b.x > 15 && x - b.x < 45,
    ),
  ).toBe(true);
  motors.dispose();
});
