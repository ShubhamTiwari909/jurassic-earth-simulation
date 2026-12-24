import { Held } from "./held";
import * as T from "three";
import { arms } from "./arms";
import type { Stunt } from "./avatar";
import {
  appearance,
  lockers,
  note,
  owns,
  restoreLife,
  ticket,
  train,
  wardrobe,
  type Life,
  type Look,
  type Rack,
  type Score,
} from "./life";
import { bench, box, dance, jog } from "./moves";
import { music } from "./music";
import { weapons } from "./outbreak";
import {
  Bag,
  Bricks,
  Dance,
  Dash,
  Gallery,
  Press,
  Snake,
  Sprint,
  Swarm,
  pick,
  sign,
  type Game,
  type Key,
} from "./pastimes";
import {
  front,
  goods,
  inside,
  placeOf,
  places,
  spots,
  type Place,
} from "./places";
import { placesView } from "./places-view";
import { survivalAudio } from "./survival-audio";

type Player = { x: number; z: number; yaw: number; pitch: number };
type Hooks = {
  renderer: T.WebGLRenderer;
  camera: T.PerspectiveCamera;
  signal: AbortSignal;
  touch: boolean;
  stick: { forward: number; right: number };
  sound: () => boolean;
  low: () => boolean;
  reduced: () => boolean;
  cash: () => number;
  pay: (n: number) => boolean;
  say: (text: string, seconds?: number) => void;
  unlock: (i: number) => void;
  wear: (l: Look) => void;
  // Stand still, and hand the pointer back afterwards.
  halt: () => void;
  resume: () => void;
};
type Row = {
  label: string;
  side?: string;
  color?: number;
  on?: boolean;
  off?: boolean;
  run: () => void;
};
const typed: Record<string, Key> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "go",
  Enter: "go",
  KeyE: "go",
};
const marksman = 3;
// Tune for each place, from the list of loops.
const radio = { club: 0, arcade: 1, gym: 2, mall: 4, market: 4 } as const;
const loud = { club: 1, arcade: 0.32, gym: 0.4, mall: 0.22, market: 0.2 };
// Distance from a building, zero inside.
export function apart(p: { x: number; z: number }, a: Place) {
  const dx = Math.max(0, Math.abs(p.x - a.x) - a.half),
    dz = Math.max(0, p.z - a.z - front, a.z - a.back - p.z);
  return Math.hypot(dx, dz);
}
export function outing(host: HTMLElement, h: Hooks) {
  let life: Life;
  try {
    life = restoreLife(localStorage.getItem("wb-life"));
  } catch {
    life = restoreLife(null);
  }
  const keep = () => {
    try {
      localStorage.setItem("wb-life", JSON.stringify({ ...life, version: 1 }));
    } catch {}
  };
  const dress = () => h.wear(appearance(life));
  dress();

  const card = document.createElement("section"),
    tally = document.createElement("div"),
    fire = document.createElement("button"),
    cross = document.createElement("div"),
    scope = document.createElement("div");
  card.id = "pastime";
  card.setAttribute("role", "dialog");
  tally.id = "tally";
  fire.id = "trigger";
  fire.textContent = "Fire";
  cross.id = "aim";
  cross.textContent = "+";
  scope.id = "scope";
  card.hidden = tally.hidden = fire.hidden = cross.hidden = scope.hidden = true;
  host.append(card, tally, fire, cross, scope);

  let open = false,
    game: Game | undefined,
    kind: Score | undefined,
    ended = false,
    canvas: HTMLCanvasElement | undefined,
    pen: CanvasRenderingContext2D | null = null,
    // Which body movement and camera belong to the open card.
    scene3d: "press" | "run" | "bag" | "dance" | "mirror" | "car" | undefined,
    // The bounce contest passes its steps on to the car.
    beat: ((key: Key) => void) | undefined,
    judged: ((g: Dance) => void) | undefined,
    turn = 0,
    clock = 0,
    beats = 0,
    grace = 0;
  const held = new Set<Key>(),
    stuck = new Set<Key>();
  let player: Player | undefined,
    where: Place | undefined,
    view: ReturnType<typeof placesView> | undefined,
    world: T.Scene | undefined;
  let band: ReturnType<typeof music> | undefined,
    fx: ReturnType<typeof survivalAudio> | undefined;
  let dash: Dash | undefined,
    jitters = 0;
  // Range.
  let gun: number | undefined,
    lastGun = 0,
    gallery: Gallery | undefined,
    held3d: ReturnType<typeof arms> | undefined,
    aiming = false,
    wait = 0,
    rounds = 0,
    loading: number | undefined,
    was = 0;
  const trigger = new Held(),
    spare = new T.Vector3(),
    ray = new T.Vector3(),
    marks = { zoom: 67 };

  function noise(event: string, n = 0) {
    if (!h.sound()) return;
    fx ??= survivalAudio();
    fx.play(event, n);
  }
  const chirp: Record<string, [string, number]> = {
    good: ["gate", 0],
    perfect: ["perk", 0],
    miss: ["lost", 0],
    punch: ["thud", 0],
    step: ["land", 0],
    blip: ["ladder", 0],
    pop: ["pickup", 0],
    tock: ["shell", 0],
    crash: ["blast", 0],
    win: ["win", 0],
  };

  // ---- The card
  function title(text: string, line = "") {
    card.replaceChildren();
    const top = document.createElement("header"),
      name = document.createElement("strong"),
      leave = document.createElement("button");
    name.textContent = text;
    leave.textContent = h.touch ? "Leave" : "Esc · Leave";
    leave.onclick = shut;
    top.append(name, leave);
    card.append(top);
    if (line) {
      const p = document.createElement("p");
      p.textContent = line;
      card.append(p);
    }
  }
  function show(wide = false) {
    if (!open) h.halt();
    open = true;
    card.hidden = false;
    card.classList.toggle("wide", wide);
    card.classList.toggle(
      "side",
      scene3d === "dance" || scene3d === "mirror" || scene3d === "car",
    );
    grace = 0.15;
    document.exitPointerLock?.();
  }
  function shut() {
    if (!open) return;
    open = false;
    game = kind = canvas = scene3d = undefined;
    card.hidden = true;
    held.clear();
    stuck.clear();
    keep();
    h.resume();
  }
  function rows(list: Row[], into = card) {
    const box = document.createElement("div");
    box.className = "rows";
    for (const r of list) {
      const b = document.createElement("button"),
        name = document.createElement("span");
      if (r.color !== undefined && r.color >= 0) {
        const dot = document.createElement("i");
        dot.style.background = "#" + r.color.toString(16).padStart(6, "0");
        b.append(dot);
      }
      name.textContent = r.label;
      b.append(name);
      if (r.side) {
        const s = document.createElement("small");
        s.textContent = r.side;
        b.append(s);
      }
      b.disabled = !!r.off;
      if (r.on) b.ariaCurrent = "true";
      b.onclick = r.run;
      box.append(b);
    }
    into.append(box);
  }
  function play(
    k: Score,
    make: () => Game,
    name: string,
    line: string,
    body?: typeof scene3d,
  ) {
    kind = k;
    game = make();
    ended = false;
    scene3d = body;
    title(name, line);
    canvas = document.createElement("canvas");
    const [w, t] = game.size,
      sharp = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * sharp;
    canvas.height = t * sharp;
    canvas.style.aspectRatio = w + " / " + t;
    pen = canvas.getContext("2d");
    pen?.scale(sharp, sharp);
    const pads = document.createElement("div");
    pads.className = "pads2";
    if (h.touch)
      for (const key of game.pads) {
        const b = document.createElement("button");
        b.textContent = sign(key);
        b.onpointerdown = (e) => {
          e.preventDefault();
          try {
            b.setPointerCapture(e.pointerId);
          } catch {}
          press(key);
        };
        b.onpointerup =
          b.onpointercancel =
          b.onlostpointercapture =
            () => held.delete(key);
        pads.append(b);
      }
    card.append(canvas, pads);
    show(!body);
    if ((k === "dance" || k === "bounce") && h.sound()) {
      band ??= music();
      band.start(0);
    }
    again = () => play(k, make, name, line, body);
  }
  let again = () => {};
  function press(key: Key) {
    if (grace > 0) return;
    held.add(key);
    if (game && !game.over) {
      game.press(key);
      if (kind === "bounce") beat?.(key);
      return;
    }
    // A menu: move between its buttons.
    const list = [
        ...card.querySelectorAll<HTMLButtonElement>("button:enabled"),
      ],
      now = list.indexOf(document.activeElement as HTMLButtonElement);
    if (key === "go") {
      if (now >= 0) list[now].click();
      return;
    }
    const by = key === "left" || key === "up" ? -1 : 1;
    list[(now + by + list.length) % list.length]?.focus();
  }
  function finish() {
    ended = true;
    const g = game!,
      k = kind!;
    let line = "";
    const part =
      g instanceof Press ? "arms" : g instanceof Bag ? "chest" : "thighs";
    if (g instanceof Press || g instanceof Bag || g instanceof Sprint) {
      const effort =
        g instanceof Press
          ? g.reps / 10
          : g instanceof Bag
            ? g.score / 420
            : g.score / 80;
      train(life, part, effort);
      if (g instanceof Press) train(life, "chest", effort * 0.5);
      dress();
      line =
        (g instanceof Sprint ? Math.round(g.metres) + " m · " : "") +
        { arms: "Arms ", chest: "Chest ", thighs: "Legs " }[part] +
        Math.round(life[part] * 100) +
        " %";
      if (life.arms > 0.5 && life.chest > 0.5 && life.thighs > 0.5)
        h.unlock(27);
    } else if (g instanceof Dance) {
      const pay = Math.round(g.grade * 40);
      h.pay(pay);
      line =
        Math.round(g.grade * 100) +
        " % of the steps · longest run " +
        g.longest +
        " · +" +
        pay +
        " cr";
      if (k === "bounce") judged?.(g);
      else if (g.grade >= 0.8) h.unlock(28);
    }
    const best = note(life, k, g.score);
    keep();
    const box = document.createElement("div");
    box.className = "result";
    const strong = document.createElement("strong"),
      small = document.createElement("span");
    strong.textContent =
      g.score + (g instanceof Sprint ? " % in the zone" : " points");
    small.textContent =
      (best ? "New best" : "Best " + (life.best[k] ?? 0)) +
      (line ? " · " + line : "");
    box.append(strong, small);
    rows(
      [
        { label: "Again", run: () => again() },
        { label: "Done", run: shut },
      ],
      box,
    );
    card.querySelector(".pads2")?.replaceWith(box);
    card.append(box);
    box.querySelector("button")!.focus();
    noise(best ? "win" : "go");
  }

  // ---- Shops
  function rack(list: Rack[], name: string) {
    let tab = list[0];
    const names: Record<Rack, string> = {
      jacket: "Jackets",
      trim: "Shirts",
      legs: "Trousers",
      boots: "Shoes",
      hat: "Hats",
      hair: "Colour",
      cut: "Haircuts",
    };
    const tried = { ...life.wear };
    const redraw = () => {
      scene3d = "mirror";
      title(name, "You have " + h.cash() + " cr");
      if (list.length > 1)
        rows(
          list.map((r) => ({
            label: names[r],
            on: r === tab,
            run() {
              // Things that were only tried on go back.
              Object.assign(tried, life.wear);
              dress();
              tab = r;
              redraw();
            },
          })),
        );
      const wares: { name: string; price: number; color: number }[] =
        wardrobe[tab];
      rows(
        wares.map((w, i) => ({
          label: w.name,
          color: w.color,
          on: tried[tab] === i,
          side: owns(life, tab, i)
            ? life.wear[tab] === i
              ? "On"
              : "Yours"
            : w.price + " cr",
          run() {
            tried[tab] = i;
            if (owns(life, tab, i)) {
              life.wear[tab] = i;
              keep();
              dress();
            } else h.wear(appearance({ ...life, wear: tried }));
            redraw();
          },
        })),
      );
      const i = tried[tab],
        w = wares[i];
      if (!owns(life, tab, i))
        rows([
          {
            label: "Buy " + w.name + " · " + w.price + " cr",
            off: h.cash() < w.price,
            side: h.cash() < w.price ? "Not enough credits" : "",
            run() {
              if (!h.pay(-w.price)) return;
              life.owned.push(ticket(tab, i));
              life.wear[tab] = i;
              keep();
              dress();
              h.unlock(29);
              noise("pickup");
              redraw();
            },
          },
        ]);
      if (tab === "jacket")
        rows([
          {
            label: life.pack ? "Leave the backpack here" : "Take the backpack",
            run() {
              life.pack = !life.pack;
              dress();
              redraw();
            },
          },
        ]);
      show();
    };
    turn = 0;
    redraw();
  }
  function menu(
    name: string,
    line: string,
    items: { label: string; price: number; done: string; pep?: boolean }[],
  ) {
    title(name, line + " You have " + h.cash() + " cr.");
    rows(
      items.map((it) => ({
        label: it.label,
        side: it.price + " cr",
        off: h.cash() < it.price,
        run() {
          if (!h.pay(-it.price)) return;
          if (it.pep) jitters = 90;
          noise("pickup");
          shut();
          h.say(it.done, 5);
        },
      })),
    );
    show();
  }
  function gunShop() {
    title(
      "Longshot counter",
      "Guns stay in this building. You have " + h.cash() + " cr.",
    );
    rows(
      lockers.map(({ gun: n, price }) => {
        const mine = owns(life, "gun", n);
        return {
          label: weapons[n].name,
          side: mine ? (gun === n ? "In hand" : "Take") : price + " cr",
          on: gun === n,
          off: !mine && h.cash() < price,
          run() {
            if (!mine) {
              if (!h.pay(-price)) return;
              life.owned.push(ticket("gun", n));
              noise("pickup");
            }
            keep();
            arm(n);
            shut();
            h.say(
              h.touch
                ? "Go to a lane and tap Fire"
                : "Go to a lane · Click to fire · Right click to aim",
              6,
            );
          },
        };
      }),
    );
    if (gun !== undefined)
      rows([
        {
          label: "Hand the gun back",
          run() {
            arm(undefined);
            shut();
          },
        },
      ]);
    show();
  }

  // ---- Range
  function arm(n: number | undefined) {
    gun = n;
    trigger.clear();
    aiming = false;
    loading = undefined;
    if (n === undefined) {
      gallery = undefined;
      if (held3d) held3d.root.visible = false;
      cross.hidden = scope.hidden = fire.hidden = true;
      if (h.camera.fov !== 67) {
        h.camera.fov = 67;
        h.camera.updateProjectionMatrix();
      }
      return;
    }
    lastGun = n;
    rounds = weapons[n].mag;
    wait = 0.4;
  }
  function shoot(p: Player) {
    if (gun === undefined || !where) return;
    const w = weapons[gun],
      v = p.z - where.z,
      u = p.x - where.x;
    const off = Math.abs(Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)));
    if (v < 0.9 || v > 4.6 || off > 1.1) {
      trigger.clear();
      h.say("Shoot only from a lane, towards the targets");
      return;
    }
    wait = w.interval;
    rounds--;
    noise("shot", gun);
    held3d?.fire();
    p.pitch += w.kick * (aiming ? 0.35 : 0.6);
    const from = { u, v, y: h.camera.position.y },
      hits: NonNullable<ReturnType<Gallery["shoot"]>>[] = [];
    h.camera.getWorldDirection(spare);
    for (let i = 0; i < Math.max(1, w.pellets); i++) {
      const wide = w.spread * (aiming ? (gun === marksman ? 0 : 0.3) : 1);
      ray
        .copy(spare)
        .add({
          x: (Math.random() - 0.5) * wide * 1.6,
          y: (Math.random() - 0.5) * wide * 1.6,
          z: 0,
        } as T.Vector3)
        .normalize();
      const hit = gallery?.shoot(from, { u: ray.x, v: ray.z, y: ray.y });
      if (hit) hits.push(hit);
      else if (ray.z < -0.05) {
        const k = (-16.93 - v) / ray.z,
          y = from.y + ray.y * k;
        if (y > 0.1 && y < 4.5) view?.scar(u + ray.x * k, y, -16.93);
      }
    }
    if (gallery && !gallery.over) {
      const n = gallery.count(hits);
      if (n) noise("ping");
    }
    if (rounds <= 0) reload();
    if (!w.mag || w.interval > 0.2) trigger.clear();
  }
  function reload() {
    if (gun === undefined || loading !== undefined) return;
    if (rounds >= weapons[gun].mag) return;
    loading = 0;
    noise("reload", gun);
  }

  // ---- What E does here
  function action(
    p: Player,
  ): { label: string; run: () => void; here: true } | undefined {
    const at = inside(p.x, p.z);
    if (!at || open) return;
    const u = p.x - at.x,
      v = p.z - at.z;
    let near = Infinity,
      spot: (typeof spots)[number] | undefined;
    for (const s of spots) {
      const d = Math.hypot(s.u - u, s.v - v) / s.r;
      if (s.at === at.key && d < 1 && d < near) [near, spot] = [d, s];
    }
    if (!spot) return;
    const make = (label: string, run: () => void) => ({
      label,
      run,
      here: true as const,
    });
    const hint = (keys: string, pads: string) => (h.touch ? pads : keys);
    switch (spot.id) {
      case "press":
        return make("Bench press", () =>
          play(
            "press",
            () => new Press(),
            "Bench press",
            hint(
              "Press Space when the marker is in the green zone.",
              "Tap when the marker is in the green zone.",
            ),
            "press",
          ),
        );
      case "run":
        return make("Use the treadmill", () =>
          play(
            "run",
            () => new Sprint(),
            "Treadmill",
            hint(
              "Press A and D in turn. Keep the white bar in the green zone.",
              "Tap ◀ and ▶ in turn. Keep the white bar in the green zone.",
            ),
            "run",
          ),
        );
      case "bag":
        return make("Punch bag", () =>
          play(
            "bag",
            () => new Bag(),
            "Punch bag",
            hint(
              "Press the arrow key that lights up.",
              "Tap the arrow that lights up.",
            ),
            "bag",
          ),
        );
      case "dance":
        return make("Dance", () =>
          play(
            "dance",
            () => new Dance(),
            "Dance floor",
            hint(
              "Press each arrow key when it reaches the line.",
              "Tap each arrow when it reaches the line.",
            ),
            "dance",
          ),
        );
      case "swarm":
        return make("Play Star Swarm", () =>
          play(
            "swarm",
            () => new Swarm(),
            "Star Swarm",
            hint("A and D to move, Space to fire.", "Hold the arrows and ●."),
          ),
        );
      case "bricks":
        return make("Play Brick Lane", () =>
          play(
            "bricks",
            () => new Bricks(),
            "Brick Lane",
            hint("Space to serve, A and D to move.", "Tap ● to serve."),
          ),
        );
      case "snake":
        return make("Play Neon Snake", () =>
          play(
            "snake",
            () => new Snake(),
            "Neon Snake",
            hint("Steer with the arrow keys.", "Steer with the arrows."),
          ),
        );
      case "till":
        return dash
          ? undefined
          : make("Trolley dash", () => {
              dash = new Dash(pick(goods, 5), { u: spot!.u, v: spot!.v });
              h.say("Find everything on the list, then run back here", 5);
              noise("go");
            });
      case "clothes":
        return make("Try on clothes", () =>
          rack(["jacket", "trim", "legs", "hat"], "Threads"),
        );
      case "hair":
        return make("Sit down for a haircut", () =>
          rack(["cut", "hair"], "Fade barber"),
        );
      case "shoes":
        return make("Try on shoes", () => rack(["boots"], "Kicks"));
      case "food":
        return make("Order food", () =>
          menu("Food hall", "Coffee makes you run faster for a while.", [
            {
              label: "Double espresso",
              price: 4,
              done: "Wide awake · You run faster for 90 seconds",
              pep: true,
            },
            {
              label: "Noodle bowl",
              price: 8,
              done: "Hot, salty and very good",
            },
            {
              label: "Berry waffle",
              price: 6,
              done: "The last berry is always the best",
            },
          ]),
        );
      case "bar":
        return make("Order a drink", () =>
          menu("Pulsar bar", "Every drink here is free of alcohol.", [
            {
              label: "Neon lemonade",
              price: 5,
              done: "It glows a little. So do you",
            },
            {
              label: "Ginger comet",
              price: 6,
              done: "Sharp! · You run faster for 90 seconds",
              pep: true,
            },
            {
              label: "Glass of water",
              price: 0,
              done: "Good idea before the next song",
            },
          ]),
        );
      case "fountain":
        return make("Throw in a coin · 1 cr", () => {
          if (!h.pay(-1)) return h.say("You have no credits for a wish");
          noise("splash");
          h.say(
            pick(
              [
                "You wish for a clear night",
                "You wish for a perfect landing",
                "You wish for green lights all the way",
                "The coin lands on a hundred other wishes",
              ],
              1,
            )[0],
            4,
          );
        });
      case "guns":
        return make("Longshot counter", gunShop);
      case "lane":
        if (gun === undefined)
          return make("Take the " + weapons[lastGun].name.toLowerCase(), () => {
            arm(lastGun);
            h.say(
              h.touch
                ? "Tap Fire to shoot"
                : "Click to fire · Right click to aim · E for a timed round",
              6,
            );
          });
        return gallery && !gallery.over
          ? undefined
          : make("Start a 30 second round", () => {
              gallery = new Gallery();
              rounds = weapons[gun!].mag;
              loading = undefined;
              noise("go");
            });
    }
  }

  // ---- Input. The open card takes every key before the world sees it.
  window.addEventListener(
    "keydown",
    (e) => {
      if (open) {
        if (e.code === "Tab") return;
        e.stopImmediatePropagation();
        if (e.code === "Escape" || e.code === "KeyM") {
          e.preventDefault();
          shut();
          return;
        }
        const key = typed[e.code];
        if (!key) return;
        e.preventDefault();
        if (!e.repeat) press(key);
        return;
      }
      if (gun === undefined || e.repeat) return;
      if (e.code === "KeyF") {
        e.stopImmediatePropagation();
        trigger.add("F");
      }
      if (e.code === "KeyR") {
        e.stopImmediatePropagation();
        reload();
      }
    },
    { capture: true, signal: h.signal },
  );
  window.addEventListener(
    "keyup",
    (e) => {
      const key = typed[e.code];
      if (key) held.delete(key);
      if (e.code === "KeyF") trigger.delete("F");
    },
    { capture: true, signal: h.signal },
  );
  window.addEventListener(
    "mousedown",
    (e) => {
      if (gun === undefined || open || !document.pointerLockElement) return;
      if (e.button === 0) trigger.add("F");
      if (e.button === 2) aiming = true;
    },
    { signal: h.signal },
  );
  window.addEventListener(
    "mouseup",
    (e) => {
      if (e.button === 0) trigger.delete("F");
      if (e.button === 2) aiming = false;
    },
    { signal: h.signal },
  );
  window.addEventListener(
    "contextmenu",
    (e) => {
      if (gun !== undefined) e.preventDefault();
    },
    { signal: h.signal },
  );
  window.addEventListener(
    "blur",
    () => {
      held.clear();
      trigger.clear();
      aiming = false;
    },
    { signal: h.signal },
  );
  fire.onpointerdown = (e) => {
    try {
      fire.setPointerCapture(e.pointerId);
    } catch {}
    trigger.add("F");
  };
  fire.onpointerup = fire.onpointercancel = () => trigger.delete("F");
  // The stick of a controller or phone also steers the small games.
  function sticks() {
    const { forward, right } = h.stick;
    for (const [key, on] of [
      ["left", right < -0.5],
      ["right", right > 0.5],
      ["up", forward > 0.5],
      ["down", forward < -0.5],
    ] as const)
      if (on && !stuck.has(key)) {
        stuck.add(key);
        press(key);
      } else if (!on && stuck.delete(key)) held.delete(key);
  }

  function drawGame() {
    if (!game || !pen) return;
    const [w, t] = game.size;
    pen.clearRect(0, 0, w, t);
    game.draw(pen);
  }
  const pose: Stunt = {
    roll: 0,
    act(animate, body) {
      if (!where) return;
      const { x, z } = where;
      if (game instanceof Press)
        bench(animate, body, { x: x - 8, y: 0.98 + game.lift * 0.3, z: z - 4 });
      else if (game instanceof Sprint)
        jog(
          animate,
          body,
          spare.set(x + 7.5, 0.23, z - 5),
          -Math.PI / 2,
          game.metres * 1.75,
          game.over ? 0 : game.pace * 5,
        );
      else if (game instanceof Bag) {
        body.position.set(x + 7.6, 0.07, z + 4);
        box(animate, body, clock, game.since, game.hit, {
          x: x + 7.6,
          y: 1.35,
          z: z + 4.72,
        });
      } else if (game instanceof Dance) {
        body.position.set(x, 0.09, z - 1.2);
        dance(animate, body, beats, Math.floor(game.score / 900));
      } else {
        body.rotation.y = turn;
        animate(0, 0, 0, false, clock);
      }
    },
  };
  return {
    life,
    get open() {
      return open;
    },
    get armed() {
      return gun !== undefined;
    },
    // Coffee.
    get boost() {
      return jitters > 0 ? 1.35 : 1;
    },
    get pose() {
      // The driver stays in the car.
      return open && scene3d && scene3d !== "car" ? pose : undefined;
    },
    get state() {
      return {
        open,
        game: kind,
        score: game?.score,
        over: game?.over,
        gun,
        gallery: gallery && {
          score: gallery.score,
          left: gallery.left,
          boards: gallery.boards.map((b) => ({ ...b, at: gallery!.where(b) })),
        },
        dash: dash && { got: dash.got, list: dash.list, left: dash.left },
        people: view?.root.children.length,
        tune: band?.tune?.name,
        life,
      };
    },
    action,
    shut,
    // The card and its helpers, for whatever else opens one.
    desk: {
      get open() {
        return open;
      },
      title,
      rows: (list: Row[]) => rows(list),
      show: () => {
        scene3d = "car";
        show();
      },
      shut,
      best: (k: Score) => life.best[k],
      noise: (event: string) => noise(event),
      contest(
        name: string,
        line: string,
        step: (key: Key) => void,
        done: (g: Dance) => void,
      ) {
        beat = step;
        judged = done;
        play("bounce", () => new Dance(), name, line, "car");
      },
    },
    // Dragging in front of the mirror turns the visitor.
    spin(dx: number) {
      turn += dx * 0.01;
    },
    update(
      dt: number,
      p: Player,
      scene: T.Scene | undefined,
      active: boolean,
      time: number,
      speed: number,
    ) {
      clock += dt;
      grace -= dt;
      jitters = Math.max(0, jitters - dt);
      player = p;
      const near = scene
        ? places.reduce((a, b) => (apart(p, b) < apart(p, a) ? b : a))
        : undefined;
      where = scene ? inside(p.x, p.z) : undefined;
      // People and lights appear shortly before somebody can see them.
      const close = near && apart(p, near) < 16 ? near : undefined;
      if (view && (view.place !== close || world !== scene)) {
        view.dispose();
        view = undefined;
      }
      if (close && scene && !view) view = placesView(close, scene);
      world = scene;

      // Music, muffled through the walls.
      const tune = near && near.key !== "range" ? radio[near.key] : undefined;
      const gap = near ? apart(p, near) : 99;
      if (h.sound() && active && tune !== undefined && gap < 40) {
        band ??= music();
        if (!band.tune || (band.tune.name !== undefined && was !== tune + 1)) {
          band.start(tune);
          was = tune + 1;
        }
        band.level(
          loud[near!.key as keyof typeof loud] *
            0.5 *
            (gap ? 0.55 * (1 - gap / 40) ** 2 : 1),
          gap ? Math.min(0.9, 0.35 + gap / 30) : 0,
        );
        // The bounce contest brings its own loudspeakers.
      } else
        band?.level(open && kind === "bounce" && h.sound() && active ? 0.6 : 0);
      const heard =
        near?.key === "club" || kind === "bounce" ? band?.time : undefined;
      beats =
        heard === undefined
          ? clock * (Dance.bpm / 60)
          : (heard * Dance.bpm) / 60;

      if (open) {
        sticks();
        if (game && !ended) {
          // The dance follows the music, not the frames.
          if (game instanceof Dance) {
            const target = heard;
            let by = dt;
            if (target !== undefined && target > 0)
              by = Math.max(0, Math.min(0.1, target - game.time));
            game.step(by);
            beats = game.beat;
          } else game.step(Math.min(0.05, dt), held);
          for (const e of new Set(game.events)) {
            const [name, n] = chirp[e] ?? ["gate", 0];
            if (!(game instanceof Dance)) noise(name, n);
          }
          game.events.length = 0;
          drawGame();
          if (game.over) finish();
        }
      }
      if (dash) {
        if (where?.key !== "market" && !dash.over) dash = undefined;
        else {
          const got = dash.step(
            dt,
            p.x - placeOf("market").x,
            p.z - placeOf("market").z,
          );
          if (got) noise("pickup");
        }
        if (dash?.over) {
          if (dash.won) {
            const pay = 15 + Math.ceil(dash.left / 2),
              best = note(life, "dash", dash.score);
            h.pay(pay);
            keep();
            h.say(
              "Everything in the bag with " +
                Math.ceil(dash.left) +
                " s left · +" +
                pay +
                " cr" +
                (best ? " · New best" : ""),
              6,
            );
            noise("win");
          } else {
            h.say("Closing time · Try the dash again at the till", 5);
            noise("lost");
          }
          dash = undefined;
        }
      }

      // Guns never leave the building.
      if (gun !== undefined && where?.key !== "range") {
        arm(undefined);
        h.say("You handed the gun back at the door", 4);
      }
      if (gun !== undefined && scene) {
        const w = weapons[gun];
        held3d ??= arms(h.camera, h.renderer, !h.low());
        if (h.camera.parent !== scene) scene.add(h.camera);
        wait -= dt;
        if (loading !== undefined) {
          loading += dt / (w.load * (gun === 2 ? 4 : 1));
          if (loading >= 1) {
            loading = undefined;
            rounds = w.mag;
            noise("loaded", gun);
          }
        } else if (trigger.size && wait <= 0 && !open && active) {
          shoot(p);
          trigger.seen();
        }
        if (gallery) {
          const before = gallery.over;
          gallery.step(dt);
          if (gallery.over && !before) {
            const pay = Math.min(40, Math.round(gallery.score / 6)),
              best = note(life, "range", gallery.score);
            h.pay(pay);
            keep();
            h.say(
              gallery.score +
                " points · " +
                gallery.hits +
                " targets, " +
                gallery.bulls +
                " in the middle · +" +
                pay +
                " cr" +
                (best ? " · New best" : ""),
              8,
            );
            if (gallery.score >= 150) h.unlock(30);
            noise(best ? "win" : "go");
            gallery = undefined;
          }
        }
        held3d.update(dt, {
          gun,
          blade: 0,
          aspect: h.camera.aspect,
          loading,
          aiming,
          empty: rounds <= 0,
          speed,
          night: 0.2,
          turn: 0,
          reduced: h.reduced(),
        });
        const scoped = gun === marksman && held3d.aim > 0.9;
        held3d.root.visible = !open && !scoped;
        cross.hidden = open || !active || held3d.aim > 0.6;
        scope.hidden = open || !active || !scoped;
        fire.hidden = !h.touch || open || !active;
        marks.zoom = scoped ? 26 : 67 - 19 * held3d.aim;
        if (Math.abs(h.camera.fov - marks.zoom) > 0.05) {
          h.camera.fov = marks.zoom;
          h.camera.updateProjectionMatrix();
        }
      }
      // One line for the running errand.
      const line = dash
        ? Math.ceil(dash.left) +
          " s · " +
          (dash.done
            ? "Back to the till!"
            : dash.list
                .filter((_, i) => !dash!.got[i])
                .map((g) => g.name)
                .join(" · "))
        : gallery
          ? Math.ceil(gallery.left) + " s · " + gallery.score + " points"
          : gun !== undefined
            ? weapons[gun].name + " · " + (loading === undefined ? rounds : "…")
            : "";
      tally.hidden = !line || open || !active;
      if (tally.textContent !== line) tally.textContent = line;
    },
    // Move the parts that belong to the frame that is about to be drawn.
    draw(dt: number, time: number) {
      view?.update({
        beat: beats,
        dt: Math.min(0.05, dt),
        time,
        lift: game instanceof Press ? game.lift : 0.9,
        punch: game instanceof Bag ? game.since : 9,
        wanted: dash
          ? dash.list.filter((_, i) => !dash!.got[i]).map((g) => g.name)
          : [],
        gallery,
        low: h.low(),
      });
    },
    // The camera for whatever the body does.
    film(camera: T.PerspectiveCamera) {
      if (!open || !scene3d || !where || !player) return;
      const { x, z } = where,
        drift = h.reduced() ? 0 : Math.sin(clock * 0.3) * 0.2,
        look = (
          a: number,
          b: number,
          c: number,
          d: number,
          e: number,
          f: number,
        ) => {
          camera.position.set(x + a, b, z + c);
          camera.lookAt(x + d, e, z + f);
        };
      if (scene3d === "press") look(-4.9, 1.75, -2.1 + drift, -7.5, 0.72, -4);
      else if (scene3d === "run") look(4.4, 1.7, -7.1 + drift, 7.2, 1, -5);
      else if (scene3d === "bag") look(10.1, 1.75, 2.6 + drift, 7.3, 1.05, 4.5);
      else if (scene3d === "dance") {
        const off = camera.aspect < 1 ? 0 : 1.1;
        look(
          drift * 3 + off,
          1.9,
          4.2,
          off,
          camera.aspect < 1 ? 0.3 : 1.15,
          -1.2,
        );
      } else {
        const tall = camera.aspect < 0.8;
        camera.position.set(
          player.x + (tall ? 0 : 0.8),
          1.35,
          player.z + (tall ? 3.1 : 2.15),
        );
        camera.lookAt(
          player.x + (tall ? 0 : 0.8),
          tall ? 0.45 : 1.02,
          player.z,
        );
      }
    },
    // After a change of world or a restart.
    leave() {
      if (open) {
        open = false;
        card.hidden = true;
        game = kind = scene3d = undefined;
      }
      arm(undefined);
      dash = undefined;
    },
    hush() {
      band?.level(0);
      fx?.pause(true);
    },
    wake() {
      fx?.pause(false);
    },
    dispose() {
      view?.dispose();
      band?.dispose();
      fx?.close();
      held3d?.dispose();
      for (const e of [card, tally, fire, cross, scope]) e.remove();
    },
  };
}
export type desk = ReturnType<typeof outing>["desk"];
