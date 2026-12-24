// Fire and sticky bombs in Crosstown Heat.
import type { Car, Fx, How, Person, Point, Shell } from "./heat";
import type { RoadUser } from "./fleet";

type Spot = { x: number; z: number };
export type Furnace = {
  p: Spot & { y: number };
  people: Person[];
  cars: Car[];
  shells: Shell[];
  car: () => Car | undefined;
  random: () => number;
  sight: (a: Point, b: Point) => boolean;
  knock: (q: Person, n: number, vx: number, vz: number, how: How) => void;
  wound: (c: Car, n: number) => void;
  scare: (q: Person) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
  fx: (e: Fx) => void;
  heading: (b: RoadUser) => number;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
// How far the flame reaches, and how many bombs may wait at once.
export const jet = 8.5,
  most = 6;

export function blaze(t: Furnace) {
  // Seconds that somebody goes on burning.
  const burning = new Map<Person, { left: number; next: number }>();
  const ignite = (q: Person, seconds = 3.4) => {
    if (q.state === "down" || q.mate || q.seat !== undefined) return;
    const was = burning.get(q);
    if (was) was.left = Math.max(was.left, seconds);
    else {
      burning.set(q, { left: seconds, next: 0.3 });
      // The first touch counts as an attack.
      t.knock(q, 6, 0, 0, "loud");
      t.scare(q);
    }
  };
  return {
    burning,
    ignite,
    // One gust of the flamethrower.
    flame(from: Point, d: Point) {
      t.fx({ type: "flame", from, dir: d });
      const inside = (x: number, y: number, z: number, wide: number) => {
        const v = { x: x - from.x, y: y - from.y, z: z - from.z },
          l = Math.hypot(v.x, v.y, v.z);
        return (
          l < jet &&
          (v.x * d.x + v.y * d.y + v.z * d.z) / (l || 1) >
            Math.cos(0.2 + wide / Math.max(1, l)) &&
          t.sight(from, { x, y, z })
        );
      };
      for (const q of t.people)
        if (q.state !== "down" && inside(q.x, q.y + 1.1, q.z, 0.35)) ignite(q);
      for (const c of t.cars)
        if (c !== t.car() && !c.dead && inside(c.x, c.y + 0.8, c.z, 1.6))
          t.wound(c, 5);
    },
    // Sticks to whatever it met.
    stick(s: Shell, on?: { x: number; y?: number; z: number }) {
      s.stuck = true;
      s.vx = s.vy = s.vz = 0;
      s.fuse = 90;
      t.sound("tick", 0, s);
      if (!on) return;
      const yaw = way(on);
      const dx = s.x - on.x,
        dz = s.z - on.z,
        c = Math.cos(yaw),
        k = Math.sin(yaw);
      s.on = on;
      s.at = {
        x: dx * c - dz * k,
        y: s.y - (on.y ?? 0),
        z: dx * k + dz * c,
      };
    },
    get waiting() {
      return t.shells.filter((s) => s.kind === "sticky").length;
    },
    // All bombs go off, one shortly after the other.
    detonate() {
      const list = t.shells.filter(
        (s) => s.kind === "sticky" && s.stuck && s.fuse > 3,
      );
      list.forEach((s, i) => (s.fuse = 0.05 + i * 0.13));
      if (list.length) t.sound("tick");
      return list.length;
    },
    step(dt: number) {
      for (const s of t.shells)
        if (s.on && s.at) {
          const yaw = way(s.on),
            c = Math.cos(yaw),
            k = Math.sin(yaw);
          s.x = s.on.x + s.at.x * c + s.at.z * k;
          s.z = s.on.z - s.at.x * k + s.at.z * c;
          s.y = (s.on.y ?? 0) + s.at.y;
        }
      for (const [q, f] of burning) {
        f.left -= dt;
        if (f.left <= 0 || q.state === "down" || !t.people.includes(q)) {
          burning.delete(q);
          continue;
        }
        // Nobody aims while on fire.
        q.aim = 0;
        q.cool = Math.max(q.cool, 0.5);
        if ((f.next -= dt) > 0) continue;
        f.next = 0.3;
        t.knock(q, 9, 0, 0, "tick");
        // It spreads to whoever stands very close.
        for (const o of t.people)
          if (o !== q && !burning.has(o) && far(o, q) < 0.9 && t.random() < 0.2)
            ignite(o, 2);
      }
    },
  };
  function way(on: object) {
    if ("yaw" in on && typeof on.yaw === "number") return on.yaw;
    return "axis" in on ? t.heading(on as RoadUser) : 0;
  }
}
