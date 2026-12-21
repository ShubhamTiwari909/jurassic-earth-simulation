import { it, expect } from "vitest";
import { CityPhysics } from "./physics";
import { initial, restore, type Pose } from "./navigation";
import { towers, lowRise, type Venue } from "./venues";
import { sill, travel } from "./lift-state";
import { level } from "./storey";

const reef = towers.find((v) => v.key === "reef")!;
const dt = 1 / 60;
function visit(v: Venue, x: number, z: number) {
  const sim = new CityPhysics();
  const p: Pose = { ...initial(), x: v.x + x, z: v.z + z };
  const blocks: never[] = [];
  sim.reset(p, blocks);
  const step = (seconds: number, dz = 0) => {
    for (let n = 0; n < Math.round(seconds / dt); n++) {
      p.time += dt;
      sim.step(p, 0, dz * dt, dt, blocks);
    }
  };
  const reload = () => {
    const next = restore("city", JSON.stringify({ version: 1, p }));
    expect(next).toEqual(p);
    Object.assign(p, next);
    sim.reset(p, blocks);
  };
  const guest = () => sim.guests[0];
  return { p, sim, step, reload, guest };
}
it("keeps one itinerary from pavement through the doors, up, back down and out again", () => {
  const { p, sim, step, reload, guest } = visit(reef, 0, 21);
  try {
    const id = guest().id;
    expect(guest().z - reef.z).toBeGreaterThan(10);
    step(5, -3);
    expect(sim.interior?.venue.key).toBe(reef.key);
    expect(guest().z - reef.z).toBeCloseTo(6.9, 1);
    step(14.2);
    const h = guest().y;
    expect(h).toBeGreaterThan(0.1);
    expect(h).toBeLessThan(level);
    expect(h).toBe(travel(p.lift!).height);
    reload();
    expect(guest().y).toBe(h);
    step(12);
    expect(guest().floor).toBe(1);
    expect(guest().z - reef.z).toBeGreaterThan(2);
    for (let n = 0; n < 45 && guest().stage !== "outside"; n++) step(1);
    expect(guest().id).toBe(id);
    expect(guest().y).toBe(0);
    expect(guest().z - reef.z).toBeGreaterThan(10);
    expect(guest().destination).toBe(2);
  } finally {
    sim.dispose();
  }
}, 18000);

it("queues the player's destination while a passenger crosses, then carries both together", () => {
  const { p, sim, step, reload, guest } = visit(reef, 0, -8);
  try {
    for (let n = 0; n < 1100 && guest().z - reef.z > sill + 0.12; n++) step(dt);
    expect(Math.abs(guest().z - reef.z - sill)).toBeLessThan(0.15);
    sim.interior!.lift!.choose(2);
    expect(p.lift?.pending).toBe(2);
    expect(travel(p.lift!).open).toBe(1);
    reload();
    step(2.7);
    expect(p.lift?.pending).toBeUndefined();
    expect(guest().y).toBeCloseTo(p.elevation!, 4);
    expect(guest().y).toBeGreaterThan(0.1);
    step(6);
    expect(guest().floor).toBe(2);
    expect(guest().z - reef.z).toBeGreaterThan(sill);
    expect(p.elevation).toBeCloseTo(2 * level, 2);
  } finally {
    sim.dispose();
  }
}, 15000);

it("holds the car for a player standing in the doorway and lets the passenger depart once clear", () => {
  const { p, sim, step, guest } = visit(reef, 0, -5.9);
  try {
    step(20);
    expect(guest().stage).toBe("ride");
    expect(p.lift?.to).toBe(0);
    step(1.6, 3);
    step(5);
    expect(guest().floor).toBe(1);
  } finally {
    sim.dispose();
  }
}, 15000);

it("walks around a stationary player in a lobby instead of pushing them", () => {
  const { p, sim, step, guest } = visit(lowRise[0], -1.1, 7.4);
  try {
    const start = { x: p.x, z: p.z };
    let min = Infinity,
      offset = 0;
    for (let n = 0; n < 600; n++) {
      step(dt);
      min = Math.min(min, Math.hypot(p.x - guest().x, p.z - guest().z));
      offset = Math.max(offset, Math.abs(guest().x - start.x));
    }
    expect(min).toBeGreaterThan(0.7);
    expect(offset).toBeGreaterThan(0.76);
    expect(guest().z).toBeLessThan(p.z - 3);
    expect(p.x).toBeCloseTo(start.x, 4);
    expect(p.z).toBeCloseTo(start.z, 4);
  } finally {
    sim.dispose();
  }
});

it("keeps a browsing pedestrian solid when the player walks at them", () => {
  const { p, sim, step, guest } = visit(lowRise[0], -1.1, 5.2);
  try {
    p.visit!.guests[0].z = 2.65;
    p.visit!.guests[0].wait = 5;
    step(1.5, -3);
    expect(p.z - guest().z).toBeGreaterThan(0.63);
    step(0.8, 3);
    expect(p.z - guest().z).toBeGreaterThan(2);
  } finally {
    sim.dispose();
  }
});

it("replans for a crate placed across the current route and leaves it in place", () => {
  const { p, sim, step, guest } = visit(reef, 2, 7);
  try {
    step(3);
    const crate = p.items![reef.key][0];
    crate.splice(0, 3, -1.1, 0.31, 5.7);
    sim.reset(p, []);
    let min = Infinity;
    for (let n = 0; n < 480; n++) {
      step(dt);
      min = Math.min(
        min,
        Math.hypot(guest().x - reef.x + 1.1, guest().z - reef.z - 5.7),
      );
    }
    expect(guest().z).toBeLessThan(reef.z + 2);
    expect(min).toBeGreaterThan(0.76);
    expect(p.items![reef.key][0][0]).toBeCloseTo(-1.1, 2);
  } finally {
    sim.dispose();
  }
});

it("resumes a guest midway up and down a real flight while keeping the player downstairs", () => {
  const { sim, p, step, reload } = visit(lowRise[0], 0, 7);
  const walker = () => sim.guests[1];
  try {
    for (const stage of ["ascend", "descend"]) {
      for (let n = 0; n < 140; n++) {
        step(0.3);
        if (walker().stage === stage && Math.abs(walker().y - level / 2) < 0.3)
          break;
      }
      const mid = walker();
      expect(mid.stage).toBe(stage);
      expect(mid.x - lowRise[0].x).toBeGreaterThan(8.85);
      expect(Math.abs(mid.y - level / 2)).toBeLessThan(0.3);
      reload();
      expect(walker().y).toBe(mid.y);
      expect(walker().phase).toBe(mid.phase);
      step(1);
      expect(
        (walker().y - mid.y) * (stage === "ascend" ? 1 : -1),
      ).toBeGreaterThan(0.35);
      expect(p.elevation).toBeCloseTo(0, 2);
    }
    step(7);
    expect(walker().y).toBe(0);
  } finally {
    sim.dispose();
  }
}, 15000);

it("preserves the active elevator when entering from the street mid-trip", () => {
  const { p, sim, step, guest, reload } = visit(reef, 0, 10.55);
  try {
    step(19.8);
    expect(p.lift).toBeUndefined();
    const from = guest().y;
    expect(from).toBeGreaterThan(0.1);
    reload();
    step(0.5, -3);
    expect(p.lift?.to).toBe(1);
    expect(guest().y).toBeGreaterThan(from);
    expect(guest().y).toBeLessThan(level);
  } finally {
    sim.dispose();
  }
});

it("calls a parked lift and waits behind the closed doors until it reaches the lobby", () => {
  const { p, sim, step, guest } = visit(reef, 0, 4);
  try {
    p.lift = { from: 2, to: 2, elapsed: 0 };
    sim.reset(p, []);
    step(16);
    expect(p.lift.to).toBe(0);
    expect(p.lift.from).toBe(2);
    expect(guest().stage).toBe("approach");
    expect(guest().z - reef.z).toBeGreaterThan(sill + 0.7);
    step(7);
    expect(guest().z - reef.z).toBeLessThan(sill - 0.7);
    expect(guest().floor).toBe(0);
  } finally {
    sim.dispose();
  }
}, 10000);

it("recovers from a damaged guest itinerary without discarding the player's floor", () => {
  const { p, sim, guest } = visit(reef, 0, 4);
  try {
    p.visit!.guests[0].floor = 200;
    p.elevation = level;
    sim.reset(p, []);
    expect(guest().floor).toBe(0);
    expect(p.elevation).toBe(level);
  } finally {
    sim.dispose();
  }
});

it("passes beside a player at the rail without moving the player", () => {
  const v = lowRise[0];
  const { sim, p, step } = visit(v, 9.9, 0.8);
  try {
    p.elevation = level / 2;
    sim.reset(p, []);
    let nearest = Infinity,
      side = 0;
    for (let n = 0; n < 1800; n++) {
      step(dt);
      const g = sim.guests[1];
      if (Math.abs(g.y - p.elevation!) < 1.8)
        nearest = Math.min(nearest, Math.hypot(g.x - p.x, g.z - p.z));
      if (Math.abs(g.z - p.z) < 0.05 && g.stage === "ascend") side = g.x - v.x;
    }
    expect(nearest).toBeGreaterThan(0.7);
    expect(side).toBeGreaterThan(8.84);
    expect(side).toBeLessThan(9.16);
    expect(p.x - v.x).toBeCloseTo(9.9, 3);
    expect(sim.guests[1].floor).toBe(1);
  } finally {
    sim.dispose();
  }
}, 12000);

it("backs off to a landing when the center is blocked, then continues when clear", () => {
  const v = lowRise[0];
  const { sim, p, step } = visit(v, 0, 8);
  try {
    const walker = () => sim.guests[1];
    for (let n = 0; n < 80 && walker().y < 0.9; n++) step(0.25);
    expect(walker().stage).toBe("ascend");
    p.x = v.x + 9.42;
    p.z = v.z + 0.8;
    p.elevation = level / 2;
    sim.reset(p, []);
    step(10);
    expect(walker().stage).toBe("foot");
    expect(walker().x - v.x).toBeLessThan(8.35);
    expect(walker().y).toBe(0);
    step(2, 3);
    p.x = v.x + 1;
    p.z = v.z + 8;
    p.elevation = 0;
    sim.reset(p, []);
    step(18);
    expect(walker().floor).toBe(1);
  } finally {
    sim.dispose();
  }
}, 12000);
