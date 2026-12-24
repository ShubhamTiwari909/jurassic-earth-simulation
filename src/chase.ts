// How the police hunt in Crosstown Heat: roadblocks with spikes, cars that box
// somebody in, a searchlight at night, and what helps against all of it.
import { inBase, type Spot } from "./crosstown";
import type { Car, Person, Role } from "./heat";
import { bribes } from "./chase-map";
import { coast } from "./hoods";
import type { Law } from "./law";

export type Strip = Spot & { vertical: boolean; w: number };
export type Posse = {
  p: Spot & { y: number; speed: number };
  law: Law;
  cars: Car[];
  people: Person[];
  few: boolean;
  random: () => number;
  time: () => number;
  car: () => Car | undefined;
  make: (o: Partial<Car> & Spot) => Car;
  person: (role: Role, x: number, z: number, o?: Partial<Person>) => Person;
  // Whether something stands on this spot already.
  taken: (x: number, z: number, r: number) => boolean;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
};
type Block = Strip & {
  dir: number;
  // The line across the road.
  along: number;
  age: number;
  passed: boolean;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
// Stars from which each kind of trouble starts.
export const from = { box: 2, block: 3, heli: 4, unit: 4 };
export const dazzle = { car: 8, foot: 5 };

export function chase(t: Posse) {
  const { p, law } = t,
    blocks: Block[] = [],
    // When each badge can be found again.
    back = bribes.map(() => 0);
  let wait = 8,
    broken = 0;

  // The road ahead of a fast player, if it is a straight one.
  function road() {
    const c = t.car();
    if (!c || c.kind === "heli" || c.kind === "tank" || c.y > 1) return;
    if (Math.abs(c.v.speed) < 10) return;
    const s = -Math.sin(c.yaw) * Math.sign(c.v.speed),
      k = -Math.cos(c.yaw) * Math.sign(c.v.speed),
      vertical = Math.abs(k) > 0.9;
    if (!vertical && Math.abs(s) < 0.9) return;
    const axis = Math.round((vertical ? p.x : p.z) / 100) * 100;
    if (Math.abs((vertical ? p.x : p.z) - axis) > 8) return;
    return { axis, vertical, dir: Math.sign(vertical ? k : s) };
  }
  function build() {
    const r = road();
    if (!r) return false;
    const { axis, vertical, dir } = r;
    let along = (vertical ? p.z : p.x) + dir * (125 + t.random() * 35);
    const cross = Math.round(along / 100) * 100;
    // Not on a junction, but shortly behind it.
    if (Math.abs(along - cross) < 24) along = cross + dir * 26;
    const at = (side: number, on = 0): Spot =>
      vertical
        ? { x: axis + side, z: along + dir * on }
        : { x: along + dir * on, z: axis + side };
    const mid = at(0);
    if (
      mid.x < coast + 14 ||
      inBase(mid.x, mid.z, 14) ||
      Math.hypot(mid.x, mid.z) < 90 ||
      [-6, -2, 2, 6].some((s) => t.taken(at(s).x, at(s).z, 5))
    )
      return false;
    // Two cars across the road, spikes where they leave a gap.
    const m = t.random() < 0.5 ? 1 : -1;
    for (const side of [-4.7, 0.7])
      t.make({
        ...at(side * m),
        model: 8,
        driver: "police",
        hold: true,
        yaw: vertical ? Math.PI / 2 : 0,
      });
    blocks.push({
      ...at(5.7 * m),
      vertical,
      w: 5,
      dir,
      along,
      age: 0,
      passed: false,
    });
    const n = t.few ? 2 : 3,
      elite = law.stars > 4;
    for (let i = 0; i < n; i++)
      t.person(
        "police",
        at((i * 3.4 - 4.6) * m, 3).x,
        at((i * 3.4 - 4.6) * m, 3).z,
        {
          yaw: vertical ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? 1 : -1) * 1.57,
          ...(elite ? { elite: true, hp: 150 } : {}),
        },
      );
    t.sound("call");
    return true;
  }
  // Air goes out of a tyre.
  function burst(c: Car) {
    if (c.flat || c.dead || (c.kind !== "car" && c.kind !== "jeep")) return;
    c.flat = t.random() < 0.5 ? 1 : -1;
    t.sound("pop", 0, c);
    if (c === t.car()) t.say("A tyre is gone!", 2.5);
  }
  return {
    blocks,
    back,
    burst,
    get broken() {
      return broken;
    },
    // Where this police car should go: one pushes from behind, others drive
    // up beside the player and slow down in front.
    slot(c: Car): { way: Spot; limit: number } | undefined {
      const own = t.car();
      if (!own || own.kind === "tank" || law.stars < from.box) return;
      const v = Math.abs(own.v.speed);
      if (v < 6) return;
      const pack = t.cars
          .filter(
            (q) =>
              q.driver === c.driver &&
              q.crew > 0 &&
              q.kind !== "heli" &&
              far(q, p) < 45,
          )
          .sort((a, b) => a.id - b.id),
        i = pack.indexOf(c);
      if (i < 1) return;
      const s = -Math.sin(own.yaw) * Math.sign(own.v.speed),
        k = -Math.cos(own.yaw) * Math.sign(own.v.speed),
        [on, side] = [
          [5, 3.3],
          [5, -3.3],
          [12, 0],
        ][(i - 1) % 3],
        way = {
          x: p.x + s * (on + v * 0.35) - k * side,
          z: p.z + k * (on + v * 0.35) + s * side,
        },
        ahead = (c.x - p.x) * s + (c.z - p.z) * k;
      // Whoever is in place already takes the speed out.
      return { way, limit: ahead > on - 2 ? Math.max(3, v * 0.72) : v + 12 };
    },
    // Badges take one star away and come back after some minutes.
    badge(): number | undefined {
      if (!law.stars) return;
      const i = bribes.findIndex(
        (q, i) => back[i] <= t.time() && far(q, p) < (t.car() ? 3 : 1.8),
      );
      return i < 0 || p.y > 2 ? undefined : i;
    },
    take(i: number) {
      back[i] = t.time() + 240;
      law.soften(1);
      t.sound("perk");
      t.say(
        law.stars ? "Somebody looks away. One star less." : "All is forgiven.",
        3,
      );
    },
    step(dt: number) {
      if (law.stars >= from.block && (wait -= dt) <= 0)
        wait = blocks.length < 2 && build() ? 15 : 1;
      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i];
        b.age += dt;
        const c = t.car(),
          off = Math.abs(b.vertical ? p.x - b.x : p.z - b.z);
        if (
          !b.passed &&
          off < 15 &&
          ((b.vertical ? p.z : p.x) - b.along) * b.dir > 6
        ) {
          b.passed = true;
          if (c && c.kind !== "heli" && !c.dead) broken++;
        }
        if (far(b, p) > 230 || (!law.stars && far(b, p) > 80)) {
          blocks.splice(i, 1);
          continue;
        }
        for (const q of t.cars) {
          if (q.hold || q.y > 0.6 || Math.abs(q.v.speed) < 1) continue;
          const on = b.vertical ? q.z - b.z : q.x - b.x,
            side = b.vertical ? q.x - b.x : q.z - b.z;
          // The front or the rear axle, whichever way it faces.
          if (Math.abs(on) < 1.9 && Math.abs(side) < b.w / 2 + 0.7) burst(q);
        }
      }
    },
  };
}
