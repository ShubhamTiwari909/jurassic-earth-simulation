import { routine } from "./routines";
import { heading } from "./maneuvers";
import type { RoadUser } from "./fleet";
import { cityBounds } from "./metro";
import { clear, rect, route, type Rect, type Point } from "./pathfinding";
import { avoid } from "./walkways";
import { nearby, visitsAt, Visitors } from "./visits";
import { Interior } from "./interior";
import { building } from "./venues";
import type { Scene } from "three";
import * as C from "cannon-es";
import { platformHeight } from "./journey";
import { walker, pedestrians, type Pedestrian } from "./transit";
import { safe, type Pose } from "./navigation";
import type { Block } from "./types";
import { slabs, type Launch } from "./tracks";

const visitorRadius = 0.35,
  personRadius = 0.33,
  activeRange = 24;
const visitorBit = 1,
  crowdBit = 2;
type Agent = {
  body: C.Body;
  pose: Pedestrian;
  nextPlan?: number;
  via?: Point | null;
};

// Outdoor bodies use absolute city coordinates. Interiors have local origins.
export class CityPhysics {
  interior?: Interior;
  private visitors?: Visitors;
  get guests() {
    return this.visitors?.snapshot() ?? [];
  }
  private approach(p: Pose) {
    const v = nearby(p);
    if (this.visitors?.venue === v) return;
    this.visitors?.dispose();
    this.visitors = undefined;
    if (v) {
      this.visitors = new Visitors(
        v,
        visitsAt(v, p),
        this.world,
        undefined,
        this.scene,
      );
      this.visitors.sync(false);
    } else delete p.visit;
  }
  constructor(private scene?: Scene) {}
  dispose() {
    this.visitors?.dispose();
    this.visitors = undefined;
    this.interior?.dispose();
    this.interior = undefined;
  }
  private world!: C.World;
  private visitor!: C.Body;
  private agents = new Map<number, Agent>();
  private fixtures: C.Body[] = [];
  private street: Rect[] = [];
  private blocks: Block[] = [];
  private traffic = new Map<RoadUser, C.Body>();
  trackBuses(p: Pose, buses: RoadUser[]) {
    for (const [b, body] of this.traffic)
      if (!buses.includes(b)) {
        this.world.removeBody(body);
        this.traffic.delete(b);
      }
    for (const b of buses) {
      let body = this.traffic.get(b);
      if (
        Math.hypot(b.x - p.x, b.z - p.z) > 32 ||
        p.deck !== undefined ||
        this.interior
      ) {
        if (body) {
          this.world.removeBody(body);
          this.traffic.delete(b);
        }
        continue;
      }
      if (!body) {
        body = new C.Body({
          type: C.Body.KINEMATIC,
          shape: new C.Box(
            new C.Vec3(
              (b.turn?.w ?? b[b.vertical ? "w" : "d"]) / 2,
              (b.h ?? 3.2) / 2,
              (b.turn?.d ?? b[b.vertical ? "d" : "w"]) / 2,
            ),
          ),
          collisionFilterGroup: 4,
          collisionFilterMask: 3,
        });
        this.world.addBody(body);
        this.traffic.set(b, body);
      }
      body.quaternion.setFromAxisAngle(
        new C.Vec3(0, 1, 0),
        b.yaw ?? heading(b),
      );
      body.position.set(b.x, (b.h ?? 3.2) / 2, b.z);
      body.aabbNeedsUpdate = true;
    }
  }
  private anchorX = Infinity;
  private anchorZ = Infinity;
  private time = -1;
  deck: Pose["deck"];

  private grounded = true;
  get feet() {
    return this.visitor.position.y;
  }
  get airborne() {
    return !this.grounded && !this.interior;
  }
  jump(climb = false) {
    if (!this.grounded || this.interior || this.deck === "train") return;
    this.grounded = false;
    this.visitor.velocity.y = climb ? 5.15 : 3.85;
  }
  // A thrown visitor cannot steer until the roll has finished.
  private tumble = 0;
  private landing = 0;
  get fall() {
    return this.interior || this.grounded ? 0 : this.visitor.velocity.y;
  }
  get tumbling() {
    return this.interior ? 0 : this.tumble;
  }
  // Speed of the last hard landing in m/s, reported once.
  takeLanding() {
    const v = this.landing;
    this.landing = 0;
    return v;
  }
  // Horizontal momentum survives a jump from a wing or rope until landing.
  private flung = false;
  get velocity() {
    const v = this.visitor?.velocity;
    return !v || this.interior || this.grounded
      ? { x: 0, y: 0, z: 0 }
      : { x: v.x, y: v.y, z: v.z };
  }
  launch({ vx, vy, vz, tumble }: Launch) {
    if (this.interior || this.deck !== undefined) return;
    this.visitor.type = C.Body.DYNAMIC;
    this.visitor.velocity.set(vx, vy, vz);
    this.tumble = tumble;
    this.flung = true;
    this.grounded = false;
  }
  private character(x: number, z: number, visitor = false) {
    const r = visitor ? visitorRadius : personRadius;
    const b = new C.Body({
      mass: 72,
      fixedRotation: true,
      linearDamping: 0,
      position: new C.Vec3(x, this.deck === undefined ? 0 : platformHeight, z),
      material: new C.Material({ friction: 0, restitution: 0 }),
      collisionFilterGroup: visitor ? visitorBit : crowdBit,
    });
    for (const y of [r, 0.9, 1.8 - r])
      b.addShape(new C.Sphere(r), new C.Vec3(0, y, 0));
    this.world.addBody(b);
    return b;
  }
  private wall(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    base = 0,
    mask = visitorBit | crowdBit,
    yaw = 0,
  ) {
    const body = new C.Body({
      shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)),
      position: new C.Vec3(x, base + h / 2, z),
      collisionFilterGroup: 4,
      collisionFilterMask: mask,
    });
    if (yaw) body.quaternion.setFromAxisAngle(new C.Vec3(0, 1, 0), yaw);
    this.world.addBody(body);
    this.fixtures.push(body);
  }
  // Rebuild the nearby broad phase only after streaming or a long walk.
  private scenery(p: Pose, blocks: Block[]) {
    if (
      this.blocks === blocks &&
      Math.hypot(p.x - this.anchorX, p.z - this.anchorZ) < 8
    )
      return;
    for (const body of this.fixtures) this.world.removeBody(body);
    this.fixtures = [];
    this.street = [];
    this.anchorX = p.x;
    this.anchorZ = p.z;
    this.blocks = blocks;

    for (const b of blocks)
      if (
        Math.abs(p.x - b.x) < 36 + b.w / 2 &&
        Math.abs(p.z - b.z) < 36 + b.d / 2
      ) {
        this.wall(b.x, b.z, b.w, b.d, b.h ?? 5.1, b.base);
        if ((b.base ?? 0) < 1.85 && (b.base ?? 0) + (b.h ?? 5.1) > 0)
          this.street.push(rect(b.x, b.z, b.w / 2 + 0.365, b.d / 2 + 0.365));
      }
    if (this.deck === undefined)
      for (const s of slabs(p.x, p.z))
        this.wall(s.x, s.z, s.w, s.d, s.h, s.top - s.h, visitorBit, s.yaw);
    for (const [x, z, sign] of [
      [0, -95.4, 1],
      [500, -604.6, -1],
    ]) {
      if (Math.abs(p.x - x) > 60 || Math.abs(p.z - z) > 40) continue;
      this.wall(x, z, 39, 5.8, 0.8, platformHeight - 0.8);
      // Temporary support for scheduled travelers crossing the train sill.
      this.wall(x, z - sign * 4, 39, 2.8, 0.8, platformHeight - 0.8, crowdBit);
      for (const side of [-1, 1]) {
        this.wall(x + side * 19.85, z, 1, 7, 1.32, platformHeight);
        this.wall(
          x,
          z + side * 3.15,
          40,
          1,
          1.32,
          platformHeight,
          side === -sign ? visitorBit : visitorBit | crowdBit,
        );
      }
    }
  }
  reset(p: Pose, blocks: Block[], rise = 0) {
    this.dispose();
    this.world = new C.World({ gravity: new C.Vec3(0, -9.81, 0) });
    this.world.broadphase = new C.SAPBroadphase(this.world);
    this.world.defaultContactMaterial.friction = 0;
    const ground = new C.Body({
      shape: new C.Plane(),
      collisionFilterGroup: 4,
      collisionFilterMask: 3,
    });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(ground);
    this.grounded = true;
    this.tumble = this.landing = 0;
    this.flung = false;
    this.traffic.clear();
    this.agents.clear();
    this.fixtures = [];
    this.anchorX = Infinity;
    this.deck = p.deck;
    this.time = p.time;
    this.visitor = this.character(p.x, p.z, true);
    if (p.deck !== undefined || !nearby(p)) delete p.visit;
    if (p.deck === "train") return;
    const venue =
      p.deck === undefined && (p.streetY ?? 0) < 4
        ? building(p.x, p.z)
        : undefined;
    if (venue) {
      if (p.streetY !== undefined) p.elevation = p.streetY;
      delete p.streetY;
      const state = visitsAt(venue, p);
      if (state.lift) p.lift = state.lift;
      this.interior = new Interior(venue, p, this.scene, rise);
      this.visitors = new Visitors(
        venue,
        state,
        this.interior.world,
        this.interior.lift,
      );
      this.visitors.sync(true);
      return;
    }
    delete p.lift;
    delete p.elevation;
    if (p.streetY !== undefined && p.deck === undefined) {
      this.visitor.position.y = p.streetY;
      this.visitor.velocity.y = rise;
      this.grounded = false;
    } else delete p.streetY;
    this.scenery(p, blocks);
    this.sync(p);
    this.approach(p);
  }
  stop() {
    this.interior?.stop();
    if (this.visitor) this.visitor.velocity.x = this.visitor.velocity.z = 0;
  }
  pose(id: number, time: number) {
    if (this.time === time) return this.agents.get(id)?.pose;
  }
  snapshot() {
    return [...this.agents.values()].map(({ pose }) => ({ ...pose }));
  }
  private spawn(goal: Pedestrian, p: Pose) {
    // A reload or fast-forward may put a scheduled pedestrian on the visitor.
    // Keep the saved camera fixed and find the nearest clear queue position.
    for (let j = 0; j <= 48; j++) {
      const r = j === 0 ? 0 : Math.ceil(j / 12) * 0.8;
      const x = goal.x + r * Math.cos((j * Math.PI) / 6),
        z = goal.z + r * Math.sin((j * Math.PI) / 6);
      if (Math.hypot(p.x - x, p.z - z) < visitorRadius + personRadius - 0.006)
        continue;
      if (p.deck === undefined && !safe("city", x, z, this.blocks)) continue;
      if (
        p.deck !== undefined &&
        Math.abs(z - (p.deck ? -604.6 : -95.4)) > 2.3 &&
        j !== 0
      )
        continue;
      let clear = true;
      for (const { pose } of this.agents.values())
        if (Math.hypot(x - pose.x, z - pose.z) < 2 * personRadius + 0.02)
          clear = false;
      if (clear) return { body: this.character(x, z), pose: { ...goal, x, z } };
    }
  }
  private sync(p: Pose) {
    const goals = pedestrians(
      p.time,
      p.x,
      p.z,
      activeRange,
      p.deck,
      p.time + (p.offsets?.[2] ?? 0),
    ).filter((g) => g.deck === p.deck);
    for (const [id, a] of this.agents)
      if (!goals.some((g) => g.id === id)) {
        this.world.removeBody(a.body);
        this.agents.delete(id);
      }
    for (const g of goals)
      if (!this.agents.has(g.id)) {
        const agent = this.spawn(g, p);
        if (agent) this.agents.set(g.id, agent);
      }
    return goals;
  }
  // Street walkers retain the timetable as their long-term goal. Look
  // ahead along the curve to find an unobstructed point to rejoin it.
  private steer(a: Agent, p: Pose) {
    const q = a.pose;
    if (p.deck !== undefined || (q.id >= 18 && q.id < 100)) return;
    if (a.via && Math.hypot(q.x - a.via.x, q.z - a.via.z) < 0.15)
      a.nextPlan = 0;
    if ((a.nextPlan ?? 0) > p.time) return a.via;
    a.nextPlan = p.time + 0.23 + (q.id % 4) * 0.02;
    a.via = undefined;
    const bounds = rect(q.x, q.z, 7);
    const obstacles = this.street.filter(
      (r) =>
        r.right > bounds.left &&
        r.left < bounds.right &&
        r.near < bounds.far &&
        r.far > bounds.near,
    );
    // Reserve the next half-second of moving traffic before choosing a detour.
    for (const b of this.traffic.keys()) {
      if (b.speed < 0.5 || Math.hypot(b.x - q.x, b.z - q.z) > 12) continue;
      const yaw = b.yaw ?? heading(b);
      for (const offset of [0, 0.25, 0.5]) {
        avoid(
          obstacles,
          q,
          b.x - Math.sin(yaw) * offset * b.speed,
          b.z - Math.cos(yaw) * offset * b.speed,
          Math.min(b.w, b.d) / 2 + 0.5,
        );
      }
    }
    if ((p.streetY ?? 0) < 1.8) avoid(obstacles, q, p.x, p.z, 0.89);
    for (const b of this.agents.values()) {
      if (a !== b && Math.hypot(q.x - b.pose.x, q.z - b.pose.z) < 3)
        avoid(obstacles, q, b.pose.x, b.pose.z, 0.8);
    }
    for (const seconds of [1.35, 2.6, 4]) {
      const target =
        q.id >= 100
          ? routine(q.id, p.time + seconds)
          : walker(q.id, p.time + seconds, Infinity, 0);
      if (seconds === 1.35 && clear(q, target, obstacles)) return;
      const path = route(q, target, bounds, obstacles);
      if (path.length) return (a.via = path[0]);
    }
    // The physical solver keeps the walker clear while an exit is blocked.
    return (a.via = null);
  }
  step(p: Pose, dx: number, dz: number, dt: number, blocks: Block[]) {
    if (p.deck === "train") return;
    if (this.interior) {
      this.visitors?.step(p, dt, true);
      this.interior.step(p, dx, dz, dt);
      if (building(p.x, p.z) === undefined) {
        if (p.elevation !== undefined && p.elevation > 0.001)
          p.streetY = p.elevation;
        this.reset(p, blocks, this.interior.rise);
      }
      return;
    }
    this.scenery(p, blocks);
    this.time = p.time;
    this.approach(p);
    this.visitors?.step(p, dt, false);
    const goals = this.sync(p);
    // Approach desired velocity rather than snapping direction. Decelerate
    // faster on release and plant the feet when stopped, even in a crowd.
    const v = this.visitor.velocity;
    const rolling = this.tumble > 0;
    const ax = (rolling ? 0 : dx / dt) - v.x,
      az = (rolling ? 0 : dz / dt) - v.z;
    if (this.grounded) this.flung = false;
    const grip = rolling
      ? this.grounded
        ? 6.5
        : 0
      : this.flung
        ? dx || dz
          ? 5
          : 0.8
        : dx || dz
          ? 14
          : 20;
    const amount = Math.min(1, (grip * dt) / (Math.hypot(ax, az) || 1));
    const vx = v.x + ax * amount,
      vz = v.z + az * amount;
    if (rolling)
      this.tumble = Math.max(this.grounded ? 0 : 0.35, this.tumble - dt);

    const planted =
      !rolling &&
      Math.hypot(vx, vz) < 0.0001 &&
      this.grounded &&
      Math.abs(v.y) < 0.01;
    this.visitor.type = planted ? C.Body.KINEMATIC : C.Body.DYNAMIC;
    v.set(planted ? 0 : vx, planted ? 0 : v.y, planted ? 0 : vz);
    for (const g of goals) {
      const agent = this.agents.get(g.id);
      if (!agent) continue;
      const { body, pose } = agent;
      if (g.activity) pose.activity = g.activity;
      const ex = g.x - pose.x,
        ez = g.z - pose.z;
      // Track the scheduled route with a bounded correction. A person held
      // up by a contact walks back to the route instead of teleporting.
      const stationary = g.speed === 0 && Math.hypot(ex, ez) < 0.015;
      body.type = stationary ? C.Body.KINEMATIC : C.Body.DYNAMIC;
      if (stationary) {
        body.velocity.setZero();
        continue;
      }
      const via = this.steer(agent, p);
      if (via === null) {
        body.velocity.x = body.velocity.z = 0;
        continue;
      }
      const rate = via
        ? Math.max(g.speed, 0.82) /
          Math.max(0.12, Math.hypot(via.x - pose.x, via.z - pose.z))
        : 0;
      const ux = via
          ? (via.x - pose.x) * rate
          : g.speed * Math.cos(g.yaw) + 3 * ex,
        uz = via
          ? (via.z - pose.z) * rate
          : -g.speed * Math.sin(g.yaw) + 3 * ez;
      const k = Math.min(1, 1.95 / (Math.hypot(ux, uz) || 1));
      body.velocity.set(ux * k, body.velocity.y, uz * k);
    }

    v.y = Math.max(-45, v.y);
    const falling = v.y,
      flying = !this.grounded;
    for (let i = 0; i < 2; i++) this.world.step(dt / 2);
    const pos = this.visitor.position;
    this.grounded =
      planted ||
      this.world.contacts.some(
        (c) =>
          (c.bi === this.visitor && c.ni.y < -0.65) ||
          (c.bj === this.visitor && c.ni.y > 0.65),
      );
    // About four metres of free fall. Roll out of it and carry on.
    if (flying && this.grounded && falling < -8.8) {
      this.landing = -falling;
      this.tumble = Math.max(this.tumble, Math.min(2, 0.5 - falling * 0.045));
    }
    p.x = pos.x = Math.max(
      -cityBounds.x + 0.36,
      Math.min(cityBounds.x - 0.36, pos.x),
    );
    p.z = pos.z = Math.max(
      -cityBounds.z + 0.36,
      Math.min(cityBounds.z - 0.36, pos.z),
    );
    if (p.deck === undefined && pos.y > 0.001) p.streetY = pos.y;
    else delete p.streetY;
    if (p.deck === undefined && pos.y < 4 && building(p.x, p.z) !== undefined) {
      this.reset(p, blocks, v.y);
      return;
    }
    for (const { body, pose } of this.agents.values()) {
      const q = body.position,
        mx = q.x - pose.x,
        mz = q.z - pose.z;
      const distance = Math.hypot(mx, mz);
      pose.speed = distance / dt;
      pose.phase += (distance * 2 * Math.PI) / 1.41;
      if (distance > 0.001) {
        const delta = Math.atan2(-mz, mx) - pose.yaw;
        pose.yaw += Math.max(
          -5 * dt,
          Math.min(5 * dt, Math.atan2(Math.sin(delta), Math.cos(delta))),
        );
      }
      pose.x = q.x;
      pose.z = q.z;
    }
  }
}
