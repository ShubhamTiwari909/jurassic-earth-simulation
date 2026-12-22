import { tyreSmoke } from "./tyre-smoke";
import { radial, finishMap, contour } from "./coachwork";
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

export function build(index: number, coat?: number) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const bus = index === 4,
    bike = index === 2 || index === 3,
    suv = index === 1;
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
      const wheel = new T.Group();
      // Chassis pitch and roll compress the suspension above grounded axles.
      (bike ? body : root).add(wheel);
      wheels.push(wheel);
      const r = wheelRadius(index);
      wheel.position.set(
        side * (bus ? 1.1 : suv ? 0.94 : 0.91),
        r + 0.006,
        (end * axles) / 2,
      );
      const tire = radial(r, bus ? 0.36 : bike ? 0.19 : 0.26, bike);
      tire.rotation.z = Math.PI / 2;
      wheel.add(tire);
      const spokes = parts(wheel);
      for (let j = 0; j < 5; j++)
        spokes.box(
          0,
          0,
          0,
          bus ? 0.37 : bike ? 0.2 : 0.27,
          0.044,
          1.45 * r,
          chrome,
          (j * Math.PI) / 5,
        );
      spokes.box(0, 0, 0, bus ? 0.4 : 0.29, 0.15, 0.15, 0x727d82);
      for (let j = 0; j < 16; j++) {
        const angle = (j * Math.PI) / 8;
        spokes.box(
          0,
          0.76 * r * Math.cos(angle),
          0.76 * r * Math.sin(angle),
          bus ? 0.385 : bike ? 0.212 : 0.283,
          0.028,
          r * 0.31,
          0x859198,
          angle,
        );
      }
      spokes.finish();
    }
  }
  const cabin = new T.Group();
  body.add(cabin);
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
  } else if (bike) {
    const cruiser = index === 3;
    rounded(0, 0.63, 0, 0.4, 0.48, 0.9, 0.15, dark);
    rounded(0, 0.91, -0.23, 0.48, 0.38, 0.67, 0.17, paint);
    rounded(0, 0.87, 0.4, 0.47, 0.17, 0.65, 0.06, dark);
    box(0, 0.74, 0.7, 0.41, 0.15, 0.53, paint, -0.13);
    box(0, 1.11, -0.55, 0.81, 0.055, 0.073, chrome);
    box(0, 1, -0.69, 0.31, 0.29, 0.17, paint);
    lights.box(0, 1, -0.79, 0.25, 0.134, 0.03, 0xffffcf);
    lights.box(0, 0.74, 0.98, 0.32, 0.07, 0.048, 0xff3122);
    for (const s of [-1, 1]) {
      box(0.142 * s, 0.79, -axles / 2 + 0.1, 0.054, 0.95, 0.056, chrome, 0.25);
      box(0.145 * s, 0.41, 0.45, 0.08, 0.111, 0.83, dark);
      box(0.264 * s, 0.45, 0.52, 0.114, 0.114, 0.96, chrome, -0.15);
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++)
        trim.box(s * 0.205, 0.49 + 0.05 * j, 0, 0.085, 0.024, 0.42, chrome);
      trim.box(s * 0.34, 1.38, -0.602, 0.137, 0.086, 0.013, chrome);
      box(0.34 * s, 1.11, -0.55, 0.157, 0.076, 0.086, dark);
      box(0.3 * s, 1.24, -0.63, 0.019, 0.29, 0.025, chrome);
      box(0.34 * s, 1.38, -0.63, 0.155, 0.105, 0.045, glass);
    }
    const rider = new T.Group();
    body.add(rider);
    rider.name = "rider";
    const suit = parts(rider);
    suit.box(
      0,
      1.29,
      cruiser ? 0.12 : 0,
      0.5,
      0.65,
      0.34,
      0x263545,
      cruiser ? -0.14 : -0.47,
    );
    for (const s of [-1, 1]) {
      suit.box(0.235 * s, 0.9, 0.066, 0.17, 0.19, 0.48, 0x334966, -0.46);
      suit.box(0.235 * s, 0.61, -0.06, 0.16, 0.49, 0.17, dark, -0.28);
      suit.box(s * 0.28, 1.306, -0.27, 0.155, 0.148, 0.66, dark, -0.56);
    }
    suit.box(0, 1.76, -0.15, 0.375, 0.4, 0.4, 0xeeeeda, -0.17);
    suit.box(0, 1.76, -0.29, 0.38, 0.13, 0.21, glass);
    suit.finish();
    rider.visible = false;
  } else {
    const { w, d } = models[index],
      h = suv ? 1.1 : 0.91;
    rounded(0, 0.46, 0, w, 0.43, d, 0.135, paint);
    contour(
      rounded(0, 0.68, -d / 4 - 0.47, w, h - 0.31, d / 2 - 0.94, 0.105, paint),
      suv,
      false,
    );
    rounded(0, 0.68, d / 4 + 0.55, w, h - 0.31, d / 2 - 1.1, 0.095, paint);
    for (const side of [-1, 1]) {
      box(side * (w / 2 - 0.046), 0.78, 0, 0.092, h - 0.51, 2.24, paint);
      box(side * (w / 2 - 0.103), 0.771, 0, 0.046, h - 0.51, 2.21, dark);
      box(side * 0.405, 0.721, 0, 0.605, 0.12, 0.78, 0x26292d);
    }
    box(0, 0.757, 0, 0.18, 0.2, 1.4, dark);
    const windows = rounded(
      0,
      h + 0.19,
      0.16,
      w - 0.16,
      suv ? 0.91 : 0.69,
      suv ? 3.23 : 2.72,
      0.31,
      glass,
    );
    contour(windows, suv, true);
    Object.assign(windows.material, {
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const eye = suv ? 1.52 : 1.255;
    box(0, eye + 0.088, 0.2, w - 0.41, 0.033, suv ? 2.79 : 1.77, dark);
    for (const s of [-1, 1]) {
      trim.box((s * w) / 2, h + 0.14, -0.744, 0.197, 0.11, 0.014, chrome);
      for (let i = 0; i < 4; i++)
        trim.box(
          s * 0.69,
          eye - 0.31 - i * 0.021,
          -0.65,
          0.195,
          0.008,
          0.022,
          0x788897,
        );
      for (let i = 0; i < 5; i++)
        trim.box(
          s * 0.405,
          eye - 0.52 + i * 0.08,
          0.3,
          0.42,
          0.014,
          0.02,
          0x615552,
          -0.16,
        );
      box(s * (w / 2 + 0.002), 0.755, 0.32, 0.008, 0.31, 0.014, dark);
      box((s * w) / 2, 0.39, 0, 0.036, 0.074, 1.93, dark);
    }
    trim.box(0, eye + 0.028, -0.73, 0.29, 0.066, 0.038, dark);
    trim.box(0, eye + 0.028, -0.708, 0.264, 0.051, 0.012, chrome);
    box(0, eye - 0.367, -0.85, 1.78, 0.26, 0.38, dark);
    box(0, eye - 0.266, -0.65, 1.68, 0.025, 0.025, chrome);
    box(0, eye - 0.35, -0.636, 0.41, 0.168, 0.04, glass);
    for (let i = 0; i < 6; i++)
      box(
        -0.13 + i * 0.05,
        eye - 0.34,
        -0.609,
        0.031,
        0.019,
        0.02,
        i === 2 ? 0xf3ae45 : chrome,
      );
    for (const s of [-1, 1]) {
      trim.box(s * 0.405, eye - 0.36, 0.41, 0.57, 0.64, 0.145, 0x343139, -0.16);
      trim.box(s * 0.405, eye + 0.026, 0.45, 0.345, 0.2, 0.119, dark);
      box(
        s * (suv ? 0.84 : 0.8),
        suv ? 1.36 : 1.15,
        suv ? -1.26 : -0.89,
        0.084,
        suv ? 0.78 : 0.67,
        0.095,
        dark,
        suv ? 0.36 : 0.68,
        s * 0.12,
      );
      box(
        s * (suv ? 0.83 : 0.8),
        suv ? 1.36 : 1.15,
        suv ? 1.63 : 1.26,
        0.115,
        suv ? 0.74 : 0.6,
        0.16,
        paint,
        suv ? -0.13 : -0.54,
        s * 0.1,
      );
      for (const end of [-1, 1])
        for (let j = 0; j <= 12; j++) {
          const a = (j * Math.PI) / 12;
          box(
            s * (w / 2 + 0.002),
            0.356 + 0.385 * Math.sin(a),
            (end * axles) / 2 + 0.385 * Math.cos(a),
            0.038,
            0.11,
            0.044,
            dark,
            -a,
          );
        }
      box(s * 0.462, 0.56, d / 2 + 0.02, 0.32, 0.13, 0.046, 0x131924);
      for (let j = 0; j < 3; j++)
        lights.box(
          s * (0.5 + j * 0.126),
          0.772,
          d / 2 + 0.024,
          0.076,
          0.133,
          0.039,
          0xff3129,
        );
    }
    for (let j = -5; j <= 5; j++)
      box(j * 0.092, 0.575, -d / 2 - 0.03, 0.022, 0.182, 0.026, chrome);

    rounded(
      0,
      h + (suv ? 0.617 : 0.506),
      0.22,
      w - 0.36,
      0.102,
      suv ? 2.87 : 1.84,
      0.05,
      paint,
    );
    box(0, 0.33, 0, w * 0.98, 0.166, d - 0.04, dark);
    box(0, 0.59, -d / 2, 1.2, 0.214, 0.044, dark);
    box(0, 0.63, d / 2, 0.59, 0.15, 0.033, chrome);
    for (const s of [-1, 1]) {
      const x = (s * w) / 2;
      box(
        0.88 * x,
        h + 0.2,
        0.38,
        0.06,
        suv ? 0.79 : 0.56,
        0.107,
        dark,
        0,
        s * 0.12,
      );
      box(x, h + 0.14, -0.86, 0.22, 0.14, 0.22, paint);
      for (const z of [0, 0.97]) box(x, 0.83, z, 0.024, 0.035, 0.19, chrome);
      lights.box(0.69 * x, 0.78, -d / 2, 0.47, 0.085, 0.04, 0xfaffff);
      lights.box(0.64 * x, 0.802, d / 2, 0.584, 0.094, 0.04, 0xff382a);
      box(0.62 * x, 0.3, d / 2, 0.21, 0.117, 0.081, chrome);
      if (suv) box(0.7 * x, h + 0.719, 0.22, 0.074, 0.079, 2.63, chrome);
      else box(0.59 * x, 1.044, 1.89, 0.073, 0.23, 0.096, dark);
    }
    if (!suv) box(0, 1.16, 1.89, 1.76, 0.07, 0.237, paint);
  }
  finish().castShadow = true;
  lights.finish();
  trim.finish();
  const stops = parts(body, true);
  for (const s of [-1, 1])
    stops.box(
      s * (bike ? 0.085 : bus ? 0.88 : 0.62),
      bike ? 0.74 : 0.81,
      bike ? 1.014 : models[index].d / 2 + 0.075,
      bike ? 0.165 : bus ? 0.42 : 0.51,
      bike ? 0.09 : 0.142,
      0.022,
      0xff6553,
    );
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
  const stop = stops.finish();
  stop.visible = false;
  function detail(distance: number, braking: boolean) {
    cabin.visible = distance < 32;
    stop.visible = braking && distance < 85;
  }
  const indicators = [-1, 1].map((side) => {
    const blink = parts(body, true);
    const x = side * (bus ? 1.12 : bike ? 0.205 : models[index].w * 0.43);
    for (const end of [-1, 1])
      blink.box(
        x,
        bike ? 0.84 : 0.8,
        end * (bus ? 5.08 : bike ? 0.98 : models[index].d / 2 + 0.04),
        bike ? 0.095 : 0.18,
        0.115,
        0.065,
        0xffad15,
      );
    const lamp = blink.finish();
    lamp.visible = false;
    return lamp;
  });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(
      bike ? 0.76 : bus ? 2.7 : 2,
      bike ? 2.28 : bus ? 10 : 4.6,
    ),
    new T.MeshBasicMaterial({
      color: 0x0a1520,
      transparent: true,
      opacity: 0.35,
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
    rider: body.getObjectByName("rider"),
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
export function motorPool(scene: T.Scene) {
  const locations = bays.map((q) => ({ ...q }));
  // Reuse the nearest visible vehicles instead of building hundreds of rigs.
  const cars: ReturnType<typeof build>[][] = models.map(() => []);
  const interiors = venues.map(({ x, z }) => ({ x, z, w: 21, d: 19.6 }));
  const lights = signals(scene);
  let buses: ReturnType<typeof fleet> = [],
    refresh = 0;
  const busModels: ReturnType<typeof build>[][] = Array.from(
    { length: 5 },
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
  let braking = false;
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
    Object.assign(locations[active!], { x: p.x, z: p.z, yaw: p.yaw });
  }
  function update(x: number, z: number, t: number) {
    lights.update(x, z, t);
    const used = models.map(() => 0);
    for (const pool of cars) for (const rig of pool) rig.root.visible = false;
    const ids = active === undefined ? nearby : [active, ...nearby];
    for (const i of ids) {
      const a = locations[i],
        driving = active === i;
      if (!driving && Math.hypot(a.x - x, a.z - z) > 98) continue;
      const pool = cars[a.model],
        slot = used[a.model]++;
      if (slot === pool.length) {
        pool.push(build(a.model));
        scene.add(pool[slot].root);
      }
      pool[slot].detail(Math.hypot(x - a.x, z - a.z), driving && braking);
      pool[slot].jet.visible = driving && v.boosting;
      const { root, body, wheels, rider } = pool[slot];
      root.visible = true;
      root.position.set(a.x, 0, a.z);
      root.rotation.y = a.yaw;
      if (rider) rider.visible = driving;
      body.rotation.z = driving ? v.lean : 0;
      body.rotation.x = driving ? v.pitch : 0;
      wheels.forEach((w) => {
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
  return {
    v,
    driverView(camera: T.PerspectiveCamera, index?: number) {
      cabin?.root.removeFromParent();
      if (index === undefined) return;
      const current = cars[index][0];
      if (!current) return;
      if (current.rider) current.rider.visible = false;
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
          ? models.findIndex((m) => m.name === name)
          : firstExpressBay + stop;
      if (i >= 0) {
        locations[i] = { ...bays[i] };
      }
    },
    dispose() {
      smoke.dispose();
      cabin?.dispose();
      for (const { root } of [...cars.flat(), ...busModels.flat(), lights]) {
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
