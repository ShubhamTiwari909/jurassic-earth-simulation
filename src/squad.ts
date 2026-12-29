// The player's own people: whoever is recruited follows, rides along, shoots
// back and takes three simple orders.
import { ours } from "./gangs";
import { places as sites, type Spot } from "./crosstown";
import type { Town } from "./gang-life";
import type { Car, Person, Point } from "./heat";

// Respect that the first, second and third place in the crew take.
export const ranks = [10, 35, 75];
export const orders = ["Follow", "Hold", "Attack"] as const;
export const names = [
  "Juno",
  "Marek",
  "Tavi",
  "Odette",
  "Bram",
  "Ines",
  "Kofi",
  "Sanne",
  "Rune",
  "Leila",
];
// Where they stand at the safe house.
const home = sites.safe,
  porch = [
    [4.6, 0.4],
    [6.2, 0.9],
  ];
export const vigour = 170,
  fee = 50,
  // Seconds in which a fallen member can be helped up.
  mercy = 30;
type Deed = { label: string; run: () => void };
export type SquadSave = { respect: number; names: string[] };
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z),
  head = (q: Spot & { y: number }): Point => ({ x: q.x, y: q.y + 1.4, z: q.z });
export const places = (c: Car) =>
  c.kind === "tank" || c.model === 5 ? 0 : c.kind === "heli" ? 3 : 3;

export function squad(
  t: Town & {
    p: { yaw: number; swim: boolean; canopy: boolean; cash: number };
    pay: (n: number) => void;
    stars: () => number;
    fallen: () => boolean;
    // The car that the player left last.
    last: () => Car | undefined;
    // A place where a person fits, at the height of the player.
    free: (x: number, z: number) => boolean;
    gap: (c: Car, x: number, z: number) => number;
    size: (c: Car) => { w: number; d: number };
    // Seats of the player’s car that somebody else has.
    taken?: () => number;
  },
  saved?: Partial<SquadSave>,
) {
  const { p, people, random } = t;
  let respect = Math.max(0, Math.floor(Number(saved?.respect) || 0)),
    order = 0,
    quiet = 0,
    changed = false,
    back = 0,
    last: Spot = { x: 1e6, z: 0 },
    // Members of an earlier visit are waiting already.
    late: string[] = (Array.isArray(saved?.names) ? saved!.names : [])
      .filter((n) => names.includes(n))
      .slice(0, ranks.length);
  const mates = () => people.filter((q) => q.mate && !q.guest),
    fit = () => mates().filter((q) => q.state !== "down"),
    room = () => ranks.filter((n) => respect >= n).length;
  function enlist(q: Person, name: string) {
    Object.assign(q, {
      mate: name,
      gang: ours,
      tag: undefined,
      corner: undefined,
      raid: false,
      mad: 0,
      foe: undefined,
      state: "fight",
      hp: vigour,
      age: 0,
    });
    changed = true;
  }
  // Somewhere close, but not in front of the player's eyes.
  function near(i: number): Spot | undefined {
    for (const r of [9, 6, 13, 3])
      for (const a of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.6, -2.6]) {
        const yaw = p.yaw + a + i * 0.3,
          x = p.x + Math.sin(yaw) * r,
          z = p.z + Math.cos(yaw) * r;
        if (t.free(x, z) && t.sight(t.chest(), { x, y: p.y + 1, z }))
          return { x, z };
      }
  }
  // Who is a danger right now.
  function danger(q: Person, reach: number): Person | undefined {
    let best: Person | undefined,
      least = reach;
    for (const o of people) {
      if (o.state !== "fight" || o.gang === ours) continue;
      const law = o.role === "police" || o.role === "army";
      if (
        o.role === "gang"
          ? !o.mad && o.foe?.gang !== ours
          : law && t.stars() < 2
      )
        continue;
      const d = far(o, q);
      if (d < least && t.sight(head(q), head(o))) {
        least = d;
        best = o;
      }
    }
    return best;
  }
  function look(q: Person, reach: number, dt: number) {
    q.watch = (q.watch ?? 0) - dt;
    if (q.watch <= 0 || (q.foe && q.foe.state === "down")) {
      q.watch = 0.4;
      q.foe = danger(q, reach);
    }
    return q.foe;
  }
  function act(q: Person, d: number, dt: number): { go?: Spot; want: number } {
    const i = mates().indexOf(q),
      foe = look(q, order === 2 ? 55 : 34, dt);
    // Wounds close when nobody shoots for a while.
    if (!foe && q.hp < vigour) q.hp = Math.min(vigour, q.hp + dt * 6);
    // Far behind: come round the corner instead of running for minutes.
    q.lost =
      d > 48 && order !== 1 && !t.car() && !p.swim && !p.canopy
        ? (q.lost ?? 0) + dt
        : 0;
    if (q.lost > 3 || (q.lost > 0 && d > 150)) {
      const at = near(i);
      if (at) Object.assign(q, at, { y: p.y, lost: 0 });
    }
    if (foe && (order !== 0 || d < 26)) {
      const face = Math.atan2(-(foe.x - q.x), -(foe.z - q.z)),
        away = far(foe, q);
      q.yaw +=
        Math.atan2(Math.sin(face - q.yaw), Math.cos(face - q.yaw)) *
        Math.min(1, dt * 9);
      q.aim = Math.min(1, q.aim + dt * 2.6);
      if (q.cool <= 0 && q.aim > 0.95) {
        q.cool = 0.5 + random() * 0.7;
        t.volley(head(q), foe, 13);
      }
      if (order === 2 && away > 12) return { go: foe, want: 4.4 };
      const s = Math.sin(t.time() * 0.8 + q.id * 2.1);
      return order === 1 || Math.abs(s) < 0.4
        ? { want: 0 }
        : {
            go: {
              x: q.x + Math.cos(face) * Math.sign(s) * 4,
              z: q.z - Math.sin(face) * Math.sign(s) * 4,
            },
            want: 1.7,
          };
    }
    q.aim = Math.max(0, q.aim - dt * 2);
    if (order === 1) return { want: 0 };
    const c = t.car();
    if (c && places(c) - (t.taken?.() ?? 0) > i) {
      // Everybody runs to the car.
      const s = Math.sin(c.yaw),
        k = Math.cos(c.yaw),
        m = i % 2 ? 1 : -1,
        w = t.size(c).w / 2 + 0.6,
        o = i > 1 ? 1 : 0;
      if (
        Math.abs(c.v.speed) < 5 &&
        Math.abs(c.y - q.y) < 1.6 &&
        t.gap(c, q.x, q.z) < 1.5
      )
        return board(q, i + 1);
      // Whoever cannot keep up is picked up out of sight.
      q.wait = (q.wait ?? 0) + dt;
      if (d > 40 && q.wait > 4) return board(q, i + 1);
      if (d < 9)
        return {
          go: { x: c.x + k * m * w + s * o, z: c.z - s * m * w + k * o },
          want: 5.6,
        };
      return { go: t.hunt(q), want: 6 };
    }
    q.wait = 0;
    // Keep a little distance to each other and to the player.
    const crowd = people.find((o) => o !== q && o.mate && far(o, q) < 1.2);
    if (d < 3.6 + i * 0.8)
      return crowd && crowd.id < q.id
        ? {
            go: { x: 2 * q.x - crowd.x + 0.1, z: 2 * q.z - crowd.z },
            want: 1.6,
          }
        : { want: 0 };
    return { go: t.hunt(q), want: d > 13 ? 6.6 : d > 6.5 ? 5 : 2.8 };
  }
  function board(q: Person, seat: number) {
    Object.assign(q, { seat, wait: 0, aim: 0 });
    return { want: 0 };
  }
  // Out of the car, one to each side.
  function alight(q: Person, c?: Car) {
    const seat = q.seat ?? 1;
    q.seat = undefined;
    q.lost = q.wait = 0;
    q.y = p.y;
    q.age = 0;
    const at: Spot[] = [];
    if (c) {
      const s = Math.sin(c.yaw),
        k = Math.cos(c.yaw),
        w = t.size(c).w / 2 + 0.7;
      for (const m of seat % 2 ? [1, -1] : [-1, 1])
        for (const o of seat > 2 ? [1.3, -1, 0] : [0, 1.3, -1.3])
          at.push({ x: c.x + k * m * w + s * o, z: c.z - s * m * w + k * o });
    }
    const spot = at.find((a) => t.free(a.x, a.z)) ?? near(seat) ?? p;
    q.x = spot.x;
    q.z = spot.z;
  }
  // In the car: along for the ride, and shooting out of the window.
  function ride(q: Person, c: Car, dt: number) {
    const s = Math.sin(c.yaw),
      k = Math.cos(c.yaw),
      m = q.seat! % 2 ? 1 : -1,
      side = t.size(c).w * 0.2,
      o = q.seat! > 2 ? 0.9 : q.seat === 2 ? 0.7 : 0.1;
    q.x = c.x + k * m * side + s * o;
    q.z = c.z - s * m * side + k * o;
    q.y = c.y;
    q.speed = 0;
    const foe = order === 1 ? undefined : look(q, 42, dt);
    if (!foe) {
      q.yaw = c.yaw;
      q.aim = Math.max(0, q.aim - dt * 3);
      if (q.hp < vigour) q.hp = Math.min(vigour, q.hp + dt * 6);
      return;
    }
    q.yaw = Math.atan2(-(foe.x - q.x), -(foe.z - q.z));
    q.aim = Math.min(1, q.aim + dt * 2.6);
    if (q.cool > 0 || q.aim < 0.95) return;
    q.cool = 0.55 + random() * 0.7;
    t.volley(head(q), foe, 12);
  }
  return {
    get respect() {
      return respect;
    },
    get room() {
      return room();
    },
    get order() {
      return order;
    },
    get mates() {
      return mates();
    },
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    // More respect, and word of a new place in the crew.
    earn(n: number) {
      const was = room();
      respect += n;
      changed = true;
      if (room() > was)
        t.say(
          room() === 1
            ? "People respect you. Ask one of your own to come along."
            : "Your crew can have " + room() + " members now.",
          5,
        );
    },
    command(n = (order + 1) % orders.length) {
      if (!fit().length) return;
      order = n;
      quiet = 0;
      t.say(
        ["“With you, boss.”", "“We stay right here.”", "“Go, go, go!”"][n],
        2,
      );
    },
    // What E does beside somebody who fell.
    help(): Deed | undefined {
      if (t.car()) return;
      const hurt = mates().find((q) => q.state === "down" && far(q, p) < 2.2);
      if (hurt)
        return {
          label: "Help " + hurt.mate + " up",
          run() {
            Object.assign(hurt, { state: "fight", hp: vigour * 0.6, age: 0 });
            t.say("“Thanks. I owe you one.”", 3);
          },
        };
    },
    // And beside somebody who could join.
    recruit(): Deed | undefined {
      if (mates().length >= room() || t.warring() >= 0) return;
      const q = people.find(
        (q) =>
          q.gang === ours && !q.mate && q.state === "post" && far(q, p) < 2.4,
      );
      return (
        q && {
          label: `Recruit · ${fee} credits`,
          run() {
            if (p.cash < fee)
              return t.say("That costs " + fee + " credits.", 3);
            t.pay(-fee);
            const used = mates().map((q) => q.mate),
              list = names.filter((n) => !used.includes(n)),
              name = list[Math.floor(random() * list.length)];
            enlist(q, name);
            t.sound("perk");
            t.say(name + ": “I am in. Lead the way.”", 3.5);
          },
        }
      );
    },
    act,
    ride,
    // After a faint they wait at the door.
    gather() {
      for (const q of mates()) {
        if (q.state === "down") people.splice(people.indexOf(q), 1);
        else {
          q.seat = undefined;
          q.hp = vigour;
          q.foe = undefined;
          q.lost = 99;
        }
      }
      order = 0;
    },
    step(dt: number) {
      const c = t.car();
      for (const q of mates()) {
        if (q.seat !== undefined && (!c || places(c) < q.seat))
          alight(q, t.last());
        if (q.state === "down" && q.age > mercy) {
          people.splice(people.indexOf(q), 1);
          changed = true;
          t.say(q.mate + " is out for now. Find somebody new.", 4);
        }
      }
      // Two people wait at the safe house, so that a crew needs no turf.
      const d = far(home, p),
        jumped = far(last, p) > 60;
      last = { x: p.x, z: p.z };
      if (d > 170)
        for (const q of people.slice())
          if (q.tag === "home" && !q.mate) people.splice(people.indexOf(q), 1);
      if (
        room() &&
        d < 90 &&
        (d > 34 || jumped) &&
        t.time() > back &&
        !people.some((q) => q.tag === "home" && !q.mate)
      ) {
        back = t.time() + 60;
        for (const [x, z] of porch)
          t.person("gang", home.x + x, home.z + z, {
            gang: ours,
            state: "post",
            post: [{ x: home.x + x, z: home.z + z }],
            tag: "home",
            yaw: x > 5 ? 1.3 : -1.6,
          });
      }
      // An attack ends when nobody is left to fight.
      if (order === 2) {
        quiet = fit().some((q) => q.foe) ? 0 : quiet + dt;
        if (quiet > 5) order = 0;
      }
      if (late.length && !c && !t.fallen()) {
        for (const [i, name] of late.entries()) {
          const at = near(i) ?? p;
          enlist(t.person("gang", at.x, at.z, { y: p.y }), name);
        }
        late = [];
      }
    },
    save: (): SquadSave => ({
      respect,
      names: [...mates().map((q) => q.mate!), ...late],
    }),
  };
}
export type Squad = ReturnType<typeof squad>;
