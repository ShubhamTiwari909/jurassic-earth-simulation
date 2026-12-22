import { destinations } from "./downtown";
export const routes = [
  {
    name: "Grocery delivery",
    pay: 120,
    stops: ["Orchard Grocer", "Harbor Apartments"],
  },
  {
    name: "Record run",
    pay: 170,
    stops: ["Cobalt Records", "Orchard Grocer", "Canal Parking"],
  },
  {
    name: "Taxi • drive",
    pay: 240,
    stops: ["Canal Parking", "Harbor Apartments", "Cobalt Records"],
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
type Player = { x: number; z: number; vehicle?: number };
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
export function jobs(host: HTMLElement) {
  const key = "wb-career";
  let a: Account = blank(),
    warning = "";
  try {
    a = restore(localStorage.getItem(key));
  } catch {
    warning = " • session only";
  }
  const box = document.createElement("div"),
    toggle = document.createElement("button"),
    panel = document.createElement("div");
  box.id = "jobs";
  box.hidden = panel.hidden = true;
  box.append(toggle, panel);
  host.append(box);
  let status = "",
    pin: { x: number; z: number; color: string } | undefined;
  function commit(message = "") {
    status = message;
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
    const active = routes[a.job];
    if (active) {
      button("Cancel " + active.name, () => {
        a.job = -1;
        a.step = 0;
        commit();
      });
    } else
      routes.forEach((r, i) =>
        button(r.name + " +" + r.pay, () => {
          a.job = i;
          panel.hidden = true;
          commit();
        }),
      );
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
  return {
    toggle,
    box,
    panel,
    get pins() {
      return pin ? [pin] : [];
    },
    update(active: boolean, p: Player) {
      box.hidden = !active;
      if (!active) {
        panel.hidden = true;
        return;
      }
      const target = checkpoint(a, p);
      if (target && "reward" in target)
        commit(target.reward ? "Earned " + target.reward + " cr" : "Next stop");
      else if (target) {
        pin = { x: target.x, z: target.z, color: "#ff55ab" };
        status = target.label;
      }
      const title = "Jobs" + (status ? " · " + status : "");
      if (toggle.textContent !== title) toggle.textContent = title;
    },
  };
}
