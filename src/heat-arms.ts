// Weapons in the hands of the player, and how the body moves with them.
import * as T from "three";
import { model, muzzles, spare, type Rig as Gun } from "./arsenal";
import type { Rig } from "./avatar";
import { rollTime } from "./brawl";
import {
  bat,
  extras,
  fists,
  knife,
  laser,
  minigun,
  silencer,
  sticky,
  strikes,
  twins,
} from "./gear";
import type { Game } from "./heat";

const { PI, sin, cos, min, max } = Math;
const smooth = (t: number) => {
  t = min(1, max(0, t));
  return t * t * (3 - 2 * t);
};
const up = new T.Vector3(0, 1, 0);
type Stand = { x: number; y: number; z: number; yaw: number };
const shapes: Record<number, number> = {
  [bat]: spare.bat,
  [knife]: spare.knife,
  [twins]: 0,
  [minigun]: spare.minigun,
  [sticky]: spare.bomb,
};
export const muzzle = (id: number): [number, number] =>
  id === twins ? muzzles[0] : id === minigun ? [0.86, 0.05] : muzzles[id];

// One weapon with whatever is screwed onto it.
export function carried(scene: T.Scene, plain: T.Material) {
  type Item = { gun: Gun; tube?: T.Object3D; lamp?: T.Object3D };
  const list = new Map<string, Item>();
  return {
    get(id: number, kit: Set<number>, second = false) {
      const key = id + (second ? "b" : "");
      let item = list.get(key);
      if (!item) {
        const gun = model(shapes[id] ?? id, plain) as Gun;
        item = { gun };
        const [z, y] = muzzle(id) ?? [0, 0];
        if (extras[silencer].fits.includes(id)) {
          item.tube = model(spare.silencer, plain);
          item.tube.position.set(0, y, -z);
          gun.add(item.tube);
        }
        if (extras[laser].fits.includes(id)) {
          item.lamp = model(spare.laser, plain);
          item.lamp.position.set(0, y - 0.034, -z * 0.72);
          gun.add(item.lamp);
        }
        if (id === minigun) gun.parts.slide!.position.y = 0.05;
        list.set(key, item);
        scene.add(gun);
      }
      if (item.tube) item.tube.visible = kit.has(silencer);
      if (item.lamp) item.lamp.visible = kit.has(laser);
      return item.gun;
    },
    hide() {
      for (const { gun } of list.values()) gun.visible = false;
    },
    shown: (id: number, second = false) => {
      const gun = list.get(id + (second ? "b" : ""))?.gun;
      return gun?.visible ? gun : undefined;
    },
  };
}
// Points around the body: to the right, up and ahead.
function frame(o: Stand) {
  const s = sin(o.yaw),
    c = cos(o.yaw);
  return (out: T.Vector3, right: number, high: number, ahead: number) =>
    out.set(
      o.x + c * right - s * ahead,
      o.y + high,
      o.z - s * right - c * ahead,
    );
}
export function moves() {
  const hand = new T.Vector3(),
    other = new T.Vector3(),
    elbow = new T.Vector3(),
    way = new T.Vector3(),
    base = new T.Vector3(),
    turn = new T.Quaternion();
  const bend = (o: Stand, side: number) => {
    const s = sin(o.yaw),
      c = cos(o.yaw);
    return elbow.set(c * 0.6 * side + s * 0.2, -1, -s * 0.6 * side + c * 0.2);
  };
  // Points the blade or the club along a direction given like in `frame`.
  function lay(gun: T.Object3D, o: Stand, r: number, h: number, a: number) {
    const at = frame({ ...o, x: 0, y: 0, z: 0 });
    at(way, r, h, a).normalize();
    gun.quaternion.copy(turn.setFromUnitVectors(up, way));
    gun.position.copy(hand).addScaledVector(way, 0.02);
    gun.updateMatrixWorld(true);
  }
  return {
    // Fists, bat and knife. `ready` is how far the guard is up.
    melee(
      a: Rig,
      gun: T.Object3D | undefined,
      id: number,
      o: Stand,
      swing: Game["ring"]["swing"],
      ready: number,
    ) {
      const at = frame(o),
        u = swing ? swing.age / strikes[swing.gun].time : 1,
        n = swing?.n ?? 0,
        // Back, forward and home again.
        wind = smooth(u / 0.26) * (1 - smooth((u - 0.26) / 0.16)),
        hit = smooth((u - 0.26) / 0.16) * (1 - smooth((u - 0.55) / 0.45));
      if (id === fists) {
        if (ready < 0.05 && !swing) return;
        for (const side of [0, 1] as const) {
          const mine = swing && (n === 2 ? side === 1 : side === n % 2),
            m = side ? 1 : -1,
            go = mine ? hit : 0,
            pull = mine ? wind : 0,
            hook = n === 2;
          at(
            hand,
            m * (0.17 - 0.12 * go),
            1.0 + 0.34 * ready + (hook ? 0.16 * go - 0.22 * pull : 0.06 * go),
            0.12 + 0.18 * ready + 0.44 * go - 0.2 * pull,
          );
          a.hold(side, hand, bend(o, m));
        }
        return;
      }
      if (!gun) return;
      if (id === knife) {
        at(
          hand,
          0.24 - 0.12 * hit * (n === 1 ? 2.4 : 1),
          1.02 + 0.2 * ready + 0.1 * hit,
          0.2 + 0.12 * ready + 0.46 * hit - 0.16 * wind,
        );
        lay(gun, o, -0.15 * hit, 0.75 - 0.75 * max(ready, hit), 1);
        a.hold(1, hand, bend(o, 1));
        if (ready > 0.05) a.hold(0, at(other, -0.2, 1.22, 0.26), bend(o, -1));
        return;
      }
      // The bat comes round from the shoulder, from alternating sides.
      const from = n === 1 ? -1 : 1,
        rest = 1 - max(wind, hit) * (swing ? 1 : 0),
        angle = swing
          ? from *
            (1.5 * wind + 1.5 * (1 - smooth((u - 0.2) / 0.3)) - 1.1 * hit)
          : 0,
        far = 0.42;
      if (n === 2 && swing) {
        // The last one goes from above.
        at(hand, 0.08, 1.25 + 0.5 * wind - 0.2 * hit, 0.12 + 0.36 * hit);
        lay(gun, o, 0, 1 - 1.15 * hit, -0.5 * wind + 1.1 * hit + 0.05);
      } else if (swing) {
        at(hand, sin(angle) * far, 1.22, cos(angle) * far * 0.9);
        lay(gun, o, sin(angle * 1.35), 0.25 * rest, cos(angle * 1.35));
      } else {
        at(hand, 0.25, 0.98 + 0.12 * ready, 0.2);
        lay(gun, o, 0.25, 1, 0.1 - 0.35 * ready);
      }
      a.hold(1, hand, bend(o, 1));
      if (swing || ready > 0.3)
        a.hold(0, other.copy(hand).addScaledVector(way, 0.1), bend(o, -1));
    },
    // Both hands at the neck of the victim.
    seize(a: Rig, o: Stand, q: { x: number; y: number; z: number }, t: number) {
      const at = frame(o),
        pull = smooth(t / 0.45);
      base.set(q.x, q.y + 1.4 - 0.25 * smooth((t - 0.4) / 0.35), q.z);
      a.hold(0, at(hand, -0.1, 1.4, 0.4).lerp(base, 0.6), bend(o, -1));
      a.hold(
        1,
        at(hand, 0.24 - 0.2 * pull, 1.42, 0.3).lerp(base, 0.5),
        bend(o, 1),
      );
    },
    // Two pistols side by side.
    pair(
      a: Rig,
      guns: [T.Object3D, T.Object3D],
      o: Stand,
      raise: number,
      pitch: number,
      kick: number,
      left: boolean,
    ) {
      const at = frame(o);
      guns.forEach((gun, i) => {
        const side = i ? 1 : 0,
          m = i ? 1 : -1,
          k = left === !i ? kick : 0;
        at(
          hand,
          m * (0.22 - 0.06 * raise),
          0.95 + 0.42 * raise + sin(pitch) * 0.45 * raise,
          0.2 + 0.3 * raise - k * 0.06,
        );
        gun.position.copy(hand);
        gun.rotation.set(
          pitch * raise - (1 - raise) * 0.7 + k * 0.14,
          o.yaw,
          0,
          "YXZ",
        );
        gun.updateMatrixWorld(true);
        a.hold(side, base.copy(hand).add(way.set(0, -0.03, 0)), bend(o, m));
      });
    },
    // The minigun hangs at the hip.
    heavy(a: Rig, gun: Gun, o: Stand, pitch: number, spin: number, dt: number) {
      const at = frame(o);
      at(hand, 0.2, 0.9 + 0.012 * sin(spin * 90), 0.1);
      gun.position.copy(hand);
      gun.rotation.set(pitch * 0.85, o.yaw, 0, "YXZ");
      gun.parts.slide!.rotation.z += dt * spin * 70;
      gun.updateMatrixWorld(true);
      a.hold(
        1,
        base.set(0, -0.03, 0.02).applyMatrix4(gun.matrixWorld),
        bend(o, 1),
      );
      a.hold(
        0,
        other.set(0, 0.2, -0.2).applyMatrix4(gun.matrixWorld),
        bend(o, -1),
      );
    },
    // Hands on the knees.
    tuck(a: Rig, body: T.Object3D) {
      body.updateMatrixWorld(true);
      for (const side of [0, 1] as const) {
        const m = side ? -1 : 1;
        hand.set(0.1 * m, 0.82, 0.42).applyMatrix4(body.matrixWorld);
        elbow.set(0.8 * m, -0.4, 0).applyQuaternion(body.quaternion);
        a.hold(side, hand, elbow);
      }
    },
    // Head over heels, close to the ground.
    tumble(body: T.Object3D, p: Stand, age: number) {
      const u = min(1, age / rollTime),
        turned = smooth(u) * PI * 2,
        low = 0.98 - 0.5 * sin(u * PI),
        h = 0.92;
      // Turns about the hips instead of the feet.
      body.rotation.set(turned, p.yaw + PI, 0, "YXZ");
      body.position.set(
        p.x + sin(p.yaw) * sin(turned) * h,
        p.y + low - cos(turned) * h,
        p.z + cos(p.yaw) * sin(turned) * h,
      );
    },
  };
}
