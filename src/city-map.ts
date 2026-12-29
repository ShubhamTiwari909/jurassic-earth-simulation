// The map on the phone: the whole city, a mark to drive to, and a list of
// everything there is to do.
import { bays, sprints } from "./calls";
import { fence, places, type Spot } from "./crosstown";
import { holdings } from "./estate";
import { factions } from "./gangs";
import type { Game } from "./heat";
import * as hoods from "./hoods";
import { drags, drifts } from "./meets";
import { ramps } from "./ramps";
import { gym } from "./skills";
import { share } from "./tally";

type Pin = Spot & { name: string; color: string; dot?: boolean };
// What the picture shows, in metres.
const view = { x0: -760, z0: -720, w: 1480, h: 1440 };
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
    exit = document.createElement("button");
  box.id = "cityMap";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Map of Crosstown");
  sheet.setAttribute("role", "img");
  sheet.setAttribute("aria-label", "City map. Tap to set a mark.");
  name.setAttribute("role", "status");
  exit.textContent = "Close";
  side.append(title, name, list, exit);
  box.append(sheet, side);
  host.append(box);
  let game: Game | undefined,
    pins: Pin[] = [],
    zoom = 1;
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
    hoods.districts.forEach((d, i) => {
      const [x, y] = at({
        x: (Math.max(d.x0, hoods.coast) + d.x1) / 2,
        z: (d.z0 + d.z1) / 2,
      });
      text(d.name, x, y, 12, factions[g.turf.owner[i]].color);
    });
    text(
      "Military base",
      ...(at({ x: 450, z: 455 }) as [number, number]),
      12,
      "#e8b27a",
    );
    for (const q of pins) {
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
      const { pin } = near(e);
      if (pin) tell(pin.name);
    },
    { signal },
  );
  sheet.addEventListener(
    "click",
    (e) => {
      if (!game) return;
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
  addEventListener("resize", size, { signal });
  return {
    get open() {
      return !box.hidden;
    },
    show(g: Game) {
      game = g;
      pins = collect(g);
      const lines = g.tally();
      title.textContent = "Crosstown · " + share(lines) + " % done";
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
      tell("Tap a place to set a mark. Tap the mark to remove it.");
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
