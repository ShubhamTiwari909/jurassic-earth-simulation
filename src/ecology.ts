import { sculpt, stride } from "./anatomy";
import { alarm, activity, escapeRoute } from "./eruption";
import { caldera } from "./geo";
import {
  homes,
  resident,
  rider,
  radius,
  approaching,
  type Footprint,
} from "./bond";
import { grazer } from "./grazers";
import { fliers } from "./flight";
import * as T from "three";
import { fuse } from "./fuse";
import { skinMaterial } from "./hide";
import { nursery } from "./nests";
import { count, runner as stampeder } from "./stampede";
import { gates } from "./rings";
import type { Subject } from "./guide";
import { route, herd as sauropods } from "./wildlife";
import { flight } from "./flight";
import { clearings, height } from "./geo";

type Point = { x: number; z: number };
const range = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
function approach(a: Point, b: Point, s: number) {
  const d = range(a, b) || 1;
  a.x += ((b.x - a.x) * s) / d;
  a.z += ((b.z - a.z) * s) / d;
}
export function territory(x: number, z: number) {
  const center = { x, z: z - 10 },
    hunter = { x: x - 20, z: z - 12 };
  const herd = Array.from({ length: 5 }, (_, i) => ({
    x: x + i * 2 - 4,
    z: z - 12 + Math.sin(i * 3) * 4,
    hidden: 0,
    flee: false,
  }));
  let rest = 0;
  function step(t: number, dt: number, panic = false) {
    rest -= dt;
    if (panic) {
      // Everyone circles the clearing together, predator included.
      const a = t * 0.42;
      herd.forEach((q, i) => {
        q.flee = true;
        const r = 17 + (i % 3) * 2.4,
          lead = a - i * 0.19;
        approach(
          q,
          { x: x + r * Math.cos(lead), z: center.z + r * Math.sin(lead) },
          dt * 8.6,
        );
      });
      approach(hunter, { x: x - 30, z: center.z - 22 }, dt * 6);
      return;
    }
    const prey = herd
      .filter((q) => q.hidden <= 0)
      .sort((a, b) => range(a, hunter) - range(b, hunter))[0];
    if (rest <= 0 && prey) {
      approach(hunter, prey, dt * 5.1);
      if (range(hunter, prey) < 1.35 + 0.85) {
        prey.hidden = 35;
        rest = 15;
      }
    } else approach(hunter, { x: center.x - 16, z: center.z + 6 }, dt * 1.1);
    herd.forEach((a, i) => {
      if (a.hidden > 0) {
        a.hidden -= dt;
        if (a.hidden <= 0) {
          a.x = x + 18;
          a.z = z - 8;
        }
        return;
      }
      a.flee = rest <= 0 && range(a, hunter) < 12;
      if (a.flee) approach(a, hunter, -dt * 4);
      else
        approach(
          a,
          {
            x: x + 13 * Math.sin(t * 0.08 + i),
            z: center.z + 8 * Math.cos(t * 0.11 + i),
          },
          dt * 0.85,
        );
      for (const b of herd)
        if (a !== b && range(a, b) < 2) approach(a, b, -dt * 2);
      if (range(a, center) > 21) approach(a, center, dt * 5);
    });
  }
  return {
    herd,
    hunter,
    step,
    get resting() {
      return rest > 0;
    },
  };
}

// Local forward is -Z. Each thigh and shin swings around its own joint.
export function runner(scene: T.Object3D, hunter = false) {
  const root = new T.Group();
  scene.add(root);
  const geo = new T.SphereGeometry(1, 12, 9);
  const mats = new Map<number, T.MeshStandardMaterial>();
  const hide = hunter ? 0x994927 : 0x66844b,
    belly = 0xceac72,
    dark = 0x2d251c;
  function oval(
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
  ) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color }));
    const o = new T.Mesh(geo, mats.get(color)!);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.x = tilt;
    parent.add(o);
    return o;
  }
  const trunk = new T.Group();
  trunk.position.y = 1.22;
  root.add(trunk);
  const torso = sculpt(trunk, hide, [
    [-1, 0.12, 0, 0],
    [-0.72, 0.04, 0.33, 0.36],
    [-0.37, 0, 0.43, 0.49],
    [0.08, 0.02, 0.46, 0.47],
    [0.57, 0.08, 0.355, 0.355],
    [1, 0.1, 0.12, 0.15],
    [1.18, 0.1, 0, 0],
  ]);
  const gait = stride();
  oval(trunk, belly, 0, -0.19, -0.12, 0.38, 0.33, 0.83);
  const neck = new T.Group();
  trunk.add(neck);
  neck.position.set(0, 0.1, -0.57);
  oval(neck, hide, 0, 0.32, -0.28, 0.22, 0.6, 0.27, -0.78);
  const muzzle = hunter ? -1.34 : -1.14;
  const skull = sculpt(neck, hide, [
    [muzzle, 0.668, 0, 0],
    [muzzle + 0.065, 0.7, 0.125, 0.082],
    [-0.95, 0.724, 0.181, 0.126],
    [-0.72, 0.736, 0.246, 0.187],
    [-0.48, 0.686, 0.19, 0.174],
    [-0.32, 0.58, 0, 0],
  ]);
  const jaw = new T.Group();
  jaw.position.set(0, 0.62, -0.57);
  neck.add(jaw);
  oval(
    jaw,
    dark,
    0,
    0,
    hunter ? -0.37 : -0.26,
    0.181,
    0.039,
    hunter ? 0.366 : 0.272,
  );
  oval(
    jaw,
    belly,
    0,
    -0.055,
    hunter ? -0.37 : -0.26,
    0.172,
    0.078,
    hunter ? 0.35 : 0.26,
  );
  for (let j = 0; j < 6; j++)
    oval(
      trunk,
      dark,
      0,
      0.45 - Math.abs(j - 2) * 0.04,
      j * 0.23 - 0.48,
      0.22,
      0.085,
      0.055,
    );
  const tail = new T.Group();
  trunk.add(tail);
  tail.position.z = 0.63;
  const tendon = sculpt(tail, hide, [
    [-0.24, 0.03, 0, 0],
    [0, 0.04, 0.31, 0.285],
    [0.43, 0.095, 0.239, 0.22],
    [1, 0.117, 0.175, 0.158],
    [1.58, 0.185, 0.088, 0.095],
    [2.17, 0.31, 0.033, 0.041],
    [2.32, 0.36, 0, 0],
  ]);
  const legs = [-1, 1].map((s) => {
    oval(neck, 0x542d21, s * 0.206, 0.815, -0.722, 0.056, 0.057, 0.146, -0.22);
    oval(neck, 0xf8b335, s * 0.235, 0.761, -0.757, 0.034, 0.048, 0.052);
    oval(neck, dark, s * 0.262, 0.762, -0.765, 0.016, 0.035, 0.021);
    oval(neck, dark, s * 0.132, 0.728, muzzle + 0.119, 0.018, 0.022, 0.039);
    if (hunter)
      for (let i = 0; i < 5; i++)
        oval(
          neck,
          0xf3dfbb,
          s * (0.119 + i * 0.012),
          0.611,
          -1.19 + i * 0.087,
          0.016,
          0.047,
          0.019,
        );
    oval(trunk, hide, s * 0.31, -0.27, -0.65, 0.09, 0.31, 0.1, 0.6);
    const thigh = new T.Group(),
      shin = new T.Group();
    root.add(thigh);
    thigh.position.set(0.29 * s, 1.19, 0.18);
    oval(thigh, hide, 0, -0.28, -0.1, 0.2, 0.43, 0.23, 0.3);
    thigh.add(shin);
    shin.position.set(0, -0.57, -0.19);
    oval(shin, belly, 0, -0.27, 0.09, 0.083, 0.37, 0.1, -0.3);
    oval(shin, dark, 0, -0.54, 0, 0.13, 0.085, 0.29);
    for (let toe = -1; toe <= 1; toe++)
      oval(
        shin,
        0x392d21,
        toe * 0.085,
        -0.556,
        -0.22 + 0.055 * Math.abs(toe),
        0.042,
        0.036,
        0.177,
        0.08,
      );
    return { s, thigh, shin };
  });
  root.scale.setScalar(hunter ? 1.24 : 0.78);
  const skin = skinMaterial(),
    fused = fuse(root, skin);
  torso();
  skull();
  tendon();
  return {
    root,
    trunk,
    skin,
    animate(
      t: number,
      running: boolean,
      grazing: boolean,
      distance?: number,
      bite = 0,
    ) {
      const { phase, amount } = gait(t, running, 10, distance);
      trunk.position.y =
        1.22 + amount * 0.045 * Math.sin(phase * 2) + 0.013 * Math.sin(t * 2);
      jaw.rotation.x =
        -0.38 * bite - (grazing ? 0.16 + 0.13 * Math.sin(t * 8) : 0.022);
      neck.rotation.y = 0.095 * Math.sin(t * 1.6) * (1 - amount);
      trunk.rotation.z = 0.04 * amount * Math.cos(phase);
      neck.rotation.x = grazing
        ? -1.35 + 0.1 * Math.sin(t * 3)
        : 0.05 * Math.sin(phase) - 0.29 * bite;
      tail.rotation.y =
        0.16 * amount * Math.cos(phase) + 0.084 * Math.sin(t * 1.72);
      for (const { s, thigh, shin } of legs) {
        thigh.rotation.x = s * Math.sin(phase) * amount * 0.62;
        shin.rotation.x = -Math.max(0, s * Math.cos(phase)) * 0.57 * amount;
      }
    },
    dispose() {
      root.removeFromParent();
      geo.dispose();
      mats.forEach((m) => m.dispose());
      fused.forEach((g) => g.dispose());
      skin.dispose();
    },
  };
}
import { roost } from "./soaring";
export function ecology(scene: T.Scene) {
  const ridge: ReturnType<typeof grazer>[] = [];
  const sites = Object.values(clearings).map(([x, z]) => ({
    x,
    z,
    pack: territory(x, z),
    rigs: Array.from({ length: 6 }, (_, i) => runner(scene, !i)),
  }));
  const sky = fliers(scene, true),
    seat = new T.Vector3();
  sky.mesh.scale.setScalar(3);
  const young = nursery(scene, (kind) =>
    kind === 0 ? runner(scene) : grazer(scene, kind === 2),
  );
  const course = gates(scene);
  const wild: { rig: ReturnType<typeof grazer>; x: number; z: number }[] = [];
  let fleeing = false;
  const companions = new Map<number, ReturnType<typeof grazer>>();
  const previous = new T.Vector2();
  const roaming: Footprint[] = [];
  let barriers: Footprint[] = [];
  let last = 0;
  return {
    seat,
    course,
    get stampede() {
      return fleeing;
    },
    // Animals and events a camera can record, in field guide order.
    subjects(p: import("./navigation").Pose): Subject[] {
      const list: Subject[] = [];
      const add = (
        id: number,
        x: number,
        z: number,
        up: number,
        size: number,
      ) => list.push({ id, x, z, y: height("earth", x, z) + up, size });
      sauropods.forEach((a, i) => {
        const q = route(i, p.time - (p.delays?.[i] ?? 0));
        add(0, q.center, q.z, 3.5 * a.size, 6 * a.size);
      });
      homes.forEach(({ kind }, i) => {
        const a = resident(p, i),
          at = rider(p) === i ? p : a;
        add(1 + kind, at.x, at.z, 1.3, kind === 2 ? 3.6 : 2);
      });
      for (const { rigs } of sites)
        rigs.forEach((r, i) => {
          const o = r.root;
          if (o.visible) add(i ? 1 : 4, o.position.x, o.position.z, 1, 1.7);
        });
      for (let i = 0; i < 2; i++) {
        const a = flight(i, p.time, p.x, p.z);
        list.push({ id: 5, x: a.x, y: a.y, z: a.z, size: 1.6 });
      }
      if (sky.mesh.visible) {
        const { x, y, z } = sky.mesh.position;
        list.push({ id: 5, x, y, z, size: 3 });
      }
      for (const s of young.near(p)) {
        add(7, s.x, s.z, 0.2, 1.5);
        for (const c of s.brood.chicks) add(6, c.x, c.z, 0.35, 0.8);
      }
      if (fleeing) for (const a of wild) add(8, a.x, a.z, 1.2, 2.4);
      if (activity(p.time).power > 0.2)
        list.push({
          id: 9,
          x: caldera.x,
          y: caldera.rim + 40,
          z: caldera.z,
          size: 700,
          range: 9000,
        });
      return list;
    },
    // Nearby animals able to call, with the kinds used by audio.ts.
    voices(p: import("./navigation").Pose) {
      const list: { x: number; z: number; kind: number }[] = [];
      homes.forEach(({ kind }, i) => {
        const a = resident(p, i);
        if (range(p, a) < 80) list.push({ x: a.x, z: a.z, kind });
      });
      sauropods.forEach((_, i) => {
        const q = route(i, p.time - (p.delays?.[i] ?? 0));
        if (Math.hypot(q.center - p.x, q.z - p.z) < 100)
          list.push({ x: q.center, z: q.z, kind: 2 });
      });
      for (const s of young.near(p))
        list.push(...s.brood.chicks.map((c) => ({ x: c.x, z: c.z, kind: 4 })));
      for (let i = 0; i < 2; i++) {
        const a = flight(i, p.time, p.x, p.z);
        if (range(p, a) < 90) list.push({ x: a.x, z: a.z, kind: 5 });
      }
      if (fleeing) list.push(...wild.map(({ x, z }) => ({ x, z, kind: 6 })));
      return list;
    },
    roaming,
    friend(p: import("./navigation").Pose, spar: import("./spar").Spar) {
      barriers = [];
      const flight = p.mount === "sky";
      const { x, z } = flight ? p : (p.perch ?? roost);
      sky.mesh.scale.x = flight ? 3 : 1.2;
      const a = p.air;
      sky.update(p.time * 0.52, x, z, a);
      sky.mesh.visible = flight || Math.hypot(x - p.x, z - p.z) < 70;
      sky.mesh.position.set(
        x,
        a
          ? a.y + 0.09 * a.effort * Math.cos(a.wing)
          : height("earth", x, z) + (flight ? 45 : 1.1),
        z,
      );
      sky.mesh.rotation.set(
        a
          ? Math.atan2(a.rise, Math.max(10, a.speed)) * 0.48 +
              (a.landing ? 0.21 : 0)
          : 0,
        a?.heading ?? (flight ? p.yaw : Math.PI),
        a?.bank ?? 0,
        "YXZ",
      );
      if (flight) sky.mesh.localToWorld(seat.set(0, 0.115, 0));
      const distance = previous.distanceTo(new T.Vector2(p.x, p.z));
      const moving = distance > 0.003 && distance < 5;
      previous.set(p.x, p.z);
      homes.forEach(({ kind }, i) => {
        const a = resident(p, i),
          mounted = rider(p) === i,
          d = range(p, a);
        let rig = companions.get(i);
        if (!mounted && d > 95) {
          if (rig) {
            rig.dispose();
            companions.delete(i);
          }
          return;
        }
        if (!rig) {
          rig =
            kind === 1 || kind === 2
              ? grazer(scene, kind === 2)
              : runner(scene, kind === 3);
          if (kind === 0) rig.root.scale.setScalar(1);
          companions.set(i, rig);
        }
        const o = rig.root,
          pos = mounted ? p : a;
        barriers.push({ x: pos.x, z: pos.z, radius: radius(i) });
        o.position.set(pos.x, height("earth", pos.x, pos.z), pos.z);
        const fleeing =
          !mounted && a.trust === 3 && !a.stay && alarm(a.x, a.z, p.time);
        o.rotation.y = fleeing
          ? Math.atan2(caldera.x - a.x, caldera.z - a.z)
          : mounted
            ? p.yaw
            : Math.atan2(a.x - p.x, a.z - p.z) + (a.trust === 3 ? 0 : 0.8);
        const opponent = spar.foe === i;
        const pulse = (at: number) =>
          Math.sin(Math.min(1, (p.time - at) / 0.38) * Math.PI);
        rig.animate(
          p.time,
          mounted ? moving : fleeing || (d > 3.2 && !a.stay && a.trust === 3),
          !mounted && !fleeing && p.time - a.fed < 3,
          mounted ? distance : undefined,
          spar.active && (mounted || opponent)
            ? pulse(mounted ? spar.strike : spar.hit)
            : 0,
        );
        rig.trunk.rotation.x = 0;
        if (spar.active && (mounted || opponent)) {
          if (opponent) o.rotation.y = Math.atan2(a.x - p.x, a.z - p.z);
          const lean = pulse(spar.strike) - pulse(spar.hit);
          rig.trunk.rotation.x =
            (mounted ? 1 : -1) * 0.22 * lean +
            (mounted && p.time - spar.guard < 0.65 ? 0.3 : 0);
          o.position.x -= Math.sin(p.yaw) * lean * (mounted ? 0.55 : 0.23);
          o.position.z -= Math.cos(p.yaw) * lean * (mounted ? 0.55 : 0.23);
        }
        if (mounted)
          rig.trunk.localToWorld(
            seat.set(
              0,
              kind === 1 ? 0.71 : kind === 2 ? 0.8 : 0.5,
              kind === 1 ? -0.68 : 0,
            ),
          );
      });
    },
    update(t: number, x: number, z: number) {
      const dt = Math.max(0, Math.min(t - last, 0.15));
      last = t;
      const previousBodies = roaming.splice(0);

      function occupy(o: T.Group, a: Point, r: number) {
        if (
          o.visible &&
          range(o.position, a) < 4 &&
          [...barriers, ...roaming, ...previousBodies].some(
            (b) =>
              (b.x !== o.position.x || b.z !== o.position.z) &&
              approaching(o.position, a.x, a.z, b, r + b.radius),
          )
        ) {
          a.x = o.position.x;
          a.z = o.position.z;
        }
        roaming.push({ x: a.x, z: a.z, radius: r });
      }
      const nearby =
        Math.hypot(x - caldera.x - caldera.lookout, z - caldera.z) < 115;
      if (nearby && !ridge.length)
        for (let i = 0; i < 6; i++)
          ridge.push(i % 3 ? runner(scene) : grazer(scene, false));
      const event = activity(t);
      young.update(t, dt, { x, z });
      for (const nest of young.near({ x, z }))
        for (const chick of nest.brood.chicks)
          roaming.push({ x: chick.x, z: chick.z, radius: 0.45 });
      // Reuse one distance test for the whole stampeding herd.
      const lane =
        Math.hypot(x - caldera.x - caldera.lookout + 15, z - caldera.z) < 190;
      if (lane && !wild.length)
        for (let i = 0; i < count; i++)
          wild.push({ rig: grazer(scene, i % 4 === 3), x: 0, z: 0 });
      fleeing = false;
      wild.forEach((a, i) => {
        const o = a.rig.root;
        o.visible = lane;
        if (!lane) return;
        const q = stampeder(i, t, { x, z }, event),
          before = stampeder(i, t - 0.05, { x, z });
        occupy(o, q, i % 4 === 3 ? 2.45 : 1.95);
        a.x = q.x;
        a.z = q.z;
        fleeing ||= q.fleeing;
        o.position.set(q.x, height("earth", q.x, q.z), q.z);
        o.rotation.y =
          q.fleeing || q.returning
            ? Math.atan2(before.x - q.x, before.z - q.z)
            : Math.PI / 2 + Math.sin(i * 3);
        a.rig.animate(
          t * (q.fleeing ? 2.1 : 1.1) + i,
          q.fleeing || q.returning,
          !q.fleeing && !q.returning,
        );
      });
      ridge.forEach((animal, i) => {
        const o = animal.root;
        o.visible = nearby;
        if (!nearby) return;
        const a = escapeRoute(i, t, event),
          prev = escapeRoute(i, t - 0.05);
        // Limit catch-up after a blocked escape so the herd cannot teleport through a rider.
        const distance = range(o.position, a);
        if (distance > dt * 9 && distance < 60)
          approach(a, o.position, distance - dt * 9);
        occupy(o, a, i % 3 ? 1.1 : 1.95);
        o.position.set(a.x, height("earth", a.x, a.z), a.z);
        o.rotation.y = Math.atan2(prev.x - a.x, prev.z - a.z);
        animal.animate(t * (a.running ? 1.65 : 1) + i, a.running, a.grazing);
      });
      for (const site of sites) {
        const { pack, rigs } = site;
        const close = range(site, { x, z }) < 96;
        if (close) pack.step(t, dt, event.power > 0.05);
        rigs.forEach((rig, i) => {
          const a = pack.herd[i - 1],
            p = a ?? pack.hunter;
          const o = rig.root;
          o.visible = close && !(a?.hidden > 0);
          if (!o.visible) return;
          occupy(o, p, a ? 0.85 : 1.35);
          const dx = o.position.x - p.x,
            dz = o.position.z - p.z;
          if (Math.hypot(dx, dz) > 0.0001) o.rotation.y = Math.atan2(dx, dz);
          o.position.set(p.x, height("earth", p.x, p.z), p.z);
          rig.animate(
            t + i,
            a ? a.flee : !pack.resting || event.power > 0.05,
            a ? !a.flee : pack.resting,
          );
        });
      }
    },
    dispose() {
      ridge.forEach((r) => r.dispose());
      young.dispose();
      course.dispose();
      wild.forEach((a) => a.rig.dispose());
      sky.dispose();
      companions.forEach((r) => r.dispose());
      sites.forEach((s) => s.rigs.forEach((r) => r.dispose()));
    },
  };
}
