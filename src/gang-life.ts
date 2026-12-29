// What the four gangs do on the street: they stand around in their district,
// judge the player, fall out with rivals and hunt whoever they hate.
import { factions, gangs, ours, Standing } from "./gangs";
import type { Spot } from "./crosstown";
import { bays, corners, districtAt, districts } from "./hoods";
import type { Car, Person, Point, Role } from "./heat";

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
// The parts of the simulation that the gangs need.
export type Town = {
  p: Spot & { y: number; crouch: boolean };
  people: Person[];
  cars: Car[];
  few: boolean;
  random: () => number;
  time: () => number;
  car: () => Car | undefined;
  // No new trouble during a job, an arrest or a faint.
  busy: () => boolean;
  person: (role: Role, x: number, z: number, o?: Partial<Person>) => Person;
  make: (o: Partial<Car> & Spot) => Car;
  drop: (c: Car) => void;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
  sight: (a: Point, b: Point) => boolean;
  chest: () => Point;
  ground: (x: number, z: number, y: number) => number;
  // A shot at the player.
  fireAt: (from: Point, d: number, n: number, gun: number) => void;
  // The way of somebody on foot to the player, round corners.
  hunt: (q: Person) => Spot;
  // Who owns a district, and where there is war right now.
  owner: (i: number) => number;
  warring: () => number;
  // How much longer everybody waits when many aim at the player.
  turns: () => number;
  // A shot at somebody else.
  volley: (from: Point, foe: Person, n: number) => void;
  // A free piece of road out of view.
  roadside: (min: number, max: number) => (Spot & { yaw: number }) | undefined;
};
export function gangLife(t: Town, saved?: unknown) {
  const { p, people, cars, few, random } = t,
    standing = new Standing(saved),
    // When a beaten group comes back.
    back = corners.map(() => 0),
    most = few ? 7 : 13;
  let tick = 0,
    raid = 40 + random() * 30,
    chase = 12,
    spoke = -99,
    last: Spot = { x: 1e6, z: 1e6 },
    changed = false;
  const alive = (q: Person) => q.state !== "down",
    of = (gang: number) => people.filter((q) => q.gang === gang && alive(q)),
    head = (q: Person) => ({ x: q.x, y: q.y + 1.4, z: q.z }),
    turn = (from: number, to: number) =>
      Math.atan2(Math.sin(to - from), Math.cos(to - from)),
    facing = (q: Spot, to: Spot) => Math.atan2(-(to.x - q.x), -(to.z - q.z));
  // Changes what a gang thinks and tells the player when that matters.
  function feel(gang: number, n: number) {
    if (gang === ours) return;
    const was = gangs.map((_, i) => standing.mood(i));
    standing.add(gang, n);
    changed = true;
    gangs.forEach((g, i) => {
      const mood = standing.mood(i);
      if (mood !== was[i])
        t.say(
          g.name +
            {
              friendly: " count you as a friend now.",
              neutral: " have nothing against you.",
              wary: " do not trust you.",
              hostile: " want you gone!",
            }[mood],
          4,
        );
    });
  }
  // Everybody of the gang nearby turns on the player.
  function anger(gang: number, at: Spot, r = 34) {
    if (gang === ours) return;
    for (const q of people)
      if (q.gang === gang && alive(q) && far(q, at) < r) {
        q.mad = 28;
        q.state = "fight";
      }
  }
  // The player hurt a member. `share` is the part of the health that went.
  function hurt(q: Person, share: number) {
    const gang = q.gang!;
    if (gang === ours) return t.say("“Easy! We are on your side.”", 3);
    anger(gang, q);
    feel(gang, -(share * 7 + (alive(q) ? 0 : 5)));
    // Whoever is under attack at home notices the help.
    const home = districtAt(q.x, q.z);
    if (!alive(q) && q.raid && home >= 0 && t.owner(home) !== gang)
      feel(t.owner(home), 9);
  }
  function hire(i: number) {
    const c = corners[i],
      n = few ? Math.min(2, c.n) : c.n;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.28 + i,
        x = c.x + Math.cos(a) * 1.7,
        z = c.z + Math.sin(a) * 1.7;
      t.person("gang", x, z, {
        gang: t.owner(c.gang),
        state: "post",
        post: [{ x, z }],
        corner: i,
        y: t.ground(x, z, 9),
        yaw: facing({ x, z }, c),
      });
    }
  }
  function settle() {
    // After a new start or a faint the streets are already busy.
    const fresh = far(last, p) > 60;
    last = { x: p.x, z: p.z };
    corners.forEach((c, i) => {
      const d = far(c, p),
        own = people.filter((q) => q.corner === i && alive(q));
      // The people of an old owner are gone once nobody looks.
      for (const q of own.slice())
        if (
          q.gang !== t.owner(c.gang) &&
          t.warring() !== c.gang &&
          !t.sight(head(q), t.chest())
        ) {
          people.splice(people.indexOf(q), 1);
          own.splice(own.indexOf(q), 1);
        }
      if (t.warring() === c.gang) return;
      if (d > 170) {
        for (const q of own) people.splice(people.indexOf(q), 1);
        return;
      }
      if (own.length || d > 115 || t.time() < back[i]) return;
      // Beaten groups need a while, and nobody appears in plain sight.
      if (people.some((q) => q.corner === i)) {
        back[i] = t.time() + 80;
        return;
      }
      if (
        (d < 26 && !fresh) ||
        people.filter((q) => q.gang !== undefined && !q.mate).length + 2 > most
      )
        return;
      hire(i);
    });
    for (const b of bays)
      if (
        far(b, p) < 150 &&
        far(b, p) > 30 &&
        !cars.some((c) => far(c, b) < 6)
      ) {
        const gang = t.owner(b.gang);
        t.make({ ...factions[gang].car, ...b, gang });
      }
  }
  // A car full of members on its way to a spot, or to the player.
  function send(gang: number, goal: Spot, prey: boolean) {
    const from = t.roadside(80, 150);
    if (!from) return false;
    const c = t.make({
      ...factions[gang].car,
      ...from,
      gang,
      driver: "gang",
      crew: few ? 2 : 3,
      goal: { x: goal.x, z: goal.z },
      prey,
    });
    c.v.speed = 12;
    return true;
  }
  function plan() {
    const here = districtAt(p.x, p.z);
    if (here < 0 || t.busy() || t.warring() >= 0) return;
    const lord = t.owner(here);
    if (raid <= 0) {
      const rival = lord === here ? gangs[here].rival : here,
        spot = corners
          .map((c, i) => ({ c, i }))
          .filter(
            ({ c, i }) =>
              c.gang === here &&
              far(c, p) < 90 &&
              people.some((q) => q.corner === i && alive(q)),
          )
          .sort((a, b) => far(a.c, p) - far(b.c, p))[0];
      if (
        spot &&
        of(rival).length < 2 &&
        !cars.some((c) => c.driver === "gang") &&
        send(rival, spot.c, false)
      ) {
        raid = 95 + random() * 60;
        t.say(
          gangs[rival].name + " are rolling into " + districts[here].name + "!",
          5,
        );
      } else raid = 8;
    }
    if (chase <= 0) {
      chase = 45;
      if (
        standing.mood(lord) === "hostile" &&
        !cars.some((c) => c.driver === "gang") &&
        send(lord, p, true)
      )
        t.say(factions[lord].name + " know that you are here.", 4);
    }
  }
  // They get out and look for a fight.
  function unload(c: Car) {
    const s = Math.sin(c.yaw),
      k = Math.cos(c.yaw);
    for (let i = 0; i < c.crew; i++) {
      const m = i % 2 ? 1 : -1,
        o = i > 1 ? 1.6 : 0;
      t.person("gang", c.x + k * m * 1.8 + s * o, c.z - s * m * 1.8 + k * o, {
        gang: c.gang,
        state: "fight",
        raid: !c.prey,
        mad: c.prey ? 40 : 0,
        post: [c.goal ?? { x: c.x, z: c.z }],
        yaw: c.yaw,
        age: 0,
      });
    }
    c.crew = 0;
    c.driver = undefined;
  }
  function pick(q: Person): Person | undefined {
    let best: Person | undefined,
      near = 46;
    for (const o of people) {
      if (o.gang === undefined || o.gang === q.gang || !alive(o)) continue;
      const d = far(o, q);
      if (d < near && t.sight(head(q), head(o))) {
        near = d;
        best = o;
      }
    }
    return best;
  }
  function act(q: Person, d: number, dt: number): { go?: Spot; want: number } {
    const gang = q.gang!,
      mood = standing.mood(gang),
      idle = { want: 0 };
    q.mad = Math.max(0, (q.mad ?? 0) - dt);
    q.watch = (q.watch ?? random() * 0.5) - dt;
    if (q.watch <= 0) {
      q.watch = 0.45;
      q.foe = pick(q);
      if (q.foe && q.state === "post") q.state = "fight";
      // Hostile gangs shoot on sight.
      if (
        mood === "hostile" &&
        !q.mad &&
        d < 30 &&
        !t.busy() &&
        t.sight(head(q), t.chest())
      )
        anger(gang, q, 22);
    }
    if (q.foe && (!alive(q.foe) || !people.includes(q.foe))) q.foe = undefined;
    if (q.state === "post") {
      let home = q.post?.[0] ?? q;
      // Now and then somebody walks a quarter round the group and back.
      const part =
        q.corner === undefined || d < 7
          ? 0
          : Math.floor((t.time() + q.id * 7.3) / 11) % 3;
      if (part === 1) {
        const c = corners[q.corner!];
        home = { x: c.x - (home.z - c.z), z: c.z + (home.x - c.x) };
      }
      if (far(q, home) > (part ? 0.45 : 1.1)) return { go: home, want: 1.3 };
      const close = d < 7 && Math.abs(p.y - q.y) < 2.5;
      if (close) {
        q.yaw += turn(q.yaw, facing(q, p)) * Math.min(1, dt * 4);
        const now = t.time();
        if (now - spoke > 22 && d < 6) {
          spoke = now;
          const g = factions[gang];
          t.say(
            "“" +
              (mood === "wary"
                ? g.warn
                : g.greet[Math.floor(random() * g.greet.length)]) +
              "”",
            3.5,
          );
        }
        // Whoever ignores a warning gets thrown out.
        if (mood === "wary" && d < 5) {
          q.notice += dt;
          if (q.notice > 9) {
            q.notice = 0;
            t.say("“You were warned!”", 3);
            feel(gang, -4);
            anger(gang, q, 16);
          }
        }
      } else {
        q.notice = Math.max(0, q.notice - dt * 0.5);
        q.yaw +=
          turn(
            q.yaw,
            facing(q, corners[q.corner ?? 0]) +
              Math.sin(t.time() * 0.4 + q.id) * 0.5,
          ) * Math.min(1, dt * 2);
      }
      return idle;
    }
    // In a fight the closer danger comes first.
    const { foe } = q,
      hunted = q.mad > 0 && (!foe || d < far(foe, q) * 0.8);
    if (!foe && !q.mad) {
      q.aim = Math.max(0, q.aim - dt * 2);
      if (!q.raid) {
        if (q.corner !== undefined) q.state = "post";
        else if (d > 60 || q.age > 40) people.splice(people.indexOf(q), 1);
        return idle;
      }
      // Raiders look for a fight at the corner, then go home.
      if (q.age < 26 && far(q, q.post![0]) > 5)
        return { go: q.post![0], want: 4.2 };
      if (d > 55 || q.age > 60) people.splice(people.indexOf(q), 1);
      return {
        go: { x: q.x + (q.x - p.x) * 3, z: q.z + (q.z - p.z) * 3 },
        want: 1.6,
      };
    }
    const to: Spot & { y: number } = hunted ? p : foe!,
      away = hunted ? d : far(foe!, q),
      clear = t.sight(head(q), hunted ? t.chest() : head(foe!)),
      face = facing(q, to);
    if (!clear || away > 34) {
      q.aim = Math.max(0, q.aim - dt * 2);
      if (hunted && d > 75) q.mad = Math.min(q.mad, 4);
      return { go: hunted ? t.hunt(q) : to, want: 4.4 };
    }
    q.yaw += turn(q.yaw, face) * Math.min(1, dt * 8);
    q.aim = Math.min(1, q.aim + dt * 2.4);
    if (q.cool <= 0 && q.aim > 0.95) {
      q.cool = 0.55 + random() * 0.9;
      if (hunted) {
        q.cool *= t.turns();
        t.fireAt(head(q), away, 6, 0);
      } else t.volley(head(q), foe!, 13);
    }
    if (away > 17) return { go: to, want: 2.6 };
    const s = Math.sin(t.time() * 0.8 + q.id * 2.1);
    return Math.abs(s) > 0.45
      ? {
          go: {
            x: q.x + Math.cos(face) * Math.sign(s) * 4,
            z: q.z - Math.sin(face) * Math.sign(s) * 4,
          },
          want: 1.7,
        }
      : idle;
  }
  return {
    standing,
    feel,
    anger,
    hurt,
    unload,
    act,
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    // Where the player is, and what its gang thinks.
    get here() {
      const i = districtAt(p.x, p.z);
      if (i < 0) return;
      const lord = t.owner(i);
      return { i, lord, mood: lord === ours ? "yours" : standing.mood(lord) };
    },
    // After a faint nobody is angry any more.
    forgive() {
      for (const q of people) q.mad = 0;
      for (const c of cars.slice()) if (c.driver === "gang") t.drop(c);
      chase = 40;
    },
    // Starts a raid soon, for tests and pictures.
    provoke() {
      raid = 0;
    },
    step(dt: number) {
      standing.calm(dt);
      raid -= dt;
      chase -= dt;
      if ((tick -= dt) > 0) return;
      tick = 0.8;
      settle();
      plan();
    },
  };
}
