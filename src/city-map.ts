// The map on the phone: the whole city, a mark to drive to, and a list of
// everything there is to do.
import { bays, sprints } from "./calls";
import { columns } from "./columns";
import { fence, places, type Spot } from "./crosstown";
import { holdings } from "./estate";
import { factions } from "./gangs";
import type { Game } from "./heat";
import * as hoods from "./hoods";
import { drags, drifts } from "./meets";
import { ramps } from "./ramps";
import { gym } from "./skills";
import * as country from "./country";
import { isle, strip } from "./isle";
import { strangers, treasures } from "./strangers";
import { grades } from "./outback";
import { share } from "./tally";

type Pin = Spot & { name: string; color: string; dot?: boolean };
// What the picture shows, in metres.
const whole = { x0: -760, z0: -720, w: 1480, h: 1440 },
  outside = { x0: 760, z0: -720, w: 1480, h: 1440 };
export function cityMap(
  host: HTMLElement,
  signal: AbortSignal,
  close: () => void,
) {
  const box = document.createElement("div"),
    sheet = document.createElement("canvas"),
    side = document.createElement("section"),
    title = document.createElement("h2"),
    name = document.createElement("p"),
    list = document.createElement("ul"),
    swap = document.createElement("button"),
    exit = document.createElement("button");
  box.id = "cityMap";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Map of Crosstown");
  sheet.setAttribute("role", "img");
  sheet.setAttribute("aria-label", "City map. Tap to set a mark.");
  name.setAttribute("role", "status");
  exit.textContent = "Close";
  swap.className = "swap";
  side.append(title, name, swap, list, exit);
  box.append(sheet, side);
  host.append(box);
  let game: Game | undefined,
    pins: Pin[] = [],
    zoom = 1,
    view = whole,
    // An old map of one small place, drawn by hand, with a cross.
    buried: (typeof treasures)[number] | undefined;
  const at = (q: Spot) => [
    ((q.x - view.x0) / view.w) * sheet.width,
    ((q.z - view.z0) / view.h) * sheet.height,
  ];
  function collect(g: Game): Pin[] {
    const goal = g.goal(),
      { estate } = g;
    return [
      ...Object.values(places).map((q) => ({
        x: q.x as number,
        z: q.z as number,
        name: q.name as string,
        color: q.color as string,
      })),
      ...holdings.map((h) => ({
        ...h.at,
        name:
          h.name +
          (estate.owned.has(h.id) ? " · yours" : " · for sale: " + h.price),
        color: estate.owned.has(h.id) ? "#8fe9a8" : "#d8c9a4",
      })),
      ...country.trials.map((q, i) => ({
        ...q.at,
        name:
          "Timed run: " +
          q.name +
          (g.land.runs[i] ? " · " + grades[3 - g.land.runs[i]] : ""),
        color: "#ffb13d",
      })),
      ...[country.spots.diner, country.spots.garage, country.spots.summit].map(
        ({ x, z, name, color }) => ({ x, z, name, color }),
      ),
      {
        ...country.spots.jetty,
        name: "Fishing · " + g.land.count + " of 7 kinds",
        color: "#7fd8ff",
      },
      { x: 1257, z: 120, name: "Ember Halt: freight train", color: "#d8c9a4" },
      ...columns.map(({ x, z }) => ({
        x,
        z,
        name: "The paper",
        color: "#ece6d4",
        dot: true,
      })),
      { ...gym, name: "Beach gym", color: "#ff9a6b" },
      { ...bays.medic, name: "Ambulance", color: "#ffffff" },
      { ...bays.fire, name: "Fire engine", color: "#ff6a55" },
      { ...bays.patrol, name: "Patrol car", color: "#7fb2ff" },
      ...sprints.map((s, i) => ({
        ...s.at,
        name: "Race: " + s.name + (g.won.has(i) ? " · won" : ""),
        color: "#ff9de0",
      })),
      {
        ...drags[0].at,
        name: "Drag strip · " + g.dragged + " of " + drags.length + " beaten",
        color: "#ff9de0",
      },
      // Whoever was never met has no name yet.
      ...strangers.map((s, i) => ({
        ...s.at,
        name:
          (g.odd.met[i] ? s.name + ", who " + s.line : "Somebody odd") +
          " · " +
          g.odd.met[i] +
          " of " +
          s.stories.length,
        color: "#c9a0ff",
        dot: g.odd.met[i] === s.stories.length,
      })),
      ...drifts.map((m, i) => ({
        ...m.at,
        name: m.name + (g.slides[i] ? " · best: " + g.slides[i] : ""),
        color: "#ff9de0",
      })),
      // Only jumps that somebody already made: the others are a secret.
      ...ramps
        .filter((_, i) => g.leaps.done.has(i))
        .map((r) => ({
          ...r,
          name: "Stunt jump",
          color: "#ffb13d",
          dot: true,
        })),
      ...(goal && !g.mark
        ? [{ ...goal, name: "Your next goal", color: "#ffcf4a" }]
        : []),
    ];
  }
  // Hills, roads, the lake and the railway of the country.
  function countryside(
    c: CanvasRenderingContext2D,
    k: number,
    area: (x0: number, z0: number, x1: number, z1: number) => void,
  ) {
    c.fillStyle = "#2b3134";
    c.fillRect(0, 0, sheet.width, sheet.height);
    // Lighter where it is higher.
    const step = 20;
    for (let x = country.land.x0; x < view.x0 + view.w; x += step)
      for (let z = view.z0; z < view.z0 + view.h; z += step) {
        const y = country.hill(x + 10, z + 10),
          v = Math.min(1, Math.max(0, y) / 80);
        c.fillStyle = `rgb(${52 + 92 * v},${76 + 66 * v},${46 + 74 * v})`;
        area(x, z, x + step + 1, z + step + 1);
      }
    c.fillStyle = "#29452b";
    for (const t of country.trees) area(t.x - 5, t.z - 5, t.x + 5, t.z + 5);
    const { lake, rail } = country;
    c.fillStyle = "#1f6377";
    c.beginPath();
    c.ellipse(
      ...(at(lake) as [number, number]),
      lake.a * 1.03 * k,
      lake.b * 1.03 * k,
      0,
      0,
      7,
    );
    c.fill();
    c.lineJoin = "round";
    for (const r of country.roads) {
      c.strokeStyle = r.dirt ? "#a58457" : "#a9b0b3";
      c.lineWidth = (r.dirt ? 8 : 13) * k;
      c.beginPath();
      r.at.forEach((q) => c.lineTo(...(at(q) as [number, number])));
      c.stroke();
    }
    c.strokeStyle = "#8a9296";
    c.lineWidth = 15 * k;
    c.beginPath();
    c.moveTo(...(at({ x: 800, z: -720 }) as [number, number]));
    c.lineTo(...(at({ x: 800, z: 720 }) as [number, number]));
    c.stroke();
    c.strokeStyle = "#17191a";
    c.lineWidth = 5 * k;
    c.setLineDash([14 * k, 8 * k]);
    c.beginPath();
    c.moveTo(...(at({ x: rail.x, z: -720 }) as [number, number]));
    c.lineTo(...(at({ x: rail.x, z: 720 }) as [number, number]));
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = "#c9b898";
    for (const q of country.pieces)
      if (q.look === "house" || q.look === "shop" || q.look === "barn")
        area(q.x - q.w / 2, q.z - q.d / 2, q.x + q.w / 2, q.z + q.d / 2);
  }
  function draw() {
    const g = game;
    if (!g) return;
    const { width: w, height: h } = sheet,
      c = sheet.getContext("2d")!,
      k = w / view.w,
      area = (x0: number, z0: number, x1: number, z1: number) => {
        const [a, b] = at({ x: x0, z: z0 }),
          [d, e] = at({ x: x1, z: z1 });
        c.fillRect(a, b, d - a, e - b);
      };
    const rural = view === outside;
    if (rural) countryside(c, k, area);
    else {
      c.fillStyle = "#1c5262";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#c9b98c";
      area(hoods.sand - 47, 0, 0, 300);
      c.fillStyle = "#2b3134";
      area(hoods.quay, view.z0, 760, 0);
      area(hoods.sand, 0, 760, 300);
      area(hoods.quay, 300, 760, 760);
      // Whose streets are whose.
      hoods.districts.forEach((d, i) => {
        c.fillStyle = factions[g.turf.owner[i]].color + "4a";
        area(
          Math.max(d.x0, i === 2 ? hoods.dock : hoods.sand - 47),
          d.z0,
          d.x1,
          d.z1,
        );
      });
      c.fillStyle = "#59482f";
      area(fence.x0, fence.z0, fence.x1, fence.z1);
      c.strokeStyle = "#8a9296";
      c.lineWidth = 15 * k;
      c.beginPath();
      for (let n = -700; n <= 700; n += 100) {
        const base = n >= 300 && n <= 600;
        // Streets end at the shore and at the fence.
        if (n >= hoods.coast)
          for (const [a, b] of base
            ? [
                [-720, 295],
                [605, 720],
              ]
            : [[-720, 720]]) {
            c.moveTo(...(at({ x: n, z: a }) as [number, number]));
            c.lineTo(...(at({ x: n, z: b }) as [number, number]));
          }
        for (const [a, b] of base
          ? [
              [hoods.coast, 295],
              [605, 720],
            ]
          : [[hoods.coast, 720]]) {
          c.moveTo(...(at({ x: a, z: n }) as [number, number]));
          c.lineTo(...(at({ x: b, z: n }) as [number, number]));
        }
      }
      c.stroke();
      // Gull Island only shows on the last old map.
      if (buried) {
        c.fillStyle = "#c9b98c";
        c.beginPath();
        c.ellipse(
          ...(at(isle) as [number, number]),
          (isle.w / 2) * k,
          (isle.d / 2) * k,
          0,
          0,
          7,
        );
        c.fill();
        c.fillStyle = "#8a9296";
        area(
          strip.x - strip.w / 2,
          strip.z - strip.d / 2,
          strip.x + strip.w / 2,
          strip.z + strip.d / 2,
        );
        c.fillStyle = "#6b5a3c";
        area(hoods.wheel.x - 90, hoods.wheel.z - 6, -622, hoods.wheel.z + 6);
        return cross(c, w, h);
      }
    }
    const px = zoom,
      text = (s: string, x: number, y: number, size: number, tone: string) => {
        c.font = `700 ${size * px}px system-ui, sans-serif`;
        c.textAlign = "center";
        c.lineWidth = 3.5 * px;
        c.strokeStyle = "#0b1114d0";
        c.lineJoin = "round";
        // Names at the edge stay inside the picture.
        const half = c.measureText(s).width / 2 + 5 * px;
        x = Math.max(half, Math.min(w - half, x));
        c.strokeText(s, x, y);
        c.fillStyle = tone;
        c.fillText(s, x, y);
      };
    if (rural) {
      for (const [name, x, z] of [
        ["Ember", 1545, -62],
        ["Lake Ember", 1480, -260],
        ["The Summit", 1960, 300],
        ["Old farm", 1400, 392],
        ["Forest", 1150, -540],
        ["← Crosstown", 850, 60],
      ] as const)
        text(name, ...(at({ x, z }) as [number, number]), 12, "#eef0dc");
    } else
      hoods.districts.forEach((d, i) => {
        const [x, y] = at({
          x: (Math.max(d.x0, hoods.coast) + d.x1) / 2,
          z: (d.z0 + d.z1) / 2,
        });
        text(d.name, x, y, 12, factions[g.turf.owner[i]].color);
      });
    if (!rural)
      text(
        "Military base",
        ...(at({ x: 450, z: 455 }) as [number, number]),
        12,
        "#e8b27a",
      );
    for (const q of pins) {
      if (q.x < view.x0 || q.x > view.x0 + view.w) continue;
      const [x, y] = at(q);
      c.beginPath();
      c.arc(x, y, (q.dot ? 3 : 5) * px, 0, 7);
      c.fillStyle = q.color;
      c.fill();
      c.lineWidth = 1.5 * px;
      c.strokeStyle = "#0b1114";
      c.stroke();
    }
    if (g.mark) {
      const [x, y] = at(g.mark);
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y - 13 * px, 8 * px, Math.PI * 0.85, Math.PI * 2.15);
      c.closePath();
      c.fillStyle = "#ffcf4a";
      c.fill();
      c.lineWidth = 2 * px;
      c.strokeStyle = "#0b1114";
      c.stroke();
    }
    // The player, as an arrow.
    const [x, y] = at(g.player);
    c.save();
    c.translate(
      Math.max(8 * px, Math.min(w - 8 * px, x)),
      Math.max(8 * px, Math.min(h - 8 * px, y)),
    );
    c.rotate(-(g.car?.yaw ?? g.player.yaw));
    c.beginPath();
    c.moveTo(0, -10 * px);
    c.lineTo(7 * px, 8 * px);
    c.lineTo(0, 4 * px);
    c.lineTo(-7 * px, 8 * px);
    c.closePath();
    c.fillStyle = "#fff";
    c.fill();
    c.lineWidth = 2 * px;
    c.strokeStyle = "#0b1114";
    c.stroke();
    c.restore();
  }
  function cross(c: CanvasRenderingContext2D, w: number, h: number) {
    // Old paper: brown ink instead of colours, darker edges, folds.
    const old = c.getImageData(0, 0, w, h),
      { data } = old;
    for (let i = 0; i < data.length; i += 4) {
      const l = (data[i] * 0.3 + data[i + 1] * 0.55 + data[i + 2] * 0.15) / 255,
        x = ((i / 4) % w) / w - 0.5,
        y = Math.floor(i / 4 / w) / h - 0.5,
        v = 1 - Math.min(0.45, (x * x + y * y) * 0.9),
        // Streets are drawn dark, the ground is the paper.
        ink =
          l > 0.45 && l < 0.62
            ? 0.5
            : // Water is hatched.
              data[i + 2] > data[i] * 2
              ? Math.floor(i / 4 / w / zoom) % 7 < 2
                ? 0.6
                : 0.7
              : 0.84 + l * 0.2;
      data[i] = 236 * ink * v;
      data[i + 1] = 206 * ink * v;
      data[i + 2] = 150 * ink * v;
    }
    c.putImageData(old, 0, 0);
    c.strokeStyle = "#7a5a3440";
    c.lineWidth = 2 * zoom;
    c.beginPath();
    for (const f of [1 / 3, 2 / 3]) {
      c.moveTo(w * f, 0);
      c.lineTo(w * f, h);
      c.moveTo(0, h * f);
      c.lineTo(w, h * f);
    }
    c.stroke();
    const [x, y] = at(buried!),
      r = 11 * zoom;
    c.strokeStyle = "#a3231b";
    c.lineWidth = 5 * zoom;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - r, y - r);
    c.lineTo(x + r, y + r);
    c.moveTo(x + r, y - r);
    c.lineTo(x - r, y + r);
    c.stroke();
    c.fillStyle = "#5a3c1c";
    c.textAlign = "center";
    c.font = `700 ${20 * zoom}px Georgia, serif`;
    c.fillText("N", w - 26 * zoom, 30 * zoom);
    c.fillText("↑", w - 26 * zoom, 52 * zoom);
  }
  function tell(text: string) {
    name.textContent = text;
  }
  function near(e: PointerEvent) {
    const r = sheet.getBoundingClientRect(),
      q = {
        x: view.x0 + ((e.clientX - r.left) / r.width) * view.w,
        z: view.z0 + ((e.clientY - r.top) / r.height) * view.h,
      },
      reach = ((e.pointerType === "touch" ? 20 : 12) / r.width) * view.w,
      pin = pins
        .map((p) => ({ p, d: Math.hypot(p.x - q.x, p.z - q.z) }))
        .filter(({ d }) => d < reach)
        .sort((a, b) => a.d - b.d)[0]?.p;
    return { q, pin, reach };
  }
  sheet.addEventListener(
    "pointermove",
    (e) => {
      if (buried) return;
      const { pin } = near(e);
      if (pin) tell(pin.name);
    },
    { signal },
  );
  sheet.addEventListener(
    "click",
    (e) => {
      if (!game || buried) return;
      const { q, pin, reach } = near(e as PointerEvent),
        old = game.mark;
      if (old && Math.hypot(old.x - q.x, old.z - q.z) < reach) {
        game.mark = undefined;
        tell("Mark removed.");
      } else {
        const to = pin ?? q;
        game.mark = { x: to.x, z: to.z };
        tell(
          (pin ? pin.name : "Mark set") +
            " · " +
            Math.round(Math.hypot(to.x - game.player.x, to.z - game.player.z)) +
            " m" +
            (game.job ? " · You see the way after this job." : ""),
        );
      }
      pins = collect(game);
      draw();
    },
    { signal },
  );
  exit.addEventListener("click", close, { signal });
  function size() {
    if (box.hidden) return;
    const r = sheet.getBoundingClientRect();
    zoom = Math.min(2, devicePixelRatio || 1);
    sheet.width = Math.max(1, Math.round(r.width * zoom));
    sheet.height = Math.max(1, Math.round(r.height * zoom));
    draw();
  }
  swap.addEventListener(
    "click",
    () => {
      view = view === whole ? outside : whole;
      swap.textContent = view === whole ? "Show the country" : "Show the city";
      draw();
    },
    { signal },
  );
  addEventListener("resize", size, { signal });
  return {
    get open() {
      return !box.hidden;
    },
    show(g: Game, old = false) {
      game = g;
      buried = old ? treasures[g.odd.dug] : undefined;
      // The cross is not in the middle, that would be too easy.
      view = buried
        ? {
            x0: buried.x - 130 - 35 * Math.sin(g.odd.dug * 2 + 1),
            z0: buried.z - 126 - 35 * Math.cos(g.odd.dug * 3),
            w: 260,
            h: 253,
          }
        : g.player.x > country.edge
          ? outside
          : whole;
      swap.hidden = !!buried;
      swap.textContent = view === whole ? "Show the country" : "Show the city";
      sheet.setAttribute(
        "aria-label",
        buried ? "An old treasure map" : "City map. Tap to set a mark.",
      );
      pins = collect(g);
      const lines = buried ? [] : g.tally();
      title.textContent = buried
        ? "Treasure map " + (g.odd.dug + 1) + " of " + treasures.length
        : "Crosstown · " + share(lines) + " % done";
      list.replaceChildren(
        ...lines.map((l) => {
          const li = document.createElement("li"),
            a = document.createElement("span"),
            b = document.createElement("b");
          a.textContent = l.name;
          b.textContent = Math.min(l.have, l.of) + " / " + l.of;
          li.classList.toggle("done", l.have >= l.of);
          li.append(a, b);
          return li;
        }),
      );
      tell(
        buried
          ? "“" + buried.clue + "” Go there, stand on the cross and dig."
          : "Tap a place to set a mark. Tap the mark to remove it.",
      );
      box.hidden = false;
      size();
      exit.focus({ preventScroll: true });
    },
    hide() {
      box.hidden = true;
    },
    dispose() {
      box.remove();
    },
  };
}
