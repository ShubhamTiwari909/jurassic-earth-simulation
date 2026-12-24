// Close combat in Crosstown Heat: blows, quiet takedowns, rolling and cover.
import { fists, knife, strikes, weapons } from "./gear";
import type { Car, How, Person, Point } from "./heat";
import type { Block } from "./types";

type Spot = { x: number; z: number };
export type Ring = {
  p: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    crouch: boolean;
    aiming: boolean;
    swim: boolean;
    canopy: boolean;
  };
  people: Person[];
  cars: Car[];
  car: () => Car | undefined;
  knock: (q: Person, n: number, vx: number, vz: number, how: How) => void;
  dent: (c: Car, n: number) => void;
  sight: (a: Point, b: Point) => boolean;
  sound: (name: string, gun?: number, at?: Spot) => void;
  walls: () => Block[];
  tall: (b: Block) => number;
  gapTo: (c: Car, x: number, z: number) => number;
  // People close by run away.
  startle: (r: number) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
const towards = (a: Spot, b: Spot) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
export const rollTime = 0.52;

export function brawl(t: Ring) {
  const { p } = t;
  let swing: { gun: number; age: number; n: number; done: boolean } | undefined,
    grab: { q: Person; age: number } | undefined,
    roll: { age: number; x: number; z: number } | undefined,
    rest = 0,
    // Blows in a row.
    row = 0,
    since = 9,
    cover: Spot | undefined,
    look = 0;
  const free = () => !t.car() && !p.swim && !p.canopy && !grab && !roll;

  function strike(gun: number) {
    if (swing || !free()) return;
    row = since < 0.45 ? (row + 1) % 3 : 0;
    swing = { gun, age: 0, n: row, done: false };
    t.sound("swing", gun);
  }
  function land(gun: number, n: number) {
    const s = strikes[gun],
      hard = n === 2 ? 1.7 : 1,
      list = t.people
        .filter(
          (q) =>
            q.state !== "down" &&
            !q.mate &&
            q.seat === undefined &&
            Math.abs(q.y - p.y) < 1.2 &&
            far(q, p) < s.reach &&
            (far(q, p) < 0.5 || Math.abs(turn(p.yaw, towards(p, q))) < s.arc),
        )
        .sort((a, b) => far(a, p) - far(b, p))
        .slice(0, s.targets);
    for (const q of list) {
      // Somebody who looks the other way and expects nothing.
      const back = unaware(q) ? 2.6 : 1;
      t.knock(
        q,
        weapons[gun].damage * hard * back,
        -Math.sin(p.yaw) * s.push * hard,
        -Math.cos(p.yaw) * s.push * hard,
        "loud",
      );
      // A blow breaks the aim.
      q.aim = 0;
      q.cool = Math.max(q.cool, gun === knife ? 0.35 : 0.6);
      t.sound("hit", gun, q);
    }
    if (list.length) return void t.startle(9);
    const c = t.cars.find(
      (c) => !c.dead && Math.abs(c.y - p.y) < 1.2 && t.gapTo(c, p.x, p.z) < 1.3,
    );
    if (!c) return;
    if (gun !== fists) t.dent(c, gun === knife ? 4 : 16);
    t.sound(gun === fists ? "thud" : "ping", gun, c);
    t.startle(9);
  }
  // Somebody armed who has not noticed anything and shows their back.
  function unaware(q: Person) {
    if (q.state === "down" || q.state === "fight" || q.mate || q.mad)
      return false;
    if (q.role === "civil" || q.gang === 4) return false;
    return Math.abs(turn(q.yaw, towards(q, p))) > 1.75;
  }
  // Who could be taken down right now.
  function mark() {
    if (!free() || swing) return;
    let best: Person | undefined;
    for (const q of t.people)
      if (
        unaware(q) &&
        Math.abs(q.y - p.y) < 0.8 &&
        far(q, p) < Math.min(1.7, best ? far(best, p) : 9)
      )
        best = q;
    return best;
  }
  return {
    get swing() {
      return swing;
    },
    get grab() {
      return grab;
    },
    get roll() {
      return roll;
    },
    // The side of the wall the player hides behind.
    get cover() {
      return cover;
    },
    strike,
    mark,
    takedown() {
      const q = mark();
      if (!q) return;
      grab = { q, age: 0 };
      q.yaw = towards(p, q);
      q.notice = 0;
      p.yaw = q.yaw;
      t.sound("swing", knife);
    },
    // Dives in the direction of the feet, or ahead.
    dive(x: number, z: number) {
      if (rest > 0 || !free()) return false;
      const l = Math.hypot(x, z);
      swing = undefined;
      roll = {
        age: 0,
        x: l > 0.1 ? x / l : -Math.sin(p.yaw),
        z: l > 0.1 ? z / l : -Math.cos(p.yaw),
      };
      rest = 1.15;
      t.sound("jump");
      return true;
    },
    // How much of the danger is left for a shot from there.
    shelter(from: Spot) {
      if (roll) return 0.3;
      if (!cover) return 1;
      const l = far(from, p) || 1,
        ahead = ((from.x - p.x) * cover.x + (from.z - p.z) * cover.z) / l;
      return ahead < 0.35 ? 1 : p.aiming ? 0.55 : 0.12;
    },
    step(dt: number) {
      since += dt;
      rest = Math.max(0, rest - dt);
      if (roll && (roll.age += dt) >= rollTime) roll = undefined;
      if (swing) {
        swing.age += dt;
        const { gun, n, age } = swing,
          { time } = strikes[gun];
        if (!swing.done && age >= time * 0.42) {
          swing.done = true;
          land(gun, n);
        }
        if (age >= time) {
          swing = undefined;
          since = 0;
        }
      }
      if (grab) {
        const { q } = grab,
          was = grab.age;
        grab.age += dt;
        // Both stand close together until it is over.
        if (was < 0.45 && q.state !== "down") {
          q.cool = 1;
          q.speed = 0;
          if (grab.age >= 0.45) {
            t.knock(q, 9999, 0, 0, "silent");
            t.sound("thud", 0, q);
          }
        }
        if (grab.age >= 0.8) grab = undefined;
      }
      if ((look -= dt) > 0) return;
      look = 0.12;
      cover = undefined;
      if (!p.crouch || !free()) return;
      let best = 0.95;
      for (const b of t.walls()) {
        // High enough to hide a crouching person.
        if (t.tall(b) < p.y + 0.7 || (b.base ?? 0) > p.y + 0.5) continue;
        const x = Math.max(b.x - b.w / 2, Math.min(b.x + b.w / 2, p.x)) - p.x,
          z = Math.max(b.z - b.d / 2, Math.min(b.z + b.d / 2, p.z)) - p.z,
          d = Math.hypot(x, z);
        if (d >= best || d < 1e-3) continue;
        best = d;
        cover = { x: x / d, z: z / d };
      }
      for (const c of t.cars) {
        if (Math.abs(c.y - p.y) > 1 || far(c, p) > 5) continue;
        const d = t.gapTo(c, p.x, p.z);
        if (d >= best || d < 1e-3) continue;
        best = d;
        // Across the shorter side of the car.
        const s = Math.sin(c.yaw),
          k = Math.cos(c.yaw),
          dx = c.x - p.x,
          dz = c.z - p.z,
          side = dx * k - dz * s,
          along = dx * s + dz * k;
        cover =
          Math.abs(side) - 0.9 > Math.abs(along) - 2.1
            ? { x: k * Math.sign(side), z: -s * Math.sign(side) }
            : { x: s * Math.sign(along), z: k * Math.sign(along) };
      }
    },
    reset() {
      swing = grab = roll = cover = undefined;
      row = 0;
    },
  };
}
