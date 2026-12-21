import { Elevator } from "./elevator";
import { highrise } from "./highrise";
import { floorCount } from "./venues";
import type { Venue } from "./venues";
import * as C from "cannon-es";
import * as T from "three";
import type { Pose } from "./navigation";
import {
  edge,
  end,
  flightX,
  level,
  furnitureItems,
  stairHeight,
  start,
  steps,
  storey,
} from "./storey";
import { publicTower } from "./west";

const fixed = 1,
  walker = 2,
  movable = 4;
const radius = 0.35;
const up = new C.Vec3(1, 0, 0);
export class Interior {
  readonly world = new C.World({
    gravity: new C.Vec3(0, -9.81, 0),
    allowSleep: true,
  });
  private visitor = new C.Body({
    mass: 72,
    fixedRotation: true,
    linearDamping: 0,
    allowSleep: false,
    collisionFilterGroup: walker,
    material: new C.Material({ friction: 0, restitution: 0 }),
  });
  private group = new T.Group();
  private objects: C.Body[] = [];
  private shadows = new T.Group();
  private held = -1;
  readonly lift?: Elevator;
  private pieces: ReturnType<typeof furnitureItems>;
  private surface = new C.Material({ friction: 0.68, restitution: 0.64 });
  constructor(
    readonly venue: Venue,
    p: Pose,
    scene?: T.Scene,
    initialRise = 0,
  ) {
    this.visitor.velocity.y = initialRise;
    const w = this.world;
    const sweep = new C.SAPBroadphase(w);
    if ("floors" in venue) sweep.axisIndex = 1;
    w.broadphase = sweep;
    const box = (
      x: number,
      y: number,
      z: number,
      width: number,
      h: number,
      d: number,
      mask = walker | movable,
      angle = 0,
    ) => {
      const b = new C.Body({
        type: C.Body.STATIC,
        position: new C.Vec3(x, y, z),
        shape: new C.Box(new C.Vec3(width / 2, h / 2, d / 2)),
        material: this.surface,
        collisionFilterGroup: fixed,
        collisionFilterMask: mask,
      });
      b.quaternion.setFromAxisAngle(up, angle);
      w.addBody(b);
    };
    const { x: center, z: originZ, warm: cafe } = venue;
    const noop = () => {};
    // Both floor layouts emit collision heights alongside the artwork.
    const high = "floors" in venue;
    const floors = floorCount(venue);
    if (high) highrise(venue, true, noop, box);
    else {
      publicTower(
        venue,
        true,
        noop,
        (x, z, width, depth, h = 5.1, base = 0) => {
          box(x - center, base + h / 2, z - originZ, width, h, depth);
        },
      );
      storey(venue, noop, box);
      box(0, -0.15, 0, 23, 0.3, 22);
    }
    box(0, 2, 10, 4, 4, 0.16, movable); // keep loose items inside the doors
    box(0, 4.47, 10, 4, 1.24, 0.25);
    // Feet follow the continuous pitch of the stair nosings. Loose objects
    // hit each tread, so an off-center drop can roll or tumble downstairs.
    const length = start - end,
      angle = Math.atan2(level, length);
    for (let n = 0; n < floors - 1; n++) {
      box(
        flightX,
        n * level + level / 2 - 0.1 * Math.cos(angle),
        (start + end) / 2 - 0.1 * Math.sin(angle),
        2.05,
        0.2,
        Math.hypot(length, level),
        walker,
        angle,
      );
      if (!high) {
        box(edge, level / 2, (start + end) / 2, 0.1, level, length);
        box(flightX, 2.2, end - 0.06, 2, 4.4, 0.12);
        box(10.62, 4.5, 0, 0.44, 9, 20);
      }
      for (let i = 0; i < steps; i++) {
        const h = (level * (i + 1)) / steps;
        box(
          flightX,
          n * level + h - (high ? 0.115 : h / 2),
          start - ((i + 0.5) * length) / steps,
          2,
          high ? 0.23 : h,
          length / steps,
          movable,
        );
      }
    }
    for (const h of [radius, 0.91, 1.47])
      this.visitor.addShape(new C.Sphere(radius), new C.Vec3(0, h, 0));
    this.visitor.position.set(p.x - center, p.elevation ?? 0, p.z - originZ);
    p.elevation = this.visitor.position.y;
    w.addBody(this.visitor);
    this.group.position.set(center, 0, originZ);
    scene?.add(this.group);
    this.pieces = furnitureItems(venue);
    for (const [i, item] of this.pieces.entries()) {
      const size = item.ball ? 0.265 : 0.31;
      const body = new C.Body({
        mass: item.ball ? 1.6 : 6,
        shape: item.ball
          ? new C.Sphere(size)
          : new C.Box(new C.Vec3(size, size, size)),
        collisionFilterGroup: movable,
        material: new C.Material({
          friction: 0.6,
          restitution: item.ball ? 0.8 : 0.06,
        }),
        angularDamping: item.ball ? 0.42 : 0.16,
        linearDamping: 0.14,
      });
      const saved = p.items?.[venue.key]?.[i];
      body.position.set(item.x, item.y + size + 0.005, item.z);
      if (saved) {
        body.position.set(saved[0], saved[1], saved[2]);
        body.quaternion.set(saved[3], saved[4], saved[5], saved[6]);
      }
      w.addBody(body);
      this.objects.push(body);
      const node = new T.Group();
      this.group.add(node);
      function piece(geo: T.BufferGeometry, color: number) {
        const mesh = new T.Mesh(
          geo,
          new T.MeshStandardMaterial({ color, roughness: 0.49 }),
        );
        mesh.castShadow = mesh.receiveShadow = true;
        node.add(mesh);
        return mesh;
      }
      if (item.ball) {
        piece(new T.SphereGeometry(size, 24, 16), cafe ? 0xe87f31 : 0x179785);
        piece(new T.TorusGeometry(size, 0.012, 6, 36), 0xffedbb).rotation.x =
          Math.PI / 2;
      } else {
        piece(new T.BoxGeometry(0.62, 0.62, 0.62), cafe ? 0xa6693d : 0x397785);
        for (const s of [-1, 1]) {
          piece(new T.BoxGeometry(0.045, 0.635, 0.635), 0x26383c).position.x =
            s * 0.21;
          piece(new T.BoxGeometry(0.64, 0.04, 0.64), 0xdca259).position.y =
            s * 0.275;
        }
      }
    }
    // Small contact shadows are visible even on the low graphics preset.
    for (const item of this.pieces) {
      const shadow = new T.Mesh(
        new T.PlaneGeometry(1.46, 1.46),
        new T.ShaderMaterial({
          uniforms: {
            strength: { value: 0 },
            shape: { value: item.ball ? 0 : 1 },
          },
          transparent: true,
          depthWrite: false,
          vertexShader:
            "varying vec2 v; void main(){ v=2.*uv-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
          fragmentShader:
            "varying vec2 v; uniform float strength,shape; void main(){float d=length(max(abs(v)-shape*.31,0.)); gl_FragColor=vec4(.053,.027,.014,strength*(1.-smoothstep(.0,.66,d)));}",
        }),
      );
      shadow.rotation.x = -Math.PI / 2;
      this.shadows.add(shadow);
    }
    this.group.add(this.shadows);
    if (high) this.lift = new Elevator(venue, p, this.group, w, this.visitor);
    this.sync(p);
  }
  get rise() {
    return this.visitor.velocity.y;
  }
  stop() {
    this.visitor.velocity.setZero();
  }
  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  }
  private sync(p: Pose) {
    const positions = this.objects.map((b, i) => {
      const mesh = this.group.children[i];
      mesh.position.copy(b.position);
      mesh.quaternion.copy(b.quaternion);
      const { x, y, z } = b.position;
      const shade = this.shadows.children[i] as T.Mesh<
        T.PlaneGeometry,
        T.ShaderMaterial
      >;
      const floor =
        y > level ? Math.floor(y / level) * level : this.lift ? 0 : 0.03;
      shade.position.set(x, floor + 0.005, z);
      shade.visible = x < edge || z < end || z > start;
      shade.material.uniforms.strength.value =
        0.42 * Math.exp(-2.7 * Math.max(0, y - floor - 0.31));
      return [...b.position.toArray(), ...b.quaternion.toArray()];
    });
    (p.items ??= {})[this.venue.key] = positions;
  }
  action(p: Pose) {
    if (this.held >= 0)
      return {
        label: "Drop",
        run: () => {
          this.held = -1;
        },
      };
    const call = this.lift?.call();
    if (call) return call;
    const eye = this.visitor.position.clone();
    eye.y += 1.55;
    let best = 2.6,
      choice = -1;
    for (const [i, b] of this.objects.entries()) {
      const d = b.position.vsub(eye);
      const distance = d.length();
      if (
        distance > best ||
        -Math.sin(p.yaw) * d.x - Math.cos(p.yaw) * d.z <
          0.63 * Math.hypot(d.x, d.z)
      )
        continue;
      const hit = new C.RaycastResult();
      this.world.raycastClosest(
        eye,
        b.position,
        { collisionFilterMask: fixed | movable },
        hit,
      );
      if (hit.body === b) {
        choice = i;
        best = distance;
      }
    }
    if (choice >= 0)
      return {
        label: "Pick up " + (this.pieces[choice].ball ? "ball" : "crate"),
        run: () => {
          this.held = choice;
          this.objects[choice].wakeUp();
        },
      };
  }
  step(p: Pose, dx: number, dz: number, dt: number) {
    const b = this.visitor,
      q = b.position;
    for (let k = 0; k < 2; k++) {
      if (this.lift?.advance(dt / 2)) {
        b.type = C.Body.KINEMATIC;
        this.world.step(dt / 2);
        continue;
      }
      b.type = C.Body.DYNAMIC;
      const local = q.y - stairHeight(q.z);
      const base = Math.round(local / level) * level;
      const onStairs =
        q.x > edge &&
        q.z > end - 0.2 &&
        q.z < start + 0.2 &&
        base >= 0 &&
        base < (floorCount(this.venue) - 1) * level &&
        Math.abs(local - base) < 0.3;
      const pace = onStairs ? 0.78 : 1;
      b.velocity.x = (dx / dt) * pace;
      b.velocity.z = (dz / dt) * pace;
      if (onStairs) {
        // Stay tangent to the pitch while supported, even when standing still.
        const next = q.z + (b.velocity.z * dt) / 2;
        const slope = level / (start - end);
        const offset = radius * (Math.hypot(1, slope) - 1);
        const surface = (z: number) =>
          base + Math.min(level, Math.max(0, (start - z) * slope + offset));
        b.velocity.y =
          ((surface(next) - surface(q.z)) * 2) / dt +
          12 * (surface(q.z) - q.y) +
          (9.81 * dt) / 2;
      }
      if (this.held >= 0) {
        const obj = this.objects[this.held];
        const target = new C.Vec3(
          q.x - 1.28 * Math.sin(p.yaw),
          q.y + 1.22 + 0.7 * Math.sin(p.pitch),
          q.z - 1.28 * Math.cos(p.yaw),
        );
        const delta = target.vsub(obj.position);
        if (delta.length() > 2.5) this.held = -1;
        else {
          const force = delta.scale(98).vsub(obj.velocity.scale(17));
          force.y += 9.81;
          obj.applyForce(
            force.scale(obj.mass * Math.min(1, 65 / force.length())),
          );
        }
      }
      this.world.step(dt / 2);
    }
    p.x = this.venue.x + q.x;
    p.z = q.z + this.venue.z;
    p.elevation = q.y;
    this.sync(p);
  }
}
