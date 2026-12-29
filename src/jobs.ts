import { cap, keyed } from "./prefs";
import * as T from "three";
import { destinations } from "./downtown";
import { jobsKey, separate } from "./saves";
import { tuneBay } from "./downtown";
import { cab, fits, Shift, type Kind } from "./shifts";
import { shiftView } from "./shifts-view";
export const routes = [
  {
    name: "Grocery delivery",
    pay: 120,
    about: "Collect groceries and carry them to a customer.",
    stops: ["Orchard Grocer", "Harbor Apartments"],
    todo: [
      "Go to Orchard Grocer to collect the groceries.",
      "Bring the groceries to the door of Harbor Apartments.",
    ],
    done: ["Groceries collected"],
  },
  {
    name: "Record run",
    pay: 170,
    about: "Collect records and drop them off at two places.",
    stops: ["Cobalt Records", "Orchard Grocer", "Canal Parking"],
    todo: [
      "Go to Cobalt Records to collect two boxes of records.",
      "Drop the first box at Orchard Grocer.",
      "Drop the last box at Canal Parking.",
    ],
    done: ["Records collected", "First box delivered"],
  },
  {
    name: "Taxi • drive",
    pay: 240,
    about: "Take any car or bike, pick up a rider and drive them home.",
    stops: ["Canal Parking", "Harbor Apartments", "Cobalt Records"],
    todo: [
      "Drive to Canal Parking, where the shift starts.",
      "Drive to Harbor Apartments to pick up your rider.",
      "Drive your rider to Cobalt Records.",
    ],
    done: ["Shift started", "Your rider is in"],
    drive: true,
  },
] as const;
export const deeds = ["Harbor apartment", "Canal garage"];
export type Account = {
  cash: number;
  owned: boolean[];
  job: number;
  step: number;
};
const blank = () => ({ cash: 0, owned: [false, false], job: -1, step: 0 });
export function restore(raw: string | null): Account {
  try {
    const a = JSON.parse(raw ?? "null");
    if (
      a?.version === 1 &&
      Number.isSafeInteger(a.cash) &&
      a.cash >= 0 &&
      Array.isArray(a.owned) &&
      a.owned.length === 2 &&
      a.owned.every((v: unknown) => typeof v === "boolean") &&
      Number.isInteger(a.job) &&
      a.job >= -1 &&
      a.job < routes.length &&
      Number.isInteger(a.step) &&
      a.step >= 0 &&
      a.step < (routes[a.job]?.stops.length ?? 1)
    )
      return a;
  } catch {}
  return blank();
}
export function purchase(a: Account, i: number) {
  if (a.owned[i] !== false || a.cash < 120) return false;
  a.cash -= 120;
  a.owned[i] = true;
  return true;
}
type Player = {
  x: number;
  z: number;
  yaw?: number;
  vehicle?: number;
  time?: number;
};
export type Drive = {
  speed: number;
  impact: number;
  find: (models: number[], x: number, z: number) => Spot | undefined;
};
type Spot = { x: number; z: number };
const away = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
// What to do right now, and where. A driving job first leads to a vehicle.
export function guide(a: Account, p: Player, cars: Spot[] = [], touch = false) {
  const route = routes[a.job];
  if (!route) return;
  const [x, z] = destinations[route.stops[a.step]];
  let goal: Spot = { x, z },
    text: string = route.todo[a.step];
  if ("drive" in route && p.vehicle === undefined) {
    const near = cars.reduce<Spot | undefined>(
      (best, c) => (!best || away(c, p) < away(best, p) ? c : best),
      undefined,
    );
    text =
      "You need a vehicle. Walk up to a parked one and " +
      (touch ? "tap Drive." : "press E.");
    if (near) goal = near;
  }
  return {
    x: goal.x,
    z: goal.z,
    title: route.name + " · Step " + (a.step + 1) + " of " + route.stops.length,
    text,
    pay: route.pay + 25 * a.owned.filter(Boolean).length,
    distance: Math.round(away(goal, p)),
    // Clockwise from straight ahead.
    turn: Math.atan2(goal.x - p.x, p.z - goal.z) + (p.yaw ?? 0),
  };
}
// A column of light and a ring on the ground where the job continues.
export function beacon() {
  const root = new T.Group(),
    paint = (opacity: number) =>
      new T.MeshBasicMaterial({
        color: 0xff55ab,
        transparent: true,
        opacity,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    beam = new T.Mesh(
      new T.CylinderGeometry(0.55, 0.55, 60, 14, 1, true).translate(0, 30, 0),
      paint(0.28),
    ),
    ring = new T.Mesh(
      new T.RingGeometry(1.5, 1.9, 36).rotateX(-Math.PI / 2),
      paint(0.85),
    );
  ring.position.y = 0.2;
  root.add(beam, ring);
  root.visible = false;
  return {
    root,
    show(
      scene: T.Scene | undefined,
      at: Spot | undefined,
      t: number,
      // Only the ring, so that the light does not hide who is standing in it.
      low = false,
    ) {
      beam.visible = !low;
      root.visible = !!at && !!scene;
      if (!at || !scene) return;
      if (root.parent !== scene) scene.add(root);
      root.position.set(at.x, 0, at.z);
      ring.scale.setScalar(1 + 0.16 * Math.sin(t * 3));
    },
    dispose() {
      root.removeFromParent();
      for (const m of [beam, ring]) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
export function checkpoint(a: Account, p: Player) {
  const route = routes[a.job];
  if (!route) return;
  const name = route.stops[a.step],
    [x, z] = destinations[name],
    dx = x - p.x,
    dz = z - p.z,
    distance = Math.hypot(dx, dz);
  const drive = "drive" in route;
  if (distance > (drive ? 21 : 8) || (drive && p.vehicle === undefined)) {
    const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
      (8 + Math.round((Math.atan2(dx, -dz) * 4) / Math.PI)) % 8
    ];
    return {
      x,
      z,
      label:
        (drive ? "Drive • " : "") +
        name +
        " · " +
        Math.round(distance) +
        "m " +
        compass,
    };
  }
  if (++a.step < route.stops.length) return { reward: 0 };
  const reward = route.pay + 25 * a.owned.filter(Boolean).length;
  a.cash += reward;
  a.job = -1;
  a.step = 0;
  return { reward };
}
export function jobs(host: HTMLElement, touch = false) {
  const key = jobsKey;
  let a: Account = blank(),
    warning = "";
  try {
    separate();
    a = restore(localStorage.getItem(key));
  } catch {
    warning = " • session only";
  }
  const box = document.createElement("div"),
    toggle = document.createElement("button"),
    panel = document.createElement("div"),
    card = document.createElement("section");
  box.id = "jobs";
  box.hidden = panel.hidden = true;
  box.append(toggle, panel, card);
  card.hidden = true;
  host.append(box);
  const light = beacon(),
    people = shiftView();
  let shift: Shift | undefined,
    // Showing the way to the tune bay.
    bay = false,
    clock = 0;
  const hooks = {
    noise: (_event: string) => {},
    unlock: (_i: number) => {},
  };
  const records: Record<Kind, number> = { taxi: 0, courier: 0 };
  try {
    const r = JSON.parse(localStorage.getItem("wb-shifts") ?? "{}");
    for (const k of ["taxi", "courier"] as const)
      if (Number.isSafeInteger(r[k]) && r[k] > 0) records[k] = r[k];
  } catch {}
  const label = { taxi: "Taxi shift", courier: "Courier round" };
  // Ends a shift, with a line about how it went.
  function off(why: string) {
    const s = shift!;
    shift = undefined;
    const best = s.earned > records[s.kind];
    if (best) {
      records[s.kind] = s.earned;
      try {
        localStorage.setItem("wb-shifts", JSON.stringify(records));
      } catch {}
    }
    commit(
      why +
        label[s.kind] +
        " over · " +
        s.done +
        (s.kind === "taxi" ? " fares · " : " parcels · ") +
        s.earned +
        " cr" +
        (best ? " · New best" : ""),
      10,
    );
  }
  // A message that stays for a while, such as the pay for a finished job.
  let here: Spot = { x: 0, z: 0 },
    news = "",
    until = 0,
    last = "",
    pin: { x: number; z: number; color: string } | undefined;
  function commit(message = "", seconds = 4) {
    news = message;
    until = message ? performance.now() + seconds * 1000 : 0;
    pin = undefined;
    try {
      localStorage.setItem(key, JSON.stringify({ ...a, version: 1 }));
    } catch {
      warning = " • session only";
    }
    render();
  }
  function button(label: string, run: () => void, disabled = false) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = run;
    b.disabled = disabled;
    panel.append(b);
  }
  function render() {
    panel.textContent = "City jobs · " + a.cash + " cr" + warning;
    const line = (text: string) => {
      const p = document.createElement("p");
      p.textContent = text;
      panel.append(p);
    };
    const active = routes[a.job];
    if (shift) {
      line(
        shift.kind === "taxi"
          ? "Every fare on time brings the next one. Smooth driving earns a tip."
          : "Every parcel adds time. The round ends when the clock does.",
      );
      button("End the " + label[shift.kind].toLowerCase(), () => off(""));
      return;
    }
    line(
      active
        ? "Follow the arrow and the pink light to the next stop."
        : "Pick a job. An arrow and a pink light then show where to go, and each step says what to do.",
    );
    if (active) {
      button("Cancel " + active.name, () => {
        a.job = -1;
        a.step = 0;
        commit();
      });
    } else
      routes.forEach((r, i) => {
        button(r.name + " +" + r.pay, () => {
          a.job = i;
          panel.hidden = true;
          commit();
        });
        line(r.about);
      });
    if (!active) {
      for (const kind of ["taxi", "courier"] as const) {
        button(
          label[kind] +
            (records[kind] ? " · best " + records[kind] + " cr" : ""),
          () => {
            shift = new Shift(kind, here);
            bay = false;
            panel.hidden = true;
            commit(label[kind] + " started");
          },
        );
        line(
          kind === "taxi"
            ? "Drive a City cab. One fare after the other, for as long as you are on time."
            : "Ride a motorcycle past the doors. The parcels fly on their own.",
        );
      }
      button("Show the tune bay", () => {
        bay = true;
        panel.hidden = true;
        commit();
      });
      line("Paint, underglow and hydraulics for any car, at Canal Parking.");
    }
    panel.append("Rent +25 cr per deed per job");
    deeds.forEach((name, i) =>
      button(
        (a.owned[i] ? "Owned · " : "Buy · ") +
          name +
          (a.owned[i] ? "" : " 120 cr"),
        () => {
          if (purchase(a, i)) commit();
        },
        a.owned[i] || a.cash < 120,
      ),
    );
  }
  // One frame of a shift.
  function work(p: Player, dt: number, t: number, drive: Drive) {
    const s = shift!,
      at = s.goal;
    switch (s.step(dt, { ...p, speed: drive.speed, impact: drive.impact })) {
      case "in":
        hooks.noise("gate");
        return commit("Your rider is in");
      case "bump":
        hooks.noise("lost");
        return commit(s.tip ? "Careful! Less tip" : "No more tip");
      case "paid":
        a.cash += s.pay;
        people.dropped(at, t);
        hooks.noise("pickup");
        if (s.done >= 5) hooks.unlock(31);
        return commit("Paid " + s.pay + " cr · Next rider is waiting", 6);
      case "dropped":
        a.cash += s.pay;
        people.thrown(p, at, t);
        hooks.noise("pickup");
        return commit("Delivered · +" + s.pay + " cr", 3);
      case "late":
        hooks.noise("lost");
        return off("Your rider got out. ");
      case "out":
        hooks.noise("lost");
        return off("Time is up. ");
    }
  }
  toggle.onclick = () => {
    render();
    panel.hidden = !panel.hidden;
    if (!panel.hidden) document.exitPointerLock?.();
  };
  render();
  // The card for a shift or the way to the tune bay.
  function errand(p: Player, find: Drive["find"]) {
    if (!shift && !bay) return;
    let goal: Spot = { x: tuneBay.x, z: tuneBay.z + tuneBay.v },
      title = "Tune bay",
      text =
        p.vehicle === undefined
          ? "Take a car along. " +
            (touch ? "Tap Drive" : "Press " + cap("E")) +
            " next to one."
          : "Drive into Canal Parking and stop in the lit frame.",
      extra = "";
    if (shift) {
      const ready = fits(shift.kind, p.vehicle);
      goal =
        (!ready && find(shift.kind === "taxi" ? [cab] : [2, 3], p.x, p.z)) ||
        shift.goal;
      title =
        label[shift.kind] +
        " · " +
        shift.done +
        " done · " +
        shift.earned +
        " cr";
      text = shift.text(p, touch);
      if (shift.left !== undefined)
        extra = " · " + Math.ceil(shift.left) + " s left";
    }
    return {
      ...goal,
      title,
      text,
      extra,
      pay: 0,
      distance: Math.round(away(goal, p)),
      turn: Math.atan2(goal.x - p.x, p.z - goal.z) + (p.yaw ?? 0),
    };
  }
  function draw(p: Player, cars: Spot[], find: Drive["find"]) {
    const now: (ReturnType<typeof guide> & { extra?: string }) | undefined =
        errand(p, find) ?? guide(a, p, cars, touch),
      fresh = performance.now() < until;
    card.hidden = !panel.hidden || (!now && !fresh);
    if (card.hidden) return now;
    const key = [
      news,
      fresh,
      now?.title,
      now?.text,
      now?.distance,
      now?.extra,
    ].join();
    if (key !== last) {
      last = key;
      card.replaceChildren();
      const add = (tag: string, text: string) => {
        const e = document.createElement(tag);
        e.textContent = text;
        card.append(e);
        return e;
      };
      if (fresh) add("em", news);
      if (now) {
        add("b", now.title);
        add("span", now.text);
        const way = add("p", "");
        const arrow = document.createElement("i");
        arrow.textContent = "➤";
        way.append(
          arrow,
          now.distance + " m" + (now.extra ?? " · pays " + now.pay + " cr"),
        );
      }
    }
    const arrow = card.querySelector("i");
    if (arrow && now)
      arrow.style.transform = "rotate(" + (now.turn - Math.PI / 2) + "rad)";
    return now;
  }
  return {
    get cash() {
      return a.cash;
    },
    // Money from and for everything else in the city.
    pay(amount: number) {
      if (!Number.isSafeInteger(amount) || a.cash + amount < 0) return false;
      a.cash += amount;
      commit(news, Math.max(0, until - performance.now()) / 1000);
      return true;
    },
    toggle,
    box,
    panel,
    hooks,
    get shift() {
      return shift;
    },
    get pins() {
      return pin ? [pin] : [];
    },
    // Called every frame. Cars are the parked ones nearby.
    update(
      active: boolean,
      p: Player,
      cars: Spot[] = [],
      scene?: T.Scene,
      drive: Drive = { speed: 0, impact: 0, find: () => undefined },
    ) {
      const t = p.time ?? 0,
        dt = Math.max(0, Math.min(0.25, t - clock));
      clock = t;
      here = p;
      box.hidden = !active;
      if (!active) {
        panel.hidden = true;
        light.show(undefined, undefined, 0);
        people.update(undefined, shift, p, t);
        return;
      }
      const before = routes[a.job],
        step = a.step;
      const target = checkpoint(a, p);
      if (target && "reward" in target)
        if (target.reward)
          commit(
            "Job done · +" +
              target.reward +
              " cr · You have " +
              a.cash +
              " cr. " +
              (touch ? "Tap Jobs" : "Press " + cap("J")) +
              " for another.",
            9,
          );
        else commit(before.done[step]);
      if (bay && Math.hypot(p.x - tuneBay.x, p.z - tuneBay.z) < 8) bay = false;
      if (shift) work(p, dt, t, drive);
      people.update(scene, shift, p, t);
      const now = draw(p, cars, drive.find);
      pin = now && { x: now.x, z: now.z, color: "#ff55ab" };
      const waits =
        shift?.kind === "taxi" &&
        shift.phase === "seek" &&
        now?.x === shift.goal.x &&
        now.distance < 45;
      light.show(scene, now, performance.now() / 1000, waits);
      const title = (touch ? "" : keyed("J · ")) + "Jobs";
      if (toggle.textContent !== title) toggle.textContent = title;
    },
    dispose() {
      light.dispose();
      people.dispose();
      box.remove();
    },
  };
}
