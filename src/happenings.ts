// Small things that happen in the streets, and end by themselves.
import { inBase, type Spot } from "./crosstown";
import { curbs, ride } from "./firms";
import { coast } from "./hoods";
import type { Caper } from "./capers";
import type { Car, Drop, Person } from "./heat";

export type Kind = "thief" | "hurt" | "lift" | "spill" | "runaway" | "party";
type World = {
  p: Spot & { y: number; cash: number };
  cars: Car[];
  people: Person[];
  drops: Drop[];
  random: () => number;
  car: () => Car | undefined;
  // Nothing may start now.
  busy: () => boolean;
  dark: () => number;
  make: (o: Partial<Car> & Spot) => Car;
  person: (role: "civil", x: number, z: number, o?: Partial<Person>) => Person;
  free: (x: number, z: number) => boolean;
  begin: (c: Caper) => void;
  earn: (respect: number) => void;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const last: Record<Kind, number> = {
  thief: 45,
  hurt: 60,
  lift: 60,
  spill: 60,
  runaway: 80,
  party: 90,
};
export function happenings(t: World, helped = 0) {
  const { p, people, cars, drops, random } = t;
  let now:
      | { kind: Kind; at: Spot; left: number; who?: Person; car?: Car }
      | undefined,
    pause = 40,
    before: Kind | undefined,
    count = helped,
    changed = false;
  const clean = () => {
    for (let i = people.length - 1; i >= 0; i--)
      if (people[i].tag === "event") people.splice(i, 1);
  };
  function done(pay: number, line: string) {
    t.earn(2);
    p.cash += pay;
    count++;
    changed = true;
    t.sound("perk");
    t.say(line + (pay ? " +" + pay + " credits." : ""), 5);
    end();
  }
  function end() {
    // Whoever is still here walks on like everybody else.
    for (const q of people)
      if (q.tag === "event") {
        q.tag = q.act = undefined;
        q.calm = false;
        q.dir ??= { x: 0, z: 1 };
      }
    if (now?.car) {
      now.car.tag = undefined;
      if (cars.includes(now.car) && now.car !== t.car() && !now.car.dead) {
        now.car.driver = undefined;
      }
    }
    now = undefined;
    pause = 45 + random() * 45;
  }
  function start(kind?: Kind): Kind | undefined {
    const night = t.dark() > 0.5,
      list: Kind[] = [
        "thief",
        "hurt",
        "lift",
        "spill",
        "runaway",
        ...(night ? (["party", "party"] as const) : []),
      ];
    kind ??= list.filter((k) => k !== before)[
      Math.floor(random() * list.filter((k) => k !== before).length)
    ];
    const near = curbs().filter(
        (q) =>
          far(q, p) > 28 &&
          far(q, p) < 105 &&
          !inBase(q.x, q.z, 30) &&
          t.free(q.x, q.z),
      ),
      at = near[Math.floor(random() * near.length)];
    if (!at) return;
    clean();
    before = kind;
    now = { kind, at, left: last[kind] };
    if (kind === "thief") {
      now.who = t.person("civil", at.x, at.z, {
        tag: "event",
        state: "flee",
        dir: { x: 0, z: p.z < at.z ? 1 : -1 },
      });
      t.say(
        "Somebody shouts: Stop, thief! Run into them or knock them out.",
        6,
      );
    } else if (kind === "hurt") {
      now.who = t.person("civil", at.x, at.z, {
        tag: "event",
        calm: true,
        act: "lie",
      });
      t.say("Somebody lies on the pavement and needs a hand.", 5);
    } else if (kind === "lift") {
      now.who = t.person("civil", at.x, at.z, {
        tag: "event",
        calm: true,
        act: "wave",
        yaw: Math.PI / 2,
      });
      t.say("Somebody waves for a lift. Stop a car beside them.", 5);
    } else if (kind === "spill") {
      for (let i = 0; i < 6; i++)
        drops.push({
          x: at.x - 1.2 + random() * 1.6,
          z: at.z + (i - 2.5) * 1.7,
          y: 0,
          kind: "cash",
          n: 15 + Math.floor(random() * 20),
          age: 0,
        });
      t.say(
        "A cash van lost a bag down the street. Nobody has seen it yet.",
        5,
      );
    } else if (kind === "runaway") {
      now.car = t.make({
        x: at.x - 11.3,
        z: at.z,
        model: [0, 5, 6][Math.floor(random() * 3)],
        driver: "flees",
        crew: 1,
        tag: "event",
        hp: 190,
      });
      t.say("A stolen car races past. There is a reward for stopping it.", 5);
    } else {
      for (let i = 0; i < 5; i++) {
        const x = at.x + (i % 2) * 1.6 - 0.5,
          z = at.z + (i - 2) * 1.5;
        if (t.free(x, z))
          t.person("civil", x, z, { tag: "event", act: "dance" });
      }
      t.say(
        "Music down the street. Somebody turned the pavement into a party.",
        5,
      );
    }
    return kind;
  }
  return {
    start,
    end: () => now && end(),
    get now() {
      return now;
    },
    get count() {
      return count;
    },
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    action(): { label: string; run: () => void } | undefined {
      if (!now || t.busy() || t.car()) return;
      const { kind, who, at } = now;
      if (kind === "hurt" && who && far(who, p) < 2)
        return {
          label: "Help them up",
          run() {
            who.act = undefined;
            done(40, "“Thank you. That was very kind.”");
          },
        };
      if (kind === "party" && far(at, p) < 5)
        return {
          label: "Drop 10 credits for the music",
          run() {
            if (p.cash < 10) return t.say("Your pockets are empty.", 3);
            p.cash -= 10;
            done(0, "They cheer for you. People here remember that.");
          },
        };
    },
    step(dt: number) {
      if (!now) {
        if (t.busy() || p.x < coast + 40 || inBase(p.x, p.z, 40) || p.y > 8)
          return;
        if ((pause -= dt) <= 0 && !start()) pause = 6;
        return;
      }
      now.left -= dt;
      const { kind, who, car, at } = now,
        mine = t.car();
      if (kind === "thief") {
        if (!who || !people.includes(who)) return end();
        now.at = { x: who.x, z: who.z };
        if (
          who.state === "down" ||
          (!mine && far(who, p) < 1.3 && Math.abs(who.y - p.y) < 1.5)
        ) {
          if (who.state !== "down") {
            who.hp = 0;
            who.state = "down";
            who.age = 0;
          }
          return done(70, "Got them. The owner of the bag thanks you.");
        }
        // Never out of breath until the time is over.
        who.state = "flee";
        who.age = 0;
      } else if (kind === "lift") {
        if (!who || !people.includes(who)) return end();
        if (
          !t.busy() &&
          mine?.kind === "car" &&
          mine.model !== 2 &&
          mine.model !== 3 &&
          far(who, mine) < 11 &&
          Math.abs(mine.v.speed) < 1.5
        ) {
          const { steps, pay } = ride({ x: who.x, z: who.z }, random, 0);
          people.splice(people.indexOf(who), 1);
          now = undefined;
          pause = 60;
          count++;
          changed = true;
          t.sound("gate", 0, mine);
          return t.begin({
            name: "A lift",
            from: "Stranger",
            brief: "You are a saint. It is not far, I promise.",
            at,
            pay,
            steps: [{ ...steps[1], text: "Bring the stranger to the marker" }],
          });
        }
      } else if (kind === "runaway") {
        if (!car || !cars.includes(car)) return end();
        now.at = { x: car.x, z: car.z };
        if (car.dead || car.hp <= 60) {
          car.driver = undefined;
          car.crew = 0;
          return done(180, "The stolen car is stopped.");
        }
        if (far(car, p) > 300) now.left = 0;
      } else if (kind === "spill") {
        if (far(at, p) < 6) {
          count++;
          changed = true;
          return end();
        }
      } else if (kind === "hurt" && (!who || !people.includes(who)))
        return end();
      if (now && now.left <= 0) end();
    },
  };
}
export type Happenings = ReturnType<typeof happenings>;
