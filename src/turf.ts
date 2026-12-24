// Who owns which district. The player takes one in three waves, earns from it
// and defends it when somebody wants it back.
import { gangs, named, ours } from "./gangs";
import type { Spot } from "./crosstown";
import { contacts, corners, districtAt, districts } from "./hoods";
import type { Town } from "./gang-life";
import type { Person } from "./heat";

// Members to knock out before it is war, credits a second and the most that a
// ring holds, seconds to answer a call.
export const spark = 4,
  yieldRate = 1,
  full = 600,
  answer = 150;
export type War = {
  i: number;
  foe: number;
  hold: boolean;
  wave: number;
  waves: number;
  // Still to come in this wave, and the pause before it.
  left: number;
  rest: number;
  away: number;
};
export type Call = { i: number; foe: number; left: number };
export type TurfSave = { owner: number[]; till: number[] };
type Extra = {
  war?: boolean;
  // Where and when a fighter last made progress.
  mark?: Spot & { t: number };
  // When this fighter last had the player in sight.
  saw?: number;
};
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

export function turf(
  t: Town & {
    pay: (n: number) => void;
    earn: (respect: number) => void;
    heal: (n: number) => void;
    banner: (title: string, line: string, bad?: boolean) => void;
    sour: (gang: number, n: number) => void;
    calm: () => void;
    // How many fight beside the player.
    friends: () => number;
  },
  saved?: Partial<TurfSave>,
) {
  const { p, people, few, random } = t,
    owner = districts.map((_, i) => {
      const o = saved?.owner?.[i];
      return Number.isInteger(o) && o! >= 0 && o! <= ours ? o! : i;
    }),
    till = districts.map((_, i) => {
      const n = saved?.till?.[i];
      return Number.isFinite(n) ? Math.max(0, Math.min(full, n!)) : 0;
    });
  let war: War | undefined,
    call: Call | undefined,
    grudge = { i: -1, n: 0, until: 0 },
    next = 260 + random() * 160,
    tick = 0,
    changed = false;
  const mine = () => owner.filter((o) => o === ours).length,
    fighters = () =>
      people.filter((q) => (q as Extra).war && q.state !== "down"),
    head = (q: Spot & { y: number }) => ({ x: q.x, y: q.y + 1.4, z: q.z });
  // Metres between the player and a district.
  function outside(i: number) {
    const d = districts[i];
    return Math.hypot(
      Math.max(0, d.x0 - p.x, p.x - d.x1),
      Math.max(0, d.z0 - p.z, p.z - d.z1),
    );
  }
  // Somewhere in the district that is out of view, or at least not close.
  function entry(i: number): Spot & { y: number } {
    const all = corners
        .filter((c) => c.gang === i)
        .concat({ ...contacts[i], gang: i, n: 1 })
        .map((c) => {
          const y = t.ground(c.x, c.z, 9),
            d = far(c, p);
          return {
            x: c.x,
            y,
            z: c.z,
            // Close is bad, far is a long walk, in plain sight is worst.
            cost:
              Math.max(0, 26 - d) * 9 +
              Math.max(0, d - 70) +
              (d < 90 && t.sight(head({ x: c.x, y, z: c.z }), t.chest())
                ? 60
                : 0) +
              random() * 25,
          };
        }),
      { x, y, z } = all.reduce((a, b) => (b.cost < a.cost ? b : a));
    return { x, y, z };
  }
  function enlist(q: Person) {
    Object.assign(q, { war: true, mad: 99, state: "fight" });
    (q as Extra).mark = { x: q.x, z: q.z, t: t.time() };
  }
  function start(i: number, foe: number, hold: boolean) {
    call = undefined;
    grudge = { i: -1, n: 0, until: 0 };
    t.calm();
    war = {
      i,
      foe,
      hold,
      wave: 0,
      waves: hold ? 2 : 3,
      left: 0,
      rest: 3,
      away: 0,
    };
    // Whoever stands around joins in.
    for (const q of people)
      if (q.gang === foe && q.state !== "down" && far(q, p) < 60) enlist(q);
    t.banner(
      (hold ? "Defend " : "War for ") + districts[i].name,
      hold
        ? named(foe, true) + " want it. Survive two waves."
        : "Survive three waves of " + named(foe) + " and it is yours.",
    );
    t.sound("horde");
  }
  function finish(won: boolean, why = "") {
    const { i, foe, hold } = war!;
    war = undefined;
    changed = true;
    // The others give up and walk away.
    for (const q of people)
      if ((q as Extra).war && q.state !== "down")
        Object.assign(q, {
          war: false,
          mad: 0,
          raid: true,
          corner: undefined,
          age: 30,
        });
    next = Math.max(next, 300 + random() * 180);
    if (won) {
      const pay = hold ? 350 : 600;
      if (!hold) {
        owner[i] = ours;
        till[i] = 0;
        t.sour(foe, 20);
      }
      t.pay(pay);
      t.earn(hold ? 8 : 15);
      t.sound("win");
      t.banner(
        districts[i].name + (hold ? " is safe" : " is yours"),
        "+" +
          pay +
          " credits" +
          (hold ? "" : " · Collect your share at the ring"),
      );
    } else {
      if (hold) owner[i] = foe;
      t.sound("lost");
      t.banner(
        hold
          ? districts[i].name + " is lost"
          : "They hold " + districts[i].name,
        why,
        true,
      );
    }
  }
  function fight(dt: number) {
    const w = war!,
      list = fighters();
    // Leaving means giving up, after a warning.
    if (outside(w.i) > 45 || p.y > 40) {
      const was = w.away;
      w.away += dt;
      if (!was) t.say("Go back to " + districts[w.i].name + "!", 4);
      if (w.away > 14) return finish(false, "You left the fight.");
    } else w.away = 0;
    for (const q of list) {
      q.mad = 99;
      // Whoever is stuck behind a wall comes from somewhere else.
      const e = q as Extra,
        now = t.time();
      if (q.aim > 0.5) e.saw = now;
      if (!e.mark || far(e.mark, q) > 5 || q.aim > 0.5)
        e.mark = { x: q.x, z: q.z, t: now };
      if (
        (now - e.mark.t > 7 || now - (e.saw ??= now) > 45) &&
        far(q, p) > 9 &&
        !t.sight(head(q), t.chest())
      ) {
        Object.assign(q, entry(w.i));
        e.mark = { x: q.x, z: q.z, t: now };
        e.saw = now;
      }
    }
    if (w.rest > 0) {
      if ((w.rest -= dt) > 0) return;
      w.wave++;
      // Whoever brings friends meets more of them.
      w.left = Math.max(1, (few ? 2 : 3) + w.wave + t.friends() - list.length);
      t.sound("go");
      if (w.wave > 1)
        t.say(
          w.wave === w.waves ? "The last wave!" : "Here comes the next wave.",
          3,
        );
    }
    if (w.left) {
      if ((tick -= dt) > 0) return;
      tick = 0.7;
      const at = entry(w.i),
        a = random() * 6.28;
      enlist(
        t.person("gang", at.x + Math.cos(a) * 1.5, at.z + Math.sin(a) * 1.5, {
          gang: w.foe,
          y: at.y,
        }),
      );
      w.left--;
    } else if (!list.length) {
      if (w.wave >= w.waves) return finish(true);
      w.rest = 6;
      t.heal(35);
      t.say("Wave " + w.wave + " beaten. Catch your breath.", 4);
    }
  }
  return {
    owner,
    till,
    start,
    get war() {
      return war;
    },
    get call() {
      return call;
    },
    get mine() {
      return mine();
    },
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
    // The player knocked out a member.
    struck(q: Person) {
      const i = districtAt(q.x, q.z);
      if (war || t.busy() || i < 0 || q.gang !== owner[i] || q.gang === ours)
        return;
      const now = t.time();
      if (grudge.i !== i || now > grudge.until) grudge = { i, n: 0, until: 0 };
      grudge.n++;
      grudge.until = now + 75;
      const more = spark - grudge.n;
      if (more <= 0) start(i, q.gang, false);
      else
        t.say(
          more +
            " more and it is war for " +
            districts[i].name +
            (more === spark - 1 ? ". Walk away, or finish it." : "."),
          4,
        );
    },
    // Takes the money from a ring.
    collect(i: number) {
      const n = Math.floor(till[i]);
      till[i] = 0;
      changed = true;
      return n;
    },
    // The player was knocked out or arrested.
    fell() {
      if (war) finish(false, "They got you.");
    },
    // What to do now, and where.
    get order(): { text: string; at?: Spot; left?: number } | undefined {
      if (war) {
        const w = war,
          list = fighters();
        if (outside(w.i) > 0)
          return { text: "Fight in " + districts[w.i].name, at: contacts[w.i] };
        const q = list.length
          ? list.reduce((a, b) => (far(b, p) < far(a, p) ? b : a))
          : undefined;
        return {
          text:
            w.rest > 0
              ? "Wave " + (w.wave + 1) + " of " + w.waves + " is on its way"
              : `Wave ${w.wave} of ${w.waves} · ${list.length + w.left} left`,
          at: q && { x: q.x, z: q.z },
        };
      }
      if (call)
        return {
          text: "Defend " + districts[call.i].name,
          at: contacts[call.i],
          left: call.left,
        };
    },
    // Soon, for tests and pictures.
    provoke() {
      next = 0;
    },
    save: (): TurfSave => ({ owner: [...owner], till: till.map(Math.floor) }),
    step(dt: number) {
      owner.forEach((o, i) => {
        if (o === ours) till[i] = Math.min(full, till[i] + dt * yieldRate);
      });
      if (war) return fight(dt);
      if (t.busy()) return;
      if (call) {
        if (!outside(call.i)) return start(call.i, call.foe, true);
        if ((call.left -= dt) > 0) return;
        owner[call.i] = call.foe;
        t.banner(
          districts[call.i].name + " is lost",
          named(call.foe, true) + " took it while you were away.",
          true,
        );
        t.sound("lost");
        changed = true;
        call = undefined;
        next = 300 + random() * 180;
        return;
      }
      if (!mine() || (next -= dt) > 0) return;
      const list = owner.flatMap((o, i) => (o === ours ? [i] : [])),
        i = list[Math.floor(random() * list.length)],
        // The old owners, or a rival that wants more.
        foe = random() < 0.65 ? i : gangs[i].rival;
      call = { i, foe, left: answer };
      next = 300;
      t.sound("call");
      t.banner(
        districts[i].name + " is under attack",
        named(foe, true) + " are on their way. Get there in time.",
        true,
      );
    },
  };
}
export type Turf = ReturnType<typeof turf>;
