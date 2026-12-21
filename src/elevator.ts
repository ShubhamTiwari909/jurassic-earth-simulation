import * as C from "cannon-es";
import * as T from "three";
import type { Pose } from "./navigation";
import { level } from "./storey";
import { sill, duration, doorTime, travel, type LiftState } from "./lift-state";
import { type Tower } from "./venues";

export class Elevator {
  private car = new T.Vector3();
  private updatePanels: () => void;
  private doors: T.Vector3[][] = [];
  private gates: C.Body[] = [];
  private platform: C.Body;
  private state: LiftState;
  constructor(
    readonly tower: Tower,
    p: Pick<Pose, "lift">,
    group: T.Group,
    world?: C.World,
    private rider = new C.Body(),
  ) {
    this.state = p.lift ?? { from: 0, to: 0, elapsed: 0 };
    p.lift = this.state;
    // Two batches cover the moving car and all door leaves. The vectors
    // locate each articulated part in the building's local coordinates.
    const parts: {
      origin: T.Vector3;
      color: number;
      offset: T.Vector3;
      size: T.Vector3;
      lit: boolean;
    }[] = [];
    const panel = (
      g: T.Vector3,
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      lit = false,
    ) => {
      parts.push({
        origin: g,
        color,
        offset: new T.Vector3(x, y, z),
        size: new T.Vector3(w, h, d),
        lit,
      });
    };
    const metal = 0x31434b,
      gold = 0xd9ac69,
      lamp = 0xffe7bc;

    panel(this.car, metal, 0, -0.105, -8, 3.76, 0.21, 4);
    panel(this.car, 0xbe9367, 0, -0.014, -8, 3.44, 0.03, 3.75);
    panel(this.car, metal, 0, 3, -8, 3.78, 0.18, 4);
    panel(this.car, lamp, 0, 2.902, -8, 3.31, 0.035, 3.56, true);
    panel(this.car, gold, 0, 1, -9.69, 3.62, 0.07, 0.09);
    for (const sign of [-1, 1]) {
      panel(this.car, tower.color, 1.85 * sign, 1.47, -8, 0.1, 2.95, 3.94);
      panel(this.car, gold, 1.69 * sign, 1, -8, 0.08, 0.08, 3.51);
      for (const z of [-9.68, -6.22])
        panel(this.car, lamp, sign * 1.77, 1.5, z, 0.065, 2.89, 0.065, true);
      for (let j = 0; j < 11; j++)
        panel(
          this.car,
          gold,
          1.79 * sign,
          1.5,
          -9.5 + j * 0.3,
          0.03,
          2.94,
          0.032,
        );
    }
    this.platform = new C.Body({
      type: C.Body.KINEMATIC,
      material: new C.Material({ friction: 0, restitution: 0 }),
      shape: new C.Box(new C.Vec3(1.9, 0.1, 2)),
      collisionFilterGroup: 1,
      collisionFilterMask: 2,
    });
    world?.addBody(this.platform);
    for (let i = 0; i < tower.floors.length; i++) {
      this.doors.push(
        [-1, 1].map((sign) => {
          const g = new T.Vector3();
          panel(g, metal, 0, 1.5, 0, 1.1, 3, 0.065);
          panel(g, gold, sign * 0.46, 1.5, 0.04, 0.04, 2.98, 0.025);
          for (let j = 0; j < 4; j++)
            panel(g, 0x556972, 0, 0.3 + j * 0.8, 0.037, 0.99, 0.01, 0.012);
          panel(g, lamp, -sign * 0.49, 1.5, 0, 0.027, 2.87, 0.088, true);

          return g;
        }),
      );
      const gate = new C.Body({
        position: new C.Vec3(0, i * level + 1.51, sill),
        shape: new C.Box(new C.Vec3(1.12, 1.51, 0.095)),
        collisionFilterGroup: 1,
      });
      this.gates.push(gate);
      world?.addBody(gate);
    }
    const batches = [false, true].map((lit) => {
      const list = parts.filter((p) => p.lit === lit);
      const mat = lit
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ metalness: 0.23, roughness: 0.4 });
      const mesh = new T.InstancedMesh(new T.BoxGeometry(), mat, list.length);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      list.forEach((p, i) => mesh.setColorAt(i, new T.Color(p.color)));
      group.add(mesh);
      return { list, mesh };
    });
    const matrix = new T.Matrix4(),
      offset = new T.Vector3();
    this.updatePanels = () => {
      for (const { mesh, list } of batches) {
        list.forEach(({ origin, offset: local, size }, i) => {
          matrix
            .makeScale(size.x, size.y, size.z)
            .setPosition(offset.addVectors(origin, local));
          mesh.setMatrixAt(i, matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
    this.render();
  }
  private render() {
    const { height, open, landing, idle } = travel(this.state);
    this.platform.position.set(0, height - 0.1, -8);
    this.platform.aabbNeedsUpdate = true;
    this.car.y = height;
    this.doors.forEach((pair, i) => {
      const amount = i === landing ? open : 0;
      pair.forEach((g, j) =>
        g.set((j ? 1 : -1) * (0.55 + amount * 1.12), i * level, sill - 0.06),
      );
      // The threshold remains solid for the whole close/travel/open cycle.
      // Loose objects always stay on the landing.
      this.gates[i].collisionFilterMask = idle && i === landing ? 4 : 6;
    });
    this.updatePanels();
  }
  // Passenger crossings reserve the sill until both feet clear the gate.
  // A player's request made during that short interval takes priority.
  private crossing = false;
  private heldForPlayer = false;
  interlock(crossing: boolean) {
    this.crossing = crossing;
    const to = this.state.pending;
    if (to === undefined || crossing) return;
    const q = this.rider.position;
    delete this.state.pending;
    if (Math.abs(q.x) > 1.85 || Math.abs(q.z - sill) > 0.48) this.send(to);
  }
  get inside() {
    const q = this.rider.position;
    return q.z < sill - 0.49 && Math.abs(q.x) < 1.85;
  }
  get floor() {
    return this.state.to;
  }
  get busy() {
    return (
      this.state.from !== this.state.to || this.state.pending !== undefined
    );
  }
  get canChoose() {
    return this.inside && !this.busy;
  }
  get status() {
    const q = this.rider.position,
      s = this.state;
    if (Math.abs(q.x) > 2.9 || q.z > -2.2) return "";
    if (s.pending !== undefined)
      return "Boarding · departing for " + (s.pending + 1) + "F";
    if (this.busy) {
      const passed = Math.round(travel(s).height / level) + 1;
      return (
        "Lift " +
        passed +
        " " +
        (s.to > s.from ? "↑" : "↓") +
        " " +
        (s.to + 1) +
        " · " +
        this.tower.floors[s.to]
      );
    }
    if (this.inside) return "";
    if (this.heldForPlayer) return "Lift held · step in or move back";
    if (Math.abs(q.y - s.to * level) < 0.3)
      return q.z < sill ? "Step further inside" : "Lift open · walk inside";
    return "";
  }
  private send(to: number, guest = false) {
    if (
      this.busy ||
      to === this.floor ||
      !Number.isInteger(to) ||
      to < 0 ||
      to >= this.tower.floors.length
    )
      return;
    this.heldForPlayer = false;
    if (!guest) this.state.reserved = 8;
    if (this.crossing) {
      this.state.pending = to;
      return;
    }
    this.state.to = to;
    this.state.elapsed = 0;
    this.render();
  }
  dispatchGuest(to: number) {
    if (this.crossing || this.state.reserved || this.inside) return;
    const q = this.rider.position;
    // Do not shut the doors on a player approaching this landing.
    if (
      Math.abs(q.x) < 2.75 &&
      q.z < sill + 3.5 &&
      Math.abs(q.y - this.floor * level) < 1.85
    ) {
      this.heldForPlayer = true;
      return;
    }
    this.send(to, true);
  }
  choose(n: number) {
    if (this.canChoose) this.send(n);
  }
  call() {
    const q = this.rider.position;
    const floor = Math.round(q.y / level);
    if (
      this.busy ||
      floor === this.floor ||
      Math.abs(q.x) > 2.65 ||
      q.z > sill + 3.5 ||
      q.z < sill + 0.43
    )
      return;
    return {
      label: "Call elevator · " + (floor + 1) + "F",
      run: () => this.send(floor),
    };
  }
  // The rider can turn freely while the doors are interlocked. During
  // travel the cabin constrains their position to the moving floor.
  advance(dt: number) {
    const s = this.state;
    // Give the player time to step out, look around and board again.
    if (s.from === s.to) {
      if (s.reserved) s.reserved = Math.max(0, s.reserved - dt);
      return false;
    }
    const riding = this.inside;
    s.elapsed += dt;
    if (s.elapsed >= duration(s) + 2 * doorTime) {
      s.from = s.to;
      s.elapsed = 0;
    }
    this.render();
    if (riding) {
      this.rider.position.y = this.car.y;
      this.rider.aabbNeedsUpdate = true;
      this.rider.velocity.setZero();
    }
    return riding;
  }
}
