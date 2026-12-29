import { tyreSmoke } from "./tyre-smoke";
import { finishMap } from "./coachwork";
import { coats, glows, type Hydraulics, type Kits } from "./tuning";
import { bike as motorbike } from "./bikes";
import { car, styles, wheel } from "./garage";
import type { Launch } from "./tracks";
import { cockpit } from "./cockpit";
import { heading } from "./maneuvers";
import { signals } from "./signals";
import { fleet, advanceFleet } from "./fleet";
import { expressStops, isExpress } from "./metro";
import { venues } from "./venues";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { parts } from "./parts";
import {
  firstExpressBay,
  firstLaterBay,
  bays,
  bounds,
  drive,
  models,
  motion,
  wheelRadius,
  obstructed,
} from "./driving";
import { safe, type Pose } from "./navigation";
import type { Block } from "./types";
import { pedestrians } from "./transit";

// The soft dark patch below a vehicle.
const shade = (() => {
  const n = 32,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const near = (k: number) =>
        Math.min(1, (1 - Math.abs((2 * (k + 0.5)) / n - 1)) / 0.42),
      a = near(i % n) * near(Math.floor(i / n));
    data.set([255, 255, 255, 255 * a * a * (3 - 2 * a)], i * 4);
  }
  const map = new T.DataTexture(data, n, n);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
})();
type Made = ReturnType<typeof car> | ReturnType<typeof motorbike>;
const molds = new Map<string, Made>(),
  rims = new Map<number, T.Group>();
// Vehicles of one model and colour share their shapes and materials.
function stock(index: number, coat?: number): Made {
  const key = index + "-" + coat;
  let mold = molds.get(key);
  if (!mold) {
    mold =
      index === 2 || index === 3 ? motorbike(index, coat) : car(index, coat);
    molds.set(key, mold);
  }
  const body = mold.body.clone(true),
    twin = new Map<T.Object3D, T.Object3D>(),
    list: T.Object3D[] = [];
  mold.body.traverse((o) => list.push(o));
  let i = 0;
  body.traverse((o) => twin.set(list[i++], o));
  const same = <O extends T.Object3D>(o: O) => twin.get(o) as O;
  return {
    body,
    cabin: same(mold.cabin),
    beacons: mold.beacons.map(same),
    stop: same(mold.stop),
    indicators: mold.indicators.map(same),
    panes: same(mold.panes),
    rider: mold.rider?.clone(true),
  } as Made;
}
export function build(index: number, coat?: number) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const bus = index === 4,
    bike = index === 2 || index === 3,
    style = styles[index];
  const paint = coat ?? (bus ? 0x118381 : models[index].paint);
  const glass = 0x1c3544,
    dark = 0x1c2025,
    chrome = 0xc1d4d9;
  const { box, finish } = parts(body),
    lights = parts(body, true);
  function rounded(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    color: number,
  ) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, r),
      new T.MeshStandardMaterial({
        color,
        map: color === glass ? null : finishMap,
        metalness: 0.38,
        roughness: 0.28,
      }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    body.add(mesh);
    return mesh;
  }
  const wheels: T.Group[] = [];
  const axles = bus ? 6.1 : models[index].base;
  for (const end of [-1, 1]) {
    for (const side of bike ? [0] : [-1, 1]) {
      let mold = rims.get(index);
      if (!mold) {
        mold = wheel(
          index,
          style?.rim ?? (bike ? "blade" : "steel"),
          style?.metal ?? 0xaab3b8,
        );
        rims.set(index, mold);
      }
      const rig = mold.clone(true);
      // Chassis pitch and roll compress the suspension above grounded axles.
      (bike ? body : root).add(rig);
      wheels.push(rig);
      const r = wheelRadius(index);
      rig.position.set(
        side * (bus ? 1.1 : bike ? 0 : models[index].w / 2 - 0.155),
        r + 0.006,
        (end * axles) / 2,
      );
    }
  }
  const made = bus ? undefined : stock(index, coat),
    cabin = made?.cabin ?? new T.Group();
  body.add(made?.body ?? cabin);
  const rider = made?.rider;
  if (rider) body.add(rider);
  const trim = parts(cabin);
  if (bus) {
    for (const s of [-1, 1]) {
      box(s * 1.33, 2.51, -4.86, 0.36, 0.055, 0.09, dark);
      box(s * 1.47, 2.28, -4.86, 0.16, 0.48, 0.14, dark);
      trim.box(s * 1.47, 2.28, -4.78, 0.13, 0.42, 0.025, chrome);
    }
    for (let j = 0; j < 6; j++)
      box(0, 0.44 + 0.072 * j, 5.04, 1.15, 0.037, 0.03, dark);
    trim.box(-0.61, 1.81, -4.61, 1.14, 0.23, 0.43, dark);
    rounded(0, 0.84, 0, 2.5, 1.07, 10, 0.16, 0xe5eee6);
    rounded(0, 2.84, 0, 2.5, 0.47, 10, 0.14, 0xe5eee6);
    box(0, 1.99, 0.99, 2.52, 1.22, 8.04, glass);
    box(0, 1.5, -4.64, 2.5, 0.42, 0.71, dark);
    for (const s of [-1, 1]) {
      box(s * 1.2, 2, -4.94, 0.11, 1.36, 0.12, dark);
      box(s * 1.2, 1.42, -4, 0.11, 0.4, 2, paint);
    }
    box(0, 0.83, 0, 2.54, 0.67, 10.03, paint);
    for (let z = -4; z <= 4; z++) box(0, 2, z, 2.55, 1.26, 0.082, dark);
    box(0, 3.17, 0, 1.85, 0.22, 5, chrome);
    box(0, 2.74, -5.01, 1.86, 0.25, 0.05, dark);
    for (let i = 0; i < 8; i++)
      lights.box(i * 0.12 - 0.44, 2.74, -5.04, 0.08, 0.105, 0.025, 0xffbc43);
    for (const s of [-1, 1]) {
      lights.box(0.88 * s, 0.82, -5.04, 0.42, 0.15, 0.05, 0xfffdd9);
      lights.box(0.88 * s, 0.82, 5.04, 0.42, 0.15, 0.05, 0xff5344);
    }
  }
  if (!made) {
    finish().castShadow = true;
    lights.finish();
    trim.finish();
  }
  let stop: T.Object3D;
  if (made) stop = made.stop;
  else {
    const stops = parts(body, true);
    for (const s of [-1, 1])
      stops.box(s * 0.88, 0.81, 5.075, 0.42, 0.142, 0.022, 0xff6553);
    stop = stops.finish();
    stop.visible = false;
  }
  const jets = parts(body, true);
  for (const s of [-1, 1]) {
    const x = s * (bike ? 0.264 : (0.62 * models[index].w) / 2),
      y = bike ? 0.38 : 0.3,
      z = bike ? 1 : models[index].d / 2;
    jets.box(x, y, z + 0.18, 0.079, 0.073, 0.36, 0x97ffff);
    jets.box(x, y, z + 0.42, 0.047, 0.043, 0.19, 0x248dff);
  }
  const jet = jets.finish();
  jet.visible = false;
  function detail(distance: number, braking: boolean) {
    cabin.visible = distance < 32;
    stop.visible = braking && distance < 85;
  }
  const indicators =
    made?.indicators ??
    [-1, 1].map((side) => {
      const blink = parts(body, true);
      const x = side * 1.12;
      for (const end of [-1, 1])
        blink.box(x, 0.8, end * 5.08, 0.18, 0.115, 0.065, 0xffad15);
      const lamp = blink.finish();
      lamp.visible = false;
      return lamp;
    });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(models[index].w + 0.75, models[index].d + 0.75),
    new T.MeshBasicMaterial({
      map: shade,
      color: 0x0a1520,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.044;
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  return {
    root,
    body,
    wheels,
    indicators,
    detail,
    cabin,
    stop,
    jet,
    beacons: made?.beacons ?? [],
    panes: made?.panes,
    rider,
  };
}
function clearance(
  p: Pose,
  q: { x: number; z: number; model: number },
  yaw: number,
) {
  const { w, d } = models[q.model],
    x = p.x - q.x,
    z = p.z - q.z,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return Math.hypot(
    Math.max(0, Math.abs(x * c - z * s) - w / 2),
    Math.max(0, Math.abs(x * s + z * c) - d / 2),
  );
}
// Light on the road below a car, stronger towards the middle.
export function underglow(model: number, color: number) {
  const { w, d } = models[model],
    mesh = new T.Mesh(
      new T.PlaneGeometry(w + 2.1, d + 1.7).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        map: shade,
        color,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
  mesh.position.y = 0.05;
  mesh.renderOrder = 1;
  const tubes = parts(mesh, true);
  for (const s of [-1, 1])
    tubes.box(s * (w / 2 - 0.13), 0.12, 0, 0.03, 0.03, d * 0.46, color);
  tubes.finish();
  return mesh;
}
export function motorPool(scene: T.Scene) {
  const locations: ((typeof bays)[number] & { mine?: boolean })[] = bays.map(
    (q) => ({ ...q }),
  );
  // Tuned cars. The kit belongs to a model, and the last one driven wears it.
  let kits: Kits = {},
    bounce: Hydraulics | undefined;
  const special = new Map<string, ReturnType<typeof build>>();
  let current: ReturnType<typeof build> | undefined;
  function tuned(model: number) {
    const kit = kits[model];
    if (!kit || (!kit.coat && !kit.glow)) return;
    const key = [model, kit.coat, kit.glow].join();
    let rig = special.get(key);
    if (!rig) {
      rig = build(model, kit.coat ? coats[kit.coat].color : undefined);
      if (kit.glow) rig.root.add(underglow(model, glows[kit.glow].color));
      scene.add(rig.root);
      special.set(key, rig);
    }
    return rig;
  }
  // Reuse the nearest visible vehicles instead of building hundreds of rigs.
  const cars: ReturnType<typeof build>[][] = models.map(() => []);
  const interiors = venues.map(({ x, z }) => ({ x, z, w: 21, d: 19.6 }));
  const lights = signals(scene);
  let buses: ReturnType<typeof fleet> = [],
    refresh = 0;
  const busModels: ReturnType<typeof build>[][] = Array.from(
    { length: models.length },
    () => [],
  );
  const smoke = tyreSmoke(scene);
  const v = motion();
  let cabin: ReturnType<typeof cockpit> | undefined;
  let active: number | undefined;
  let parking: Block[] = [];
  let anchorX = Infinity,
    anchorZ = Infinity;
  let nearby: number[] = [];
  // An abandoned vehicle rolls on without a driver until it stops or hits.
  let runaway: { i: number; speed: number; roll: number } | undefined;
  function coast(dt: number, blocks: Block[]) {
    const r = runaway!,
      q = locations[r.i];
    r.speed = Math.max(0, r.speed - dt * 5);
    r.roll -= (r.speed * dt) / wheelRadius(q.model);
    const next = {
      x: q.x - Math.sin(q.yaw) * r.speed * dt,
      z: q.z - Math.cos(q.yaw) * r.speed * dt,
      yaw: q.yaw,
    };
    const near = [...blocks, ...buses].filter(
      (b) => Math.abs(b.x - q.x) < 40 && Math.abs(b.z - q.z) < 40,
    );
    if (r.speed > 0 && !obstructed(next, q.model, near)) {
      Object.assign(q, next);
      return;
    }
    runaway = undefined;
    park(anchorX, anchorZ);
  }
  function leap(p: Pose, blocks: Block[]) {
    if (p.vehicle === undefined || Math.abs(v.speed) <= 0.35) return;
    return {
      label: "Jump out",
      run(): Launch {
        const { w, d } = models[p.vehicle!],
          s = Math.sin(p.yaw),
          c = Math.cos(p.yaw),
          speed = Math.max(-20, Math.min(20, v.speed)) * 0.8;
        // Driver's side first, then the passenger's side, then the back.
        const exits = [
          [-1, 0],
          [1, 0],
          [0, 1],
        ].map(([a, b]) => ({
          x: p.x + a * c * (w / 2 + 0.7) + b * s * (d / 2 + 0.8),
          z: p.z - a * s * (w / 2 + 0.7) + b * c * (d / 2 + 0.8),
          a,
        }));
        const out =
          exits.find((q) => safe("city", q.x, q.z, [...blocks, ...buses])) ??
          exits[2];
        const moving = active;
        const left = v.speed;
        delete p.vehicle;
        delete p.vehicleBay;
        delete p.trafficVehicle;
        if (moving !== undefined && left > 0)
          runaway = { i: moving, speed: left, roll: 0 };
        Object.assign(p, { x: out.x, z: out.z, pitch: -0.1 });
        sync(p);
        return {
          y: 0.35,
          vx: -s * speed + out.a * c * 2.6,
          vy: 2.4,
          vz: -c * speed - out.a * s * 2.6,
          tumble: 0.7 + Math.abs(speed) * 0.045,
        };
      },
    };
  }
  function park(x: number, z: number) {
    buses = fleet(x, z, buses);
    anchorX = x;
    anchorZ = z;
    parking = [];
    nearby = [];
    locations.forEach((q, i) => {
      if (i === active || Math.abs(q.x - x) > 125 || Math.abs(q.z - z) > 125)
        return;
      nearby.push(i);
      if (i !== runaway?.i) parking.push(bounds(q, q.model));
    });
  }
  function sync(p: Pose, slot?: number) {
    active = p.vehicleBay ?? p.vehicle;
    // Transferred vehicles have no permanent bay. On reload reconstruct only
    // the occupied vehicle. Never overwrite a matching model in a real garage.
    if (p.vehicle !== undefined && (p.trafficVehicle || p.vehicle === 4)) {
      active = slot ?? locations.length;
      locations[active] = { model: p.vehicle, x: p.x, z: p.z, yaw: p.yaw };
    }
    Object.assign(v, motion());
    if (active !== undefined)
      Object.assign(locations[active], { x: p.x, z: p.z, yaw: p.yaw });
    park(p.x, p.z);
  }
  function action(p: Pose, blocks: Block[]) {
    if (
      p.deck !== undefined ||
      p.elevation !== undefined ||
      p.streetY !== undefined
    )
      return;
    if (p.vehicle === undefined) {
      let i = -1,
        range = 4.2;
      for (const j of nearby) {
        const q = locations[j],
          dist =
            j >= bays.length
              ? clearance(p, q, q.yaw)
              : Math.hypot(q.x - p.x, q.z - p.z);
        if (dist < range) {
          range = dist;
          i = j;
        }
      }
      // Measure to the rotated body, so a player can board at either end of a bus.
      let npc: (typeof buses)[number] | undefined;
      for (const q of buses) {
        const yaw = q.yaw ?? heading(q);
        const dist = clearance(p, q, yaw);
        if (
          dist < Math.min(3.25, range) &&
          !obstructed({ x: q.x, z: q.z, yaw }, q.model, blocks)
        ) {
          range = dist;
          npc = q;
        }
      }
      if (i < 0 && !npc) return;
      const { model, x, z } = npc ?? locations[i];
      const yaw = npc ? (npc.yaw ?? heading(npc)) : locations[i].yaw;
      const transferred = !!npc || i >= bays.length;
      return {
        label: "Drive " + models[model].name,
        run() {
          Object.assign(p, {
            x,
            z,
            yaw,
            pitch: 0,
            vehicle: model,
            vehicleBay: transferred ? undefined : i,
            trafficVehicle: transferred ? true : undefined,
          });
          if (npc) buses = buses.filter((b) => b !== npc);
          sync(p, npc ? undefined : i);
          if (npc) v.speed = npc.speed;
        },
      };
    }
    if (Math.abs(v.speed) > 0.35) return;
    const b = bounds(p, p.vehicle);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = p.x + dx * (b.w / 2 + 0.83),
        z = p.z + dz * (b.d / 2 + 0.83);
      if (safe("city", x, z, [...blocks, ...buses]))
        return {
          label: "Exit vehicle",
          run() {
            delete p.vehicle;
            delete p.vehicleBay;
            delete p.trafficVehicle;
            Object.assign(p, { x, z, pitch: 0 });
            sync(p);
          },
        };
    }
  }
  let lastBlocks: Block[] | undefined;
  let roadBlocks: Block[] = [];
  // The streamed collision list includes parked vehicles. Cache the subset
  // intersecting street level and skip rooftops, elevated tracks and lots.
  function streetObstacles(blocks: Block[]) {
    if (lastBlocks !== blocks) {
      lastBlocks = blocks;
      roadBlocks = blocks.filter((b) => {
        if ((b.base ?? 0) > 3.2 || (b.base ?? 0) + (b.h ?? 5.1) < 0.15)
          return false;
        const x = Math.round(b.x / 100) * 100,
          z = Math.round(b.z / 100) * 100;
        return (
          Math.abs(b.x - x) < b.w / 2 + (isExpress(true, x) ? 9.5 : 7.5) ||
          Math.abs(b.z - z) < b.d / 2 + (isExpress(false, z) ? 9.5 : 7.5)
        );
      });
    }
    return roadBlocks;
  }
  let braking = false,
    // The hardest knock since somebody last asked.
    jolt = 0;
  function step(
    p: Pose,
    dt: number,
    throttle: number,
    turn: number,
    brake: boolean,
    rain: number,
    blocks: Block[],
    boost = false,
  ) {
    if (Math.abs(p.x - anchorX) > 25 || Math.abs(p.z - anchorZ) > 25)
      park(p.x, p.z);
    if (runaway) coast(dt, blocks);
    refresh -= dt;
    if (refresh <= 0) {
      refresh = 1;
      buses = fleet(p.x, p.z, buses);
    }
    const people = pedestrians(p.time, p.x, p.z, 120)
      .filter((a) => a.deck === undefined)
      .map((a) => ({ x: a.x, z: a.z, w: 0.75, d: 0.75 }));
    advanceFleet(
      buses,
      p.vehicle === undefined
        ? {
            x: p.x,
            z:
              p.deck !== undefined ||
              p.rail !== undefined ||
              (p.streetY ?? 0) > 4
                ? Infinity
                : p.z,
            w: 0.8,
            d: 0.8,
          }
        : bounds(p, p.vehicle),
      dt,
      [...streetObstacles(blocks), ...people],
      p.time,
    );
    if (p.vehicle === undefined) return smoke.step(dt, p);
    const nearest = blocks.filter(
      (b) =>
        Math.abs(p.x - b.x) < b.w / 2 + 6 && Math.abs(p.z - b.z) < b.d / 2 + 6,
    );
    nearest.push(
      ...buses,
      ...interiors,
      ...pedestrians(p.time, p.x, p.z, 8)
        .filter((a) => a.deck === undefined)
        .map((a) => ({ x: a.x, z: a.z, w: 0.75, d: 0.75 })),
    );
    braking = brake || throttle * v.speed < 0;
    drive(
      p,
      p.vehicle,
      v,
      throttle,
      turn,
      brake,
      rain,
      dt,
      nearest,
      false,
      false,
      boost,
    );
    smoke.step(dt, p, p.vehicle, v.skid);
    jolt = Math.max(jolt, v.impact);
    Object.assign(locations[active!], { x: p.x, z: p.z, yaw: p.yaw });
  }
  function update(x: number, z: number, t: number) {
    lights.update(x, z, t);
    const used = models.map(() => 0);
    for (const pool of cars) for (const rig of pool) rig.root.visible = false;
    for (const rig of special.values()) rig.root.visible = false;
    current = undefined;
    const ids = active === undefined ? nearby : [active, ...nearby];
    for (const i of ids) {
      const a = locations[i],
        driving = active === i;
      if (!driving && Math.hypot(a.x - x, a.z - z) > 98) continue;
      if (driving && !a.mine && kits[a.model]) {
        for (const q of locations) if (q.model === a.model) q.mine = false;
        a.mine = true;
      }
      let rig = a.mine ? tuned(a.model) : undefined;
      if (!rig) {
        const pool = cars[a.model],
          slot = used[a.model]++;
        if (slot === pool.length) {
          pool.push(build(a.model));
          scene.add(pool[slot].root);
        }
        rig = pool[slot];
      }
      if (driving) current = rig;
      rig.detail(Math.hypot(x - a.x, z - a.z), driving && braking);
      rig.jet.visible = driving && v.boosting;
      const { root, body, wheels, rider } = rig;
      root.visible = true;
      root.position.set(a.x, 0, a.z);
      root.rotation.y = a.yaw;
      if (rider) rider.visible = driving;
      // Someone at the wheel of the patrol car switches its lights on.
      rig.beacons.forEach(
        (m, i) => (m.visible = driving && (t * 2.6 + i * 0.5) % 1 < 0.5),
      );
      body.rotation.z = driving ? v.lean : 0;
      body.rotation.x = driving ? v.pitch : 0;
      // Hydraulics lift the body first and then the wheels.
      const hop = driving && kits[a.model]?.hop ? bounce : undefined,
        size = models[a.model],
        lift = hop?.pose(size.base, size.w);
      body.position.y = lift?.y ?? 0;
      if (lift) {
        body.rotation.z += lift.roll;
        body.rotation.x += lift.pitch;
      }
      wheels.forEach((w, i) => {
        if (wheels.length === 4)
          w.position.y = wheelRadius(a.model) + 0.006 + (hop?.wheel(i) ?? 0);
        w.rotation.order = "YXZ";
        w.rotation.y = driving && w.position.z < 0 ? v.steer : 0;
        w.rotation.x = driving ? v.spin : runaway?.i === i ? runaway.roll : 0;
      });
    }
    const count = busModels.map(() => 0);
    for (const b of buses) {
      if (Math.hypot(b.x - x, b.z - z) > 125) continue;
      const pool = busModels[b.model];
      if (count[b.model] === pool.length) {
        const rig = build(b.model);
        if (rig.rider) rig.rider.visible = true;
        scene.add(rig.root);
        pool.push(rig);
      }
      pool[count[b.model]].detail(Math.hypot(x - b.x, z - b.z), !!b.braking);
      const { root, wheels, indicators } = pool[count[b.model]++];
      const out = b.turn?.out ?? b.plan?.out;
      const direction = b.merge
        ? b.outer
          ? -1
          : 1
        : out
          ? (b.vertical ? -1 : 1) * out * b.sign
          : 0;
      indicators.forEach(
        (m, i) => (m.visible = t % 0.8 < 0.4 && direction === 2 * i - 1),
      );
      root.visible = true;
      root.position.set(b.x, 0, b.z);
      root.rotation.y = b.yaw ?? heading(b);
      for (const w of wheels) {
        w.rotation.order = "YXZ";
        w.rotation.y =
          w.position.z < 0 && b.turn
            ? (b.vertical ? 1 : -1) * b.sign * b.turn.out * 0.3
            : 0;
        w.rotation.x = -(b.distance ?? 0) / wheelRadius(b.model);
      }
    }
    busModels.forEach((pool, i) =>
      pool.forEach((rig, j) => (rig.root.visible = j < count[i])),
    );
  }
  let tinted: T.Object3D | undefined;
  return {
    v,
    get jolt() {
      const n = jolt;
      jolt = 0;
      return n;
    },
    dress(next: Kits, springs: Hydraulics) {
      kits = next;
      bounce = springs;
    },
    // The closest vehicle of some kind that can be taken, parked or in traffic.
    find(models: number[], x: number, z: number) {
      const list: { x: number; z: number }[] = [
        ...locations.filter((q) => models.includes(q.model)),
        ...buses.filter((q) => models.includes(q.model)),
      ];
      const far = (q: { x: number; z: number }) => Math.hypot(q.x - x, q.z - z);
      return list.length
        ? list.reduce((a, b) => (far(b) < far(a) ? b : a))
        : undefined;
    },
    driverView(camera: T.PerspectiveCamera, index?: number) {
      cabin?.root.removeFromParent();
      // The driver looks out through clear glass.
      if (tinted) tinted.visible = true;
      tinted = undefined;
      if (index === undefined) return;
      if (!current) return;
      if (current.rider) current.rider.visible = false;
      tinted = current.panes;
      if (tinted) tinted.visible = false;
      cabin ??= cockpit();
      cabin.update(current.body, index, v, camera);
    },
    get buses() {
      return buses;
    },
    get parking() {
      return parking;
    },
    // Moving vehicles with their lights on, the player's first.
    beams(x: number, z: number) {
      const list = buses
        .map((b) => ({
          x: b.x,
          z: b.z,
          yaw: b.yaw ?? heading(b),
          d: models[b.model].d,
          away: Math.hypot(b.x - x, b.z - z),
        }))
        .filter((b) => b.away < 125)
        .sort((a, b) => a.away - b.away);
      if (active !== undefined) {
        const a = locations[active];
        list.unshift({ ...a, d: models[a.model].d, away: 0 });
      }
      return list;
    },
    action,
    leap,
    sync,
    step,
    update,
    recall(name: string) {
      const stop = expressStops.findIndex((q) => q.name === name);
      const i =
        stop < 0
          ? bays.findIndex(
              (b, i) =>
                (i < 4 || i >= firstLaterBay) && models[b.model].name === name,
            )
          : firstExpressBay + stop;
      if (i >= 0) {
        locations[i] = { ...bays[i] };
      }
    },
    dispose() {
      smoke.dispose();
      cabin?.dispose();
      for (const { root } of [
        ...cars.flat(),
        ...special.values(),
        ...busModels.flat(),
        lights,
      ]) {
        root.removeFromParent();
        root.traverse((m) => {
          if (m instanceof T.Mesh) {
            m.geometry.dispose();
            m.material.dispose();
            if (m instanceof T.InstancedMesh) m.dispose();
          }
        });
      }
    },
  };
}
