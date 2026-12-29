// What the player owns: homes, garages that keep cars, and three firms that
// earn while the game runs. Everything is paid with the credits of the game.
import type { Caper } from "./capers";
import type { Spot } from "./crosstown";
import { models } from "./driving";
import { firms, ride } from "./firms";
import type { Car, Person } from "./heat";
import { tidy, type Mods } from "./mods";
import { club, counters, villa, works } from "./rooms";

type Id = "loft" | "flat" | "villa" | "lockup" | "cabs" | "yard" | "club";
export type Holding = {
  id: Id;
  kind: "home" | "garage" | "firm";
  name: string;
  price: number;
  at: Spot;
  line: string;
};
export const holdings: Holding[] = [
  {
    id: "loft",
    kind: "home",
    name: "Dock loft",
    price: 1200,
    at: { x: -488.5, z: -188.5 },
    line: "A room with a view of cranes.",
  },
  {
    id: "flat",
    kind: "home",
    name: "Hillside flat",
    price: 1800,
    at: { x: 111.5, z: -388.5 },
    line: "Quiet neighbours, mostly.",
  },
  {
    id: "villa",
    kind: "home",
    name: "Villa Ondine",
    price: 9000,
    at: villa.door,
    line: "A pool, a garden, and a garage for two cars.",
  },
  {
    id: "lockup",
    kind: "garage",
    name: "Lantern Lock-up",
    price: 1500,
    at: works.lockup,
    line: "Four places. A car parked in here is yours for good.",
  },
  {
    id: "cabs",
    kind: "firm",
    name: firms.cabs.name,
    price: 3000,
    at: works.cabs,
    line: firms.cabs.line,
  },
  {
    id: "yard",
    kind: "firm",
    name: firms.yard.name,
    price: 4500,
    at: works.yard,
    line: firms.yard.line,
  },
  {
    id: "club",
    kind: "firm",
    name: firms.club.name,
    price: 8000,
    at: club.desk,
    line: firms.club.line,
  },
];
const ids = ["cabs", "yard", "club"] as const;
export type FirmId = (typeof ids)[number];
// Minutes of income that a firm keeps in its till.
export const keeps = 10;
export const rate = (id: FirmId, done: number) =>
  firms[id].rate * (1 + done * 0.5);
// Places for cars: four in the lock-up, two at the villa.
export const bays: { at: Spot; of: Id }[] = [
  ...works.bays.map((at) => ({ at, of: "lockup" as const })),
  ...villa.bays.map((at) => ({ at, of: "villa" as const })),
];
// What the yard pays for a car in good shape, by model.
const worth = [160, 100, 90, 70, 0, 150, 240, 50, 200];
const wanted = 4,
  bonus = 600;
type Kept = { model: number; paint?: number; mods?: Mods };
export type EstateSave = {
  owned: string[];
  // Finished jobs and money of each firm.
  done: number[];
  till: number[];
  cars: (Kept | null)[];
  home: string;
  // Which list of wanted cars it is, and what was delivered from it.
  list: number;
  got: number[];
  // Most rides in one shift.
  rides: number;
};
type World = {
  p: Spot & { y: number; cash: number };
  cars: Car[];
  people: Person[];
  few: boolean;
  dark: () => number;
  random: () => number;
  car: () => Car | undefined;
  // Nothing else may start now, and whether somebody is looking for the player.
  busy: () => boolean;
  stars: () => number;
  make: (o: Partial<Car> & Spot) => Car;
  person: (role: "civil", x: number, z: number, o?: Partial<Person>) => Person;
  gone: (c: Car) => void;
  begin: (c: Caper, firm: number, shift?: boolean) => void;
  say: (text: string, seconds?: number) => void;
  sound: (name: string, gun?: number, at?: Spot) => void;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const whole = (n: unknown, most: number) =>
  Number.isFinite(n) ? Math.max(0, Math.min(most, Math.floor(n as number))) : 0;
export const wishes = (list: number) => {
  // Three different models, a new mix every time.
  const all = [6, 1, 0, 3, 8, 2, 5, 7],
    step = 1 + (list % 3);
  return [0, 1, 2].map((i) => all[(list * 5 + i * step) % all.length]);
};

export function estate(t: World, saved?: Partial<EstateSave>) {
  const { p, cars, people } = t,
    owned = new Set<Id>(
      holdings.map((h) => h.id).filter((id) => saved?.owned?.includes(id)),
    ),
    done = ids.map((id, i) => whole(saved?.done?.[i], firms[id].jobs.length)),
    most = (i: number) => rate(ids[i], done[i]) * keeps * 60,
    till = ids.map((_, i) => {
      const n = saved?.till?.[i];
      return Number.isFinite(n) ? Math.max(0, Math.min(most(i), n!)) : 0;
    }),
    kept: (Kept | undefined)[] = bays.map((_, i) => {
      const c = saved?.cars?.[i];
      return c && models[c.model] && c.model !== 4
        ? {
            model: c.model,
            paint: Number.isInteger(c.paint) ? c.paint : undefined,
            mods: tidy(c.mods),
          }
        : undefined;
    }),
    live: (Car | undefined)[] = bays.map(() => undefined),
    // Cars that belong to the works yard: cabs on the rank, two on show.
    stock: (Partial<Car> & Spot)[] = [
      ...works.rank.map((q) => ({ ...q, model: 7, yaw: Math.PI / 2 })),
      ...works.show.map((q, i) => ({ ...q, yaw: 0.5 - i * 0.9 })),
    ],
    parked: (Car | undefined)[] = stock.map(() => undefined),
    shown = new WeakSet<Car>();
  let home = holdings.find(
      (h) => h.id === saved?.home && h.kind === "home" && owned.has(h.id),
    ),
    list = whole(saved?.list, 1e6),
    got = new Set((saved?.got ?? []).filter((m) => wishes(list).includes(m))),
    rides = whole(saved?.rides, 1e6),
    changed = false,
    spent = 0;
  const near = (r = 2.6) =>
      t.car() || p.y > 1 || p.y < -0.5
        ? undefined
        : holdings.find((h) => far(h.at, p) < r),
    // The number of the firm whose desk the player stands at.
    desk = () => {
      const h = near();
      return h && owned.has(h.id) ? ids.indexOf(h.id as FirmId) : -1;
    };
  function collect(i: number) {
    const n = Math.floor(till[i]);
    if (n < 1) return;
    till[i] -= n;
    p.cash += n;
    changed = true;
    t.sound("pickup");
    t.say("+" + n + " credits from " + firms[ids[i]].name + ".", 3);
  }
  const wary = () => {
    if (!t.stars()) return false;
    t.say("Lose the police first.", 3);
    return true;
  };
  function work(i: number) {
    const c = firms[ids[i]].jobs[done[i]];
    if (c && !wary()) t.begin(c, i);
  }
  function shift() {
    if (wary()) return;
    const first = ride(works.rank[1], t.random, 0);
    t.begin(
      {
        name: "A shift in the cab",
        from: "Odile",
        brief: "Every ride pays a little more. Stop whenever you like.",
        at: works.cabs,
        pay: first.pay,
        steps: [{ text: "Take one of the cabs", model: 7 }, ...first.steps],
      },
      0,
      true,
    );
  }
  // The lines of the panel at the desk of a firm.
  function rows() {
    const i = desk();
    if (i < 0 || t.busy()) return;
    const id = ids[i],
      f = firms[id],
      next = f.jobs[done[i]];
    return [
      {
        name: "Collect",
        note: Math.floor(till[i]) + " / " + Math.round(most(i)),
        on: till[i] >= 1,
        line: "The firm earns while you play, up to ten minutes at a time.",
        run: () => collect(i),
      },
      next
        ? {
            name: next.name,
            note: "Job · " + next.pay,
            on: false,
            line: next.brief,
            run: () => work(i),
          }
        : {
            name: "All jobs done",
            note: "Best income",
            on: true,
            line: "Nothing left to fix here.",
            run: () => {},
          },
      ...(id === "cabs"
        ? [
            {
              name: "Drive a shift",
              note: rides ? "Best: " + rides : "Rides",
              on: false,
              line: "Passengers all over town, one after the other.",
              run: shift,
            },
          ]
        : []),
      ...(id === "yard"
        ? wishes(list).map((m) => ({
            name: models[m].name,
            note: got.has(m) ? "Sold" : "Up to " + worth[m] * wanted,
            on: got.has(m),
            line: "Park it in the yard and sell it there.",
            run: () =>
              t.say(
                got.has(m)
                  ? "That one is sold already."
                  : "Find one anywhere in the city and drive it into the yard.",
                4,
              ),
          }))
        : []),
    ];
  }
  function action(): { label: string; run: () => void } | undefined {
    if (t.busy()) return;
    if (t.car()) return;
    const c =
      owned.has("yard") && far(p, works.stand) < 2.4
        ? cars.find(
            (c) =>
              empty(c, true) &&
              worth[c.model] &&
              far(c, works.sale) < 6 &&
              Math.abs(c.v.speed) < 1,
          )
        : undefined;
    if (c) {
      const wish = wishes(list).includes(c.model) && !got.has(c.model),
        pay =
          Math.round(
            (worth[c.model] *
              (wish ? wanted : 1) *
              Math.max(0.3, Math.min(1, c.hp / 220))) /
              5,
          ) * 5;
      return {
        label: "Sell the " + models[c.model].name + " · " + pay,
        run() {
          if (shown.has(c))
            return t.say("Marlow: That is one of ours already.", 3);
          if (wary()) return;
          t.gone(c);
          p.cash += pay;
          changed = true;
          t.sound("perk");
          if (!wish) return t.say("Sold for " + pay + " credits.", 3);
          got.add(c.model);
          if (got.size < 3)
            return t.say(
              "Just what they wanted. " + (3 - got.size) + " more on the list.",
              4,
            );
          p.cash += bonus;
          list++;
          got = new Set();
          t.sound("win");
          t.say("The list is complete: +" + bonus + ". A new one is up.", 5);
        },
      };
    }
    const h = near();
    if (!h) return;
    if (!owned.has(h.id))
      return {
        label: "Buy " + h.name + " · " + h.price.toLocaleString("en-US"),
        run() {
          if (p.cash < h.price)
            return t.say(
              h.line + " It costs " + h.price.toLocaleString("en-US") + ".",
              4,
            );
          p.cash -= h.price;
          spent += h.price;
          owned.add(h.id);
          if (h.kind === "home") home = h;
          changed = true;
          t.sound("win");
          t.say(h.name + " is yours. " + h.line, 6);
        },
      };
    const i = ids.indexOf(h.id as FirmId);
    if (i < 0) return;
    if (till[i] >= 1)
      return {
        label: "Collect " + Math.floor(till[i]) + " credits",
        run: () => collect(i),
      };
    const next = firms[ids[i]].jobs[done[i]];
    if (next) return { label: "Start “" + next.name + "”", run: () => work(i) };
    if (!i) return { label: "Drive a shift", run: shift };
  }

  // --- cars that wait for the player ---
  const empty = (c: Car, any = false) =>
    c.kind === "car" &&
    !c.van &&
    !c.livery &&
    !c.dead &&
    !c.driver &&
    !c.crew &&
    !c.tag &&
    (any || !shown.has(c));
  function garage() {
    bays.forEach(({ at, of }, i) => {
      if (!owned.has(of)) return;
      const d = far(at, p),
        c = live[i];
      if (c) {
        if (d > 200 && !c.dead && !cars.includes(c)) {
          // Put away with everything else that is far from here.
          live[i] = undefined;
        } else if (c.dead || !cars.includes(c) || far(c, at) > 5) {
          // Driven out or lost, unless it was only put away.
          live[i] = kept[i] = undefined;
          changed = true;
        } else if (d > 240 && c !== t.car()) {
          t.gone(c);
          live[i] = undefined;
        } else Object.assign(kept[i]!, { paint: c.paint, mods: c.mods });
        return;
      }
      if (kept[i]) {
        if (d < 130 && !cars.some((c) => far(c, at) < 3.4))
          live[i] = t.make({ ...at, yaw: 0, ...kept[i] });
        return;
      }
      if (d > 30) return;
      const one = cars.find(
        (c) =>
          empty(c) &&
          c !== t.car() &&
          far(c, at) < 2.6 &&
          Math.abs(c.v.speed) < 0.3 &&
          !live.includes(c),
      );
      if (!one) return;
      live[i] = one;
      kept[i] = { model: one.model, paint: one.paint, mods: one.mods };
      changed = true;
      t.sound("gate", 0, at);
      t.say("Parked. The " + models[one.model].name + " stays here.", 4);
    });
    stock.forEach((q, i) => {
      const d = far(q, p),
        c = parked[i];
      if (!c && d < 140) {
        if (!cars.some((c) => far(c, q) < 4))
          shown.add((parked[i] = t.make({ ...q })));
      } else if (c && d > 240) {
        if (c !== t.car() && far(c, q) < 6) t.gone(c);
        parked[i] = undefined;
      }
    });
  }
  // --- people who work and dance here ---
  const clerks: (Spot & { yaw: number })[] = [
    { x: counters.arms.x, z: 177.6, yaw: 0 },
    { x: 58, z: 177.4, yaw: 0 },
    { x: counters.noodles.x - 2, z: 176.6, yaw: 0 },
    { x: counters.noodles.x + 3, z: 176.6, yaw: 0 },
    { x: -133, z: 246, yaw: Math.PI / 2 },
    { x: -133, z: 251, yaw: Math.PI / 2 },
    { x: -155, z: 264.4, yaw: 0 },
    { x: -136, z: 266.4, yaw: 0 },
    { x: 278.4, z: 122, yaw: Math.PI / 2 },
    { x: 278, z: 179, yaw: 0 },
  ];
  const staff: (Person | undefined)[] = clerks.map(() => undefined);
  function folk() {
    clerks.forEach((q, i) => {
      const d = far(q, p),
        one = staff[i];
      if (one && (d > 70 || !people.includes(one))) {
        if (people.includes(one)) people.splice(people.indexOf(one), 1);
        staff[i] = undefined;
      } else if (!one && d < 45)
        staff[i] = t.person("civil", q.x, q.z, {
          yaw: q.yaw,
          tag: "clerk",
          calm: true,
          act: i === 6 ? "dance" : undefined,
        });
    });
    const { floor } = club,
      d = far(floor, p),
      guests = people.filter((q) => q.tag === "guest");
    if (d > 75) {
      for (const q of guests) people.splice(people.indexOf(q), 1);
    } else if (
      d < 50 &&
      // Nights are busier than days.
      guests.length < (t.few ? 3 : t.dark() > 0.5 ? 12 : 6) &&
      // Nobody comes back while it is loud in here.
      !people.some((q) => q.state === "fight" && far(q, floor) < 30)
    ) {
      const n = guests.length;
      t.person(
        "civil",
        floor.x + ((n % 4) - 1.5) * 3.2 + t.random() - 0.5,
        floor.z + (Math.floor(n / 4) - 1) * 3.6 + t.random() - 0.5,
        { tag: "guest", act: "dance" },
      );
    }
  }
  let pause = 0;
  return {
    owned,
    done,
    till,
    kept,
    // Whether a spot lies in a garage of the player.
    inside: (q: Spot) =>
      bays.some(({ at, of }) => owned.has(of) && far(at, q) < 2.8),
    rows,
    action,
    wear: () => {
      const h = near(3);
      return !!h && h.kind === "home" && owned.has(h.id);
    },
    rest() {
      const h = near(3);
      if (h?.kind === "home" && owned.has(h.id)) home = h;
      changed = true;
    },
    get home() {
      return home;
    },
    // Takes a car out of a garage and brings it along.
    fetch(): Kept | undefined {
      const i = kept.findIndex(
        (c, i) => c && !live[i] && owned.has(bays[i].of),
      );
      if (i < 0) return;
      const c = kept[i];
      kept[i] = undefined;
      changed = true;
      return c;
    },
    get spent() {
      return spent;
    },
    get wants() {
      return wishes(list).filter((m) => !got.has(m));
    },
    get rides() {
      return rides;
    },
    record(n: number) {
      if (n > rides) {
        rides = n;
        changed = true;
      }
    },
    // A job of a firm is done.
    finish(i: number) {
      done[i] = Math.min(firms[ids[i]].jobs.length, done[i] + 1);
      changed = true;
    },
    step(dt: number) {
      ids.forEach((id, i) => {
        if (owned.has(id))
          till[i] = Math.min(most(i), till[i] + rate(id, done[i]) * dt);
      });
      if ((pause -= dt) > 0) return;
      pause = 0.3;
      garage();
      folk();
    },
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    save(): EstateSave {
      return {
        owned: holdings.map((h) => h.id).filter((id) => owned.has(id)),
        done: [...done],
        till: till.map(Math.floor),
        cars: kept.map((c) => (c ? { ...c } : null)),
        home: home?.id ?? "",
        list,
        got: [...got],
        rides,
      };
    },
  };
}
export type Estate = ReturnType<typeof estate>;
