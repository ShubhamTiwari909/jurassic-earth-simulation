import { Interior } from "./interior";
import { building } from "./storey";
import type { Scene } from "three";
import { World, type Body, Circle, Box } from "planck";
import { pedestrians, type Pedestrian } from "./transit";
import { safe, type Pose } from "./navigation";
import type { Block } from "./types";

const visitorRadius = 0.35,
  personRadius = 0.33,
  activeRange = 24;
const visitorBit = 1,
  crowdBit = 2;
type Agent = { body: Body; pose: Pedestrian };

// Streets and platforms map scene (X,Z) to Planck (X,Y) in meters.
// Entering a west plaza building hands movement to a local 3D world.
export class CityPhysics {
  interior?: Interior;
  constructor(private scene?: Scene) {}
  dispose() {
    this.interior?.dispose();
    this.interior = undefined;
  }
  private world = new World();
  private visitor!: Body;
  private agents = new Map<number, Agent>();
  private fixtures: Body[] = [];
  private blocks: Block[] = [];
  private anchorX = Infinity;
  private anchorZ = Infinity;
  private time = -1;
  deck: Pose["deck"];

  private circle(x: number, z: number, visitor = false) {
    const radius = visitor ? visitorRadius : personRadius;
    const body = this.world.createDynamicBody({
      position: { x, y: z },
      fixedRotation: true,
      bullet: visitor,
      allowSleep: false,
    });
    body.createFixture(new Circle(radius), {
      density: 72 / (Math.PI * radius * radius),
      friction: 0,
      restitution: 0,
      filterCategoryBits: visitor ? visitorBit : crowdBit,
    });
    return body;
  }
  private wall(
    x: number,
    z: number,
    w: number,
    d: number,
    mask = visitorBit | crowdBit,
  ) {
    const body = this.world.createBody({ position: { x, y: z } });
    body.createFixture(new Box(w / 2, d / 2), {
      friction: 0,
      filterMaskBits: mask,
    });
    this.fixtures.push(body);
  }
  // Rebuild the nearby broad phase only after streaming or a long walk.
  private scenery(p: Pose, blocks: Block[]) {
    if (
      this.blocks === blocks &&
      Math.hypot(p.x - this.anchorX, p.z - this.anchorZ) < 8
    )
      return;
    for (const body of this.fixtures) this.world.destroyBody(body);
    this.fixtures = [];
    this.anchorX = p.x;
    this.anchorZ = p.z;
    this.blocks = blocks;
    if (p.deck === undefined) {
      for (const b of blocks)
        if (
          Math.abs(p.x - b.x) < 36 + b.w / 2 &&
          Math.abs(p.z - b.z) < 36 + b.d / 2
        )
          this.wall(b.x, b.z, b.w, b.d);
    } else if (p.deck !== "train") {
      const x = p.deck ? 500 : 0,
        z = p.deck ? -604.6 : -95.4;
      for (const side of [-1, 1]) {
        this.wall(x + side * 19.85, z, 1, 7);
        // Travelers can cross the track-side line to board.
        this.wall(
          x,
          z + side * 3.15,
          40,
          1,
          side === (p.deck ? 1 : -1) ? visitorBit : visitorBit | crowdBit,
        );
      }
    }
  }
  reset(p: Pose, blocks: Block[]) {
    this.dispose();
    this.world = new World();
    this.agents.clear();
    this.fixtures = [];
    this.anchorX = Infinity;
    this.deck = p.deck;
    this.time = p.time;
    this.visitor = this.circle(p.x, p.z, true);
    if (p.deck === "train") return;
    const center = p.deck === undefined ? building(p.x, p.z) : undefined;
    if (center !== undefined) {
      this.interior = new Interior(center, p, this.scene);
      return;
    }
    delete p.elevation;
    this.scenery(p, blocks);
    this.sync(p);
  }
  stop() {
    this.interior?.stop();
    if (this.visitor) this.visitor.setLinearVelocity({ x: 0, y: 0 });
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
      if (clear) return { body: this.circle(x, z), pose: { ...goal, x, z } };
    }
  }
  private sync(p: Pose) {
    const goals = pedestrians(p.time, p.x, p.z, activeRange, p.deck).filter(
      (g) => g.deck === p.deck,
    );
    for (const [id, a] of this.agents)
      if (!goals.some((g) => g.id === id)) {
        this.world.destroyBody(a.body);
        this.agents.delete(id);
      }
    for (const g of goals)
      if (!this.agents.has(g.id)) {
        const agent = this.spawn(g, p);
        if (agent) this.agents.set(g.id, agent);
      }
    return goals;
  }
  step(p: Pose, dx: number, dz: number, dt: number, blocks: Block[]) {
    if (p.deck === "train") return;
    if (this.interior) {
      this.interior.step(p, dx, dz, dt);
      if (building(p.x, p.z) === undefined) this.reset(p, blocks);
      return;
    }
    this.scenery(p, blocks);
    this.time = p.time;
    const goals = this.sync(p);
    // Approach desired velocity rather than snapping direction. Decelerate
    // faster on release and plant the feet when stopped, even in a crowd.
    const v = this.visitor.getLinearVelocity();
    const ax = dx / dt - v.x,
      az = dz / dt - v.y;
    const amount = Math.min(
      1,
      ((dx || dz ? 14 : 20) * dt) / (Math.hypot(ax, az) || 1),
    );
    const vx = v.x + ax * amount,
      vz = v.y + az * amount;
    this.visitor.setType(Math.hypot(vx, vz) < 0.0001 ? "static" : "dynamic");
    this.visitor.setLinearVelocity({ x: vx, y: vz });
    for (const g of goals) {
      const agent = this.agents.get(g.id);
      if (!agent) continue;
      const { body, pose } = agent;
      const ex = g.x - pose.x,
        ez = g.z - pose.z;
      // Track the scheduled route with a bounded correction. A person held
      // up by a contact walks back to the route instead of teleporting.
      const stationary = g.speed === 0 && Math.hypot(ex, ez) < 0.015;
      body.setType(stationary ? "static" : "dynamic");
      if (stationary) continue;
      const ux = g.speed * Math.cos(g.yaw) + 3 * ex,
        uz = -g.speed * Math.sin(g.yaw) + 3 * ez;
      const k = Math.min(1, 1.95 / (Math.hypot(ux, uz) || 1));
      body.setLinearVelocity({ x: ux * k, y: uz * k });
    }
    this.world.step(dt, 8, 6);
    const pos = this.visitor.getPosition();
    p.x = Math.max(-999.64, Math.min(999.64, pos.x));
    p.z = Math.max(-999.64, Math.min(999.64, pos.y));
    if (p.x !== pos.x || p.z !== pos.y)
      this.visitor.setTransform({ x: p.x, y: p.z }, 0);
    if (p.deck === undefined && building(p.x, p.z) !== undefined) {
      this.reset(p, blocks);
      return;
    }
    for (const { body, pose } of this.agents.values()) {
      const q = body.getPosition(),
        mx = q.x - pose.x,
        mz = q.y - pose.z;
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
      pose.z = q.y;
    }
  }
}
