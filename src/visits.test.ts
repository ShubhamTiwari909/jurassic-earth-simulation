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

it("gives lobby visitors solid bodies and resumes their walk after the player steps away", () => {
  const { p, sim, step, guest } = visit(lowRise[0], -1.1, 7.4);
  try {
    step(6);
    expect(guest().speed).toBe(0);
    step(0.6, 3);
    expect(guest().z - p.z).toBeGreaterThan(0.63);
    expect(p.z - lowRise[0].z).toBeLessThan(7.6);
    step(2, -3);
    expect(guest().speed).toBeGreaterThan(1);
  } finally {
    sim.dispose();
  }
});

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
