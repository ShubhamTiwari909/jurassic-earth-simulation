import * as T from "three";
import { destinations } from "./downtown";
import { jobsKey, separate } from "./saves";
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
type Player = { x: number; z: number; yaw?: number; vehicle?: number };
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
    show(scene: T.Scene | undefined, at: Spot | undefined, t: number) {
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
  const light = beacon();
  // A message that stays for a while, such as the pay for a finished job.
  let news = "",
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
  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) document.exitPointerLock?.();
  };
  render();
  function draw(p: Player, cars: Spot[]) {
    const now = guide(a, p, cars, touch),
      fresh = performance.now() < until;
    card.hidden = !panel.hidden || (!now && !fresh);
    if (card.hidden) return now;
    const key = [news, fresh, now?.title, now?.text, now?.distance].join();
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
        way.append(arrow, now.distance + " m · pays " + now.pay + " cr");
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
    get pins() {
      return pin ? [pin] : [];
    },
    // Called every frame. Cars are the parked ones nearby.
    update(active: boolean, p: Player, cars: Spot[] = [], scene?: T.Scene) {
      box.hidden = !active;
      if (!active) {
        panel.hidden = true;
        light.show(undefined, undefined, 0);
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
              (touch ? "Tap Jobs" : "Press J") +
              " for another.",
            9,
          );
        else commit(before.done[step]);
      const now = draw(p, cars);
      pin = now && { x: now.x, z: now.z, color: "#ff55ab" };
      light.show(scene, now, performance.now() / 1000);
      const title = (touch ? "" : "J · ") + "Jobs";
      if (toggle.textContent !== title) toggle.textContent = title;
    },
    dispose() {
      light.dispose();
      box.remove();
    },
  };
}
