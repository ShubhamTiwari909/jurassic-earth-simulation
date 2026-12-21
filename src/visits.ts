import * as C from "cannon-es";
import * as T from "three";
import type { Pose } from "./navigation";
import { Elevator } from "./elevator";
import { sill, travel, validCar, type LiftState } from "./lift-state";
import {
  level,
  stairHeight,
  flightX,
  start,
  end,
  furnitureItems,
} from "./storey";
import { Pathfinder } from "./pathfinding";
import { avoid, walkway } from "./walkways";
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
  "foot",
  "ascend",
  "upstairs",
  "landing",
  "descend",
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
  speed?: number;
  visits?: number;
  retreat?: boolean;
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
        (g.speed === undefined ||
          (Number.isFinite(g.speed) && g.speed >= 0 && g.speed < 2)) &&
        (g.visits === undefined ||
          (Number.isSafeInteger(g.visits) && g.visits >= 0)) &&
        (g.retreat === undefined || typeof g.retreat === "boolean") &&
        g.x >= -10 &&
        g.x <= 10.1 &&
        g.z >= -9.35 &&
        g.z <= 19 &&
        [g.floor, g.destination].every(
          (n) => Number.isInteger(n) && n >= 0 && n < floors,
        ) &&
        g.destination > 0 &&
        (i === 0
          ? ["enter", "browse", "exit", "outside"].includes(g.stage) ||
            ("floors" in v &&
              ["board", "ride", "leave", "approach"].includes(g.stage))
          : onFlight(g)
            ? g.x >= 8.82 && g.z >= top && g.z <= bottom && g.floor < floors - 1
            : ["landing", "upstairs"].includes(g.stage)
              ? g.floor > 0
              : ["enter", "browse", "exit", "outside", "foot"].includes(
                  g.stage,
                )),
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

const bottom = start + 0.97,
  top = end - 0.98;
const onFlight = (g: Guest) => g.stage === "ascend" || g.stage === "descend";
const onSill = (g: Guest) => Math.abs(g.z - sill) < 0.52;

export class Visitors {
  private bodies: C.Body[] = [];
  private glances = [0, 0];
  private paths = [new Pathfinder(), new Pathfinder()];
  private seed: number;
  private props: ReturnType<typeof furnitureItems>;
  private exterior?: T.Group;
  constructor(
    readonly venue: Venue,
    private state: VisitState,
    private world: C.World,
    private lift?: Elevator,
    scene?: T.Scene,
  ) {
    this.seed = venues.indexOf(venue);
    this.props = furnitureItems(venue);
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
    if (onFlight(g)) return g.floor * level + stairHeight(g.z);
    return g.z < sill && Math.abs(g.x) < 1.88 && this.state.lift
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
      speed: g.speed ?? 0,
      glance: this.glances[i],
      stairZ: g.z,
      slope:
        onFlight(g) && g.z < start && g.z > end
          ? Math.sin(g.yaw) > 0
            ? 1
            : -1
          : 0,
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
    const oldSpeed = g.speed ?? 0;
    g.speed = 0;
    const cycle = g.visits ?? 0;
    const personality = (this.seed * 17 + cycle * 11 + i * 3) % 7;
    const other = this.state.guests[1 - i];
    const y = this.height(g);
    const nearPlayer = Math.abs(y - (p.elevation ?? p.streetY ?? 0)) < 1.84;
    const nearGuest = Math.abs(y - this.height(other)) < 1.84;
    const objects = p.items?.[this.venue.key];
    const cruise = i
      ? 1.18 + 0.043 * personality
      : 1.396 + 0.008 * (personality - 1);
    const browseTime = 3.1 + 0.51 * personality;
    const look = side < 0 ? Math.PI : 0;
    const face = (angle: number) =>
      Math.atan2(Math.sin(angle - g.yaw), Math.cos(angle - g.yaw));

    // Notice a passerby briefly, then return attention to the route.
    const bearing = face(Math.atan2(g.z - pz, px - g.x));
    const attention =
      nearPlayer &&
      Math.abs(bearing) < 1.5 &&
      Math.hypot(px - g.x, pz - g.z) < 3.3 &&
      !onFlight(g);
    const focus = attention
      ? 0.53 * bearing
      : 0.16 * Math.sin(p.time * 1.12 + personality);
    this.glances[i] += (focus - this.glances[i]) * Math.min(1, dt * 5);
    const playerHeight = p.elevation ?? p.streetY ?? 0;
    const onSameFlight = (base: number) =>
      px > 8.35 &&
      pz >= top &&
      pz <= bottom &&
      Math.abs(playerHeight - base * level - stairHeight(pz)) < 0.65;
    const narrow = Math.abs(px - flightX) < 0.24;
    const turn = (angle: number) => {
      const d = angle - g.yaw;
      g.yaw += Math.max(
        -dt * 4,
        Math.min(dt * 4, Math.atan2(Math.sin(d), Math.cos(d))),
      );
    };
    const go = (x: number, z: number, free = true) => {
      const targetX = x;
      let targetZ = z;
      if (Math.hypot(g.x - x, g.z - z) < 0.001) {
        g.x = x;
        g.z = z;
        return true;
      }
      if (free) {
        const field = walkway(this.venue, g.floor);
        const obstacles = field.obstacles.slice();
        if (nearPlayer) avoid(obstacles, g, px, pz, 0.79);
        if (nearGuest) avoid(obstacles, g, other.x, other.z, 0.82);
        this.props.forEach((item, j) => {
          const q = objects?.[j];
          const h = q?.[1] ?? item.y + 0.31;
          if (h + 0.41 > y && h - 0.41 < y + 1.8)
            avoid(
              obstacles,
              g,
              q?.[0] ?? item.x,
              q?.[2] ?? item.z,
              item.ball ? 0.68 : 0.84,
            );
        });
        // A display has several good viewing spots. If someone occupies
        // one, stop beside it. Keep exact targets for doors and landings.
        if (
          ["enter", "browse", "upstairs", "outside", "exit"].includes(g.stage)
        ) {
          const blocked = (z: number) =>
            obstacles.some(
              (r) => x >= r.left && x <= r.right && z >= r.near && z <= r.far,
            );
          if (blocked(z)) {
            const alternate = [z + 1, z - 1, z + 1.65, z - 1.65].find(
              (b) => b < field.bounds.far && !blocked(b),
            );
            if (alternate !== undefined) targetZ = z = alternate;
          }
          if (Math.hypot(x - g.x, z - g.z) < 0.001) return true;
        }
        const waypoint = this.paths[i].next(
          g,
          { x, z },
          field.bounds,
          obstacles,
          dt,
        );
        if (!waypoint) {
          turn(Math.atan2(g.z - z, x - g.x));
          return false;
        }
        x = waypoint.x;
        z = waypoint.z;
      }
      const dx = x - g.x,
        dz = z - g.z,
        d = Math.hypot(dx, dz);
      const heading = Math.atan2(-dz, dx);
      turn(heading);
      const stairs = onFlight(g);
      const pace = stairs ? (g.stage === "ascend" ? 0.84 : 0.96) : cruise;
      // Reduce speed in tight turns and ease into a walk after standing.
      const speed = Math.min(
        oldSpeed + dt * 4.8,
        pace * (0.19 + 0.81 * Math.max(0, Math.cos(face(heading)))),
      );
      const dist = Math.min(d, speed * dt);
      const a = g.x + (dx * dist) / d,
        b = g.z + (dz * dist) / d;
      const closing = (u: number, v: number, r: number) => {
        const next = Math.hypot(a - u, b - v);
        return next < r && next < Math.hypot(g.x - u, g.z - v);
      };
      if (
        (nearPlayer && closing(px, pz, 0.719)) ||
        (nearGuest && closing(other.x, other.z, 0.72))
      )
        return false;
      if (
        stairs &&
        objects?.some(
          ([x, h, z]) =>
            h + 0.35 > y && h - 0.35 < y + 1.8 && closing(x, z, 0.72),
        )
      )
        return false;
      g.x = a;
      g.z = b;
      g.speed = dist / dt;
      g.phase += (dist * 2 * Math.PI) / (stairs ? 0.64 : 1.41);
      if (Math.hypot(g.x - targetX, g.z - targetZ) >= 0.001) return false;
      g.x = targetX;
      g.z = targetZ;
      return true;
    };
    // A player can take the car elsewhere. Only passengers already across
    // the threshold go with it. Everyone else waits for an open landing.
    if (
      lift &&
      Math.abs(g.x) < 1.88 &&
      g.z <= sill - 0.52 &&
      (lift.busy || g.floor !== lift.floor)
    ) {
      g.stage = "ride";
      g.wait = 0;
      if (!lift.busy) {
        g.floor = lift.floor;
        g.stage = "leave";
      }
      return;
    }
    if (g.wait > 0) {
      turn(
        g.stage === "ride"
          ? -Math.PI / 2
          : look + 0.28 * Math.sin(g.wait * 1.3 + personality),
      );
      g.wait = Math.max(0, g.wait - dt);
      return;
    }
    switch (g.stage) {
      case "enter":
        if (go(side * 1.1, i ? 1.35 + 0.21 * personality : 2.65)) {
          g.stage = i ? "foot" : lift ? "approach" : "browse";
          g.wait = lift ? 0.8 : i ? 1.2 + 0.23 * personality : browseTime;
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
          go(-0.74, -5.4, false);
          break;
        }
        if (g.z > -6.749) {
          go(-0.74, -6.75, false);
          break;
        }
        if (go(-1.12, -8.48, false)) {
          g.stage = "ride";
          g.wait = 1.25;
        }
        break;
      case "ride":
        if (lift && !lift.busy)
          lift.dispatchGuest(g.floor === 0 ? g.destination : 0);
        break;
      case "leave":
        if (g.z < -6.751) {
          go(-0.74, -6.75, false);
          break;
        }
        if (go(-0.74, -4.72, false)) g.stage = g.floor ? "browse" : "exit";
        break;
      case "browse":
        if (go(side * (g.floor ? 1.69 : 1.27), g.floor ? 2.69 : 2.2)) {
          g.stage = g.floor ? "approach" : "exit";
          g.wait = g.floor ? 7.5 : 3.2;
        }
        break;
      case "foot":
      case "landing": {
        const up = g.stage === "foot";
        const entrance = up ? bottom : top;
        // Wait off the flight if the player occupies the middle of
        // the stairs. A walker hugging a rail leaves a passing lane.
        if (narrow && onSameFlight(g.floor - (up ? 0 : 1))) {
          if (g.x > 8.25) go(7.6, entrance);
          else turn(Math.atan2(g.z - pz, px - g.x));
          break;
        }
        const passLeft =
          nearPlayer && px > flightX && Math.abs(pz - entrance) < 2.25;
        if (go(flightX + (passLeft ? -0.49 : 0.45), entrance)) {
          if (!up) g.floor--;
          g.stage = up ? "ascend" : "descend";
        }
        break;
      }
      case "ascend":
      case "descend": {
        const up = g.stage === "ascend";
        const sign = up ? -1 : 1;
        const lane = flightX + 0.45;
        const dest = up ? top : bottom;
        let x = lane;
        // Pass on the open side of the flight. Yield back to the landing
        // if the center is occupied and neither lane can fit a second body.
        if (nearPlayer && px > 8.2 && Math.abs(g.z - pz) < 2.35) {
          x = px > flightX ? flightX - 0.49 : flightX + 0.55;
          if (narrow && sign * (pz - g.z) > 0) g.retreat = true;
        }
        // Finish yielding to the landing instead of oscillating at the
        // edge of the detection radius. Resume if the obstruction leaves.
        if (g.retreat) {
          if (!narrow || !onSameFlight(g.floor)) delete g.retreat;
          else {
            if (go(x, up ? bottom : top, false)) {
              if (!up) g.floor++;
              g.stage = up ? "foot" : "landing";
              delete g.retreat;
            }
            break;
          }
        }
        // Line up before passing a person or an object on a narrow flight.
        const prop = objects?.find(
          ([u, h, b]) =>
            u > 8.35 && Math.abs(h - y) < 1.9 && Math.abs(g.z - b) < 2.3,
        );
        if (prop) x = prop[0] > flightX ? flightX - 0.49 : flightX + 0.55;
        if (
          Math.abs(g.x - x) > 0.1 &&
          (prop || (nearPlayer && px > 8.2 && Math.abs(g.z - pz) < 2.35))
        ) {
          go(x, g.z, false);
          break;
        }
        if (go(x, dest, false)) {
          if (up) g.floor++;
          g.stage = up
            ? g.floor < g.destination
              ? "foot"
              : "upstairs"
            : g.floor
              ? "landing"
              : "exit";
        }
        break;
      }
      case "upstairs":
        if (go(1.45, 0.28 + 0.36 * personality)) {
          g.stage = "landing";
          g.wait = browseTime + 2;
        }
        break;
      case "exit":
        if (go(side * 1.1, 15.4)) {
          g.stage = "outside";
          g.wait = 2.4;
          g.visits = cycle + 1;
          if (lift || i)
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
