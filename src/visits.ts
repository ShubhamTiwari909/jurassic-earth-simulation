import * as C from "cannon-es";
import * as T from "three";
import type { Pose } from "./navigation";
import { Elevator } from "./elevator";
import { sill, travel, validCar, type LiftState } from "./lift-state";
import { level } from "./storey";
import { floorCount, type Venue, venues } from "./venues";

const stages = [
  "enter",
  "browse",
  "approach",
  "board",
  "ride",
  "leave",
  "exit",
  "outside",
] as const;
type Guest = {
  x: number;
  z: number;
  floor: number;
  destination: number;
  stage: (typeof stages)[number];
  wait: number;
  yaw: number;
  phase: number;
};
export type VisitState = { key: string; guests: Guest[]; lift?: LiftState };

export function nearby(p: Pose) {
  if (p.deck === undefined)
    return venues.find(
      (v) => Math.abs(v.x - p.x) < 16 && p.z - v.z >= -15 && p.z - v.z < 31,
    );
}

// Only the currently visited building is simulated. Keep its itinerary and
// lift clock across the street/interior boundary and across a browser reload.
export function visitsAt(v: Venue, p: Pose) {
  const saved = p.visit;
  const floors = floorCount(v);
  const valid =
    saved?.key === v.key &&
    Array.isArray(saved.guests) &&
    saved.guests.length === 2 &&
    ("floors" in v
      ? saved.lift && validCar(saved.lift, floors)
      : !saved.lift) &&
    saved.guests.every(
      (g, i) =>
        g &&
        stages.includes(g.stage) &&
        [g.x, g.z, g.wait, g.yaw, g.phase].every(Number.isFinite) &&
        g.wait >= 0 &&
        g.wait <= 12 &&
        Math.abs(g.x) <= 2 &&
        g.z >= -9 &&
        g.z <= 19 &&
        [g.floor, g.destination].every(
          (n) => Number.isInteger(n) && n >= 0 && n < floors,
        ) &&
        ((i === 0 && "floors" in v) ||
          (g.floor === 0 &&
            g.z >= -3 &&
            ["enter", "browse", "exit", "outside"].includes(g.stage))),
    );
  if (!valid) {
    const guests: Guest[] = [-1, 1].map((s, i) => {
      let z = i ? 2.8 : 13.8;
      const x = s * 1.1;
      if (Math.hypot(p.x - v.x - x, p.z - v.z - z) < 0.8) z += 2;
      return {
        x,
        z,
        stage: "enter",
        floor: 0,
        destination: 1,
        wait: 0,
        phase: i,
        yaw: Math.PI / 2,
      };
    });
    p.visit = { key: v.key, guests };
  }
  const state = p.visit!;
  if ("floors" in v)
    state.lift = p.lift ?? state.lift ?? { from: 0, to: 0, elapsed: 0 };
  return state;
}

const onSill = (g: Guest) => Math.abs(g.z - sill) < 0.52;

export class Visitors {
  private bodies: C.Body[] = [];
  private speeds = [0, 0];
  private exterior?: T.Group;
  constructor(
    readonly venue: Venue,
    private state: VisitState,
    private world: C.World,
    private lift?: Elevator,
    scene?: T.Scene,
  ) {
    // From the street the same lift animation is visible through the glazing.
    // Its collision gates only need to exist in the interior simulation.
    if (!lift && "floors" in venue) {
      this.exterior = new T.Group();
      this.exterior.position.set(venue.x, 0, venue.z);
      scene?.add(this.exterior);
      this.lift = new Elevator(venue, state, this.exterior);
    }
    for (let i = 0; i < state.guests.length; i++) {
      const body = new C.Body({
        type: C.Body.KINEMATIC,
        collisionFilterGroup: 8,
        collisionFilterMask: 2 | 4 | 1,
        material: new C.Material({ friction: 0, restitution: 0 }),
      });
      for (const h of [0.32, 0.9, 1.46])
        body.addShape(new C.Sphere(0.355), new C.Vec3(0, h, 0));
      this.bodies.push(body);
      world.addBody(body);
    }
    this.lift?.interlock(onSill(state.guests[0]));
  }
  dispose() {
    for (const body of this.bodies) this.world.removeBody(body);
    this.exterior?.removeFromParent();
    this.exterior?.traverse((o) => {
      if (o instanceof T.InstancedMesh) {
        o.geometry.dispose();
        o.material.dispose();
        o.dispose();
      }
    });
  }
  private height(g: Guest) {
    return g.z < sill && this.state.lift
      ? travel(this.state.lift).height
      : g.floor * level;
  }
  snapshot() {
    const v = this.venue;
    return this.state.guests.map((g, i) => ({
      ...g,
      id: 40 + venues.indexOf(v) * 2 + i,
      x: v.x + g.x,
      z: v.z + g.z,
      y: this.height(g),
      speed: this.speeds[i],
    }));
  }
  sync(indoors: boolean) {
    this.state.guests.forEach((g, i) => {
      const b = this.bodies[i];
      b.position.set(
        g.x + (indoors ? 0 : this.venue.x),
        this.height(g),
        g.z + (indoors ? 0 : this.venue.z),
      );
      b.aabbNeedsUpdate = true;
    });
  }
  step(p: Pose, dt: number, indoors: boolean) {
    this.state.guests.forEach((g, i) => this.walk(p, dt, g, i));
    this.lift?.interlock(onSill(this.state.guests[0]));
    if (this.exterior) this.lift?.advance(dt);
    this.sync(indoors);
  }
  private walk(p: Pose, dt: number, g: Guest, i: number) {
    const lift = i === 0 ? this.lift : undefined;
    const side = i ? 1 : -1;
    const px = p.x - this.venue.x,
      pz = p.z - this.venue.z;
    this.speeds[i] = 0;
    const turn = (angle: number) => {
      const d = angle - g.yaw;
      g.yaw += Math.max(
        -dt * 4,
        Math.min(dt * 4, Math.atan2(Math.sin(d), Math.cos(d))),
      );
    };
    const go = (x: number, z: number) => {
      const dx = x - g.x,
        dz = z - g.z,
        d = Math.hypot(dx, dz);
      if (d < 0.001) return true;
      turn(Math.atan2(-dz, dx));
      const dist = Math.min(d, dt * (i ? 1.16 : 1.38));
      const a = g.x + (dx * dist) / d,
        b = g.z + (dz * dist) / d;
      // Yield to the visitor, but allow retreat from a close contact.
      if (
        Math.abs(this.height(g) - (p.elevation ?? p.streetY ?? 0)) < 1.8 &&
        Math.hypot(a - px, b - pz) < 0.725 &&
        Math.hypot(a - px, b - pz) < Math.hypot(g.x - px, g.z - pz)
      )
        return false;
      g.x = a;
      g.z = b;
      this.speeds[i] = dist / dt;
      g.phase += (dist * 2 * Math.PI) / 1.41;
      return d <= dist;
    };
    // A player can take the car elsewhere. Only passengers already across
    // the threshold go with it. Everyone else waits for an open landing.
    if (lift && g.z <= sill - 0.52 && (lift.busy || g.floor !== lift.floor)) {
      g.stage = "ride";
      g.wait = 0;
      if (!lift.busy) {
        g.floor = lift.floor;
        g.stage = "leave";
      }
      return;
    }
    if (g.wait > 0) {
      turn(g.stage === "ride" ? -Math.PI / 2 : side < 0 ? Math.PI : 0);
      g.wait = Math.max(0, g.wait - dt);
      return;
    }
    switch (g.stage) {
      case "enter":
        if (go(side * 1.1, i ? -0.8 : 2.65)) {
          g.stage = lift ? "approach" : "browse";
          g.wait = lift ? 0.8 : 5 + i * 2;
        }
        break;
      case "approach":
        if (!go(-0.74, -4.72) || !lift || lift.busy) break;
        if (lift.floor !== g.floor) lift.dispatchGuest(g.floor);
        else g.stage = "board";
        break;
      case "board":
        if (
          !lift ||
          (lift.busy && this.state.lift?.pending === undefined) ||
          lift.floor !== g.floor
        ) {
          g.stage = "approach";
          break;
        }
        // When a player selects a floor from the cabin, step back through
        // the still-open doors if their position blocks boarding.
        if (
          onSill(g) &&
          this.state.lift?.pending !== undefined &&
          Math.abs(px - g.x) < 0.71 &&
          pz < sill
        ) {
          go(-0.74, -5.4);
          break;
        }
        if (g.z > -6.75) {
          go(-0.74, -6.75);
          break;
        }
        if (go(-1.12, -8.48)) {
          g.stage = "ride";
          g.wait = 1.25;
        }
        break;
      case "ride":
        if (lift && !lift.busy)
          lift.dispatchGuest(g.floor === 0 ? g.destination : 0);
        break;
      case "leave":
        if (g.z < -6.75) {
          go(-0.74, -6.75);
          break;
        }
        if (go(-0.74, -4.72)) g.stage = g.floor ? "browse" : "exit";
        break;
      case "browse":
        if (go(side * (g.floor ? 1.69 : 1.27), g.floor ? 2.69 : 2.2)) {
          g.stage = g.floor ? "approach" : "exit";
          g.wait = g.floor ? 7.5 : 3.2;
        }
        break;
      case "exit":
        if (go(side * 1.1, 15.4)) {
          g.stage = "outside";
          g.wait = 2.4;
          if (lift)
            g.destination = (g.destination % (floorCount(this.venue) - 1)) + 1;
        }
        break;
      case "outside":
        if (go(side * 1.84, 17.8)) {
          g.stage = "enter";
          g.wait = 3.5;
        }
        break;
    }
  }
}
