import { nitroControl } from "./nitro";
import { settings, watch } from "./quality";
import * as T from "three";
import { display } from "./display";
import { FrameBudget } from "./performance";
import { touchControls } from "./controls";
import { journal } from "./journal";
import { survivalAudio } from "./survival-audio";
import type { Id } from "./types";
import type { ModeKey } from "./modes";

export type Input = {
  forward: number;
  right: number;
  hold: boolean;
  boost?: boolean;
};
export type Setup = {
  low: boolean;
  reduced: boolean;
  cue: (event: string) => void;
};
export type Stage = {
  scene: T.Scene;
  // Named choices shown in the menu, each with its values.
  options: { name: string; values: string[] }[];
  // Load the scenery around the start. Called until it returns true.
  prepare(choice: number[]): boolean;
  start(choice: number[]): void;
  step(dt: number, input: Input): void;
  press(key: string): void;
  draw(camera: T.PerspectiveCamera, dt: number, playing: boolean): void;
  hud(): {
    left: string;
    nitro?: import("./nitro").Tank;
    message?: string;
    bars?: { name: string; value: number }[];
    flash?: number;
  };
  motor?(): import("./powertrain").MotorSound;
  hum?(): [number, number];
  radar?(): {
    id: Id;
    p: { x: number; z: number };
    yaw: number;
    pins: { x: number; z: number; color: string }[];
  };
  result(): { title: string; lines: string[]; medal?: number } | undefined;
  info(): object;
  dispose(): void;
};
// Best values stay in this browser.
export function record(key: string, value: number, lower = false) {
  let best = value,
    fresh = true;
  try {
    const raw = localStorage.getItem("wb-best-" + key),
      old = raw === null ? NaN : Number(raw);
    if (Number.isFinite(old) && (lower ? old <= value : old >= value)) {
      best = old;
      fresh = false;
    } else localStorage.setItem("wb-best-" + key, String(value));
  } catch {}
  return { best, fresh };
}
const stages: Record<ModeKey, () => Promise<(s: Setup) => Stage>> = {
  race: () => import("./race-view").then((m) => m.raceStage),
  surf: () => import("./surf-view").then((m) => m.surfStage),
  escape: () => import("./escape-view").then((m) => m.escapeStage),
};
export async function mountArcade(host: HTMLElement, key: ModeKey) {
  const get = <E extends HTMLElement = HTMLElement>(s: string) =>
    host.querySelector<E>(s)!;
  const make = await stages[key]();
  let graphics = settings(),
    low = graphics.low;
  const touch =
      matchMedia("(any-pointer: coarse)").matches ||
      navigator.maxTouchPoints > 0,
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let audio: ReturnType<typeof survivalAudio> | undefined,
    sound = true;
  const renderer = new T.WebGLRenderer({
    antialias: !low,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = low ? 1 : 0.94;
  const canvas = renderer.domElement,
    screen = display(renderer, () => graphics),
    budget = new FrameBudget(
      graphics.effects ? 60 : 30,
      new URLSearchParams(location.search).has("fixedQuality"),
    ),
    camera = new T.PerspectiveCamera(67, 1, 0.18, 2500);
  host.append(canvas);
  const log = journal(host);
  const stage = make({
    get low() {
      return low;
    },
    reduced,
    cue: (event) => {
      if (sound) audio?.play(event, 0);
    },
  });
  const abort = new AbortController(),
    { signal } = abort;
  const menu = get("main"),
    go = get<HTMLButtonElement>("#go"),
    restart = get("#newRun"),
    status = get("#vitals"),
    message = get("output"),
    meters = get("#meters"),
    pad = get("#walk"),
    held = get("#shoot"),
    results = get("#results"),
    toggle = get("#survivalSound"),
    choices = get("#choices");
  const keys = new Set<string>();
  const nitro = nitroControl(host, signal, touch, keys);
  const choice = stage.options.map(() => 0);
  try {
    const saved = JSON.parse(localStorage.getItem("wb-pick-" + key) ?? "[]");
    stage.options.forEach((o, i) => {
      if (o.values[saved[i]]) choice[i] = saved[i];
    });
  } catch {}
  let paused = true,
    ready = false,
    queued = false,
    running = false,
    finished = 0,
    last = performance.now(),
    pressing = false,
    dirty = true;
  // One swipe is one move, whatever its length.
  let swipeX = 0,
    swipeY = 0,
    swiped = false;
  const stick = touchControls(pad, canvas, signal, (dx, dy) => {
    if (paused || swiped) return;
    swipeX += dx;
    swipeY += dy;
    if (Math.max(Math.abs(swipeX), Math.abs(swipeY)) < 24) return;
    swiped = true;
    stage.press(
      Math.abs(swipeX) > Math.abs(swipeY)
        ? swipeX > 0
          ? "right"
          : "left"
        : swipeY > 0
          ? "down"
          : "up",
    );
  });
  canvas.addEventListener(
    "pointerdown",
    () => {
      swipeX = swipeY = 0;
      swiped = false;
    },
    { signal },
  );
  watch(signal, (next) => {
    graphics = next;
    low = next.low;
    budget.reset(next.effects ? 60 : 30);
    renderer.shadowMap.enabled = !low;
    screen.retry();
    resize();
  });
  function resize() {
    renderer.setPixelRatio(
      budget.ratio(graphics, touch, innerWidth, innerHeight, devicePixelRatio),
    );
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  const picks = stage.options.map((o, i) => {
    const row = document.createElement("div"),
      name = document.createElement("span");
    name.textContent = o.name;
    row.append(name);
    const buttons = o.values.map((v, k) => {
      const b = document.createElement("button");
      b.textContent = v;
      b.onclick = () => {
        if (choice[i] === k) return;
        choice[i] = k;
        try {
          localStorage.setItem("wb-pick-" + key, JSON.stringify(choice));
        } catch {}
        // A new choice always starts a new attempt.
        running = queued = false;
        results.textContent = "";
        prepare();
        mark();
      };
      row.append(b);
      return b;
    });
    choices.append(row);
    return buttons;
  });
  function mark() {
    picks.forEach((row, i) =>
      row.forEach((b, k) =>
        b.setAttribute("aria-pressed", String(choice[i] === k)),
      ),
    );
    go.disabled = !ready;
    go.textContent = !ready
      ? "Preparing…"
      : running
        ? "Resume"
        : results.childElementCount
          ? "Play again"
          : "Start";
    restart.hidden = !running;
  }
  function prepare() {
    ready = false;
    dirty = true;
  }
  function pause(value: boolean) {
    if (!value && !ready) return;
    if (!value && sound && !audio && window.AudioContext) {
      try {
        audio = survivalAudio();
      } catch {
        toggle.textContent = "Audio unavailable";
      }
    }
    // A new attempt may begin kilometres away. Load that place first.
    if (!value && !running && !stage.prepare(choice)) {
      queued = true;
      prepare();
      return mark();
    }
    paused = value;
    if (!value && !running) {
      stage.start(choice);
      results.replaceChildren();
      running = true;
      finished = 0;
    }
    audio?.pause(value || !sound);
    keys.clear();
    nitro.show();
    pressing = false;
    stick.reset();
    menu.hidden = !value;
    get("aside").hidden = value;
    pad.hidden = value || !touch || key === "surf";
    held.hidden = value || !touch || !held.textContent;
    message.hidden = meters.hidden = value;
    log.draw("city", { x: 0, z: 0 }, 0, false, () => []);
    mark();
    last = performance.now();
    dirty = true;
  }
  function end() {
    const r = stage.result()!;
    running = false;
    const title = document.createElement("h2");
    title.textContent = r.title;
    results.replaceChildren(
      title,
      ...r.lines.map((text) => {
        const p = document.createElement("p");
        p.textContent = text;
        return p;
      }),
    );
    if (r.medal !== undefined) log.unlock(r.medal);
    pause(true);
  }
  go.addEventListener("click", () => pause(false), { signal });
  restart.addEventListener(
    "click",
    () => {
      running = false;
      pause(false);
    },
    { signal },
  );
  get("#menu").addEventListener("click", () => pause(true), { signal });
  toggle.removeAttribute("disabled");
  toggle.addEventListener(
    "click",
    () => {
      sound = !sound;
      toggle.textContent = sound ? "Sound on" : "Sound off";
      toggle.setAttribute("aria-pressed", String(sound));
    },
    { signal },
  );
  const moves: Record<string, string> = {
    KeyA: "left",
    ArrowLeft: "left",
    KeyD: "right",
    ArrowRight: "right",
    KeyW: "up",
    ArrowUp: "up",
    Space: "up",
    KeyS: "down",
    ArrowDown: "down",
    KeyR: "reset",
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (paused) {
        if (e.code === "Enter" && e.target === document.body) pause(false);
        return;
      }
      if (e.code === "Escape" || e.code === "KeyM") return pause(true);
      if (moves[e.code]) e.preventDefault();
      keys.add(e.code);
      if (!e.repeat && moves[e.code]) stage.press(moves[e.code]);
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener(
    "blur",
    () => {
      if (!paused) pause(true);
    },
    { signal },
  );
  held.addEventListener(
    "pointerdown",
    (e) => {
      pressing = true;
      held.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  for (const type of ["pointerup", "pointercancel"])
    held.addEventListener(type, () => (pressing = false), { signal });
  canvas.oncontextmenu = held.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener("resize", resize, { signal });
  const axis = (...codes: string[]) =>
    Number(codes.slice(0, 2).some((c) => keys.has(c))) -
    Number(codes.slice(2).some((c) => keys.has(c)));
  // While scenery loads, an occasional picture leaves the time for loading.
  const show = () => screen.render(stage.scene, camera, low, budget.scale);
  let rest = 0,
    shown = 0;
  function frame(now: number) {
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    if (!ready) {
      ready = stage.prepare(choice);
      if (ready) {
        stage.start(choice);
        mark();
        dirty = true;
        if (queued) {
          queued = false;
          pause(false);
        }
      } else if (now - shown > 700) dirty = true;
    }
    if (paused) {
      if (!dirty) return;
      dirty = false;
      shown = now;
      stage.draw(camera, 0, false);
      show();
      return;
    }
    rest += dt;
    while (rest >= 1 / 60) {
      stage.step(1 / 60, {
        forward: Math.max(
          -1,
          Math.min(
            1,
            axis("KeyW", "ArrowUp", "KeyS", "ArrowDown") +
              stick.movement.forward,
          ),
        ),
        right: Math.max(
          -1,
          Math.min(
            1,
            axis("KeyD", "ArrowRight", "KeyA", "ArrowLeft") +
              stick.movement.right,
          ),
        ),
        hold: keys.has("Space") || pressing,
        boost: nitro.held(),
      });
      rest -= 1 / 60;
    }
    stage.draw(camera, dt, true);
    show();
    if (budget.sample(dt)) resize();
    const h = stage.hud();
    nitro.show(h.nitro);
    status.textContent = h.left;
    if (message.textContent !== (h.message ?? ""))
      message.textContent = h.message ?? "";
    host.style.setProperty("--flash", String(reduced ? 0 : (h.flash ?? 0)));
    const bars = h.bars ?? [];
    while (meters.childElementCount < bars.length) {
      const label = document.createElement("label");
      label.append("", document.createElement("progress"));
      meters.append(label);
    }
    bars.forEach((b, i) => {
      const label = meters.children[i];
      label.firstChild!.textContent = b.name;
      (label.lastChild as HTMLProgressElement).value = b.value;
    });
    const map = stage.radar?.();
    log.draw(
      map?.id ?? "city",
      map?.p ?? { x: 0, z: 0 },
      map?.yaw ?? 0,
      true,
      () => map?.pins ?? [],
    );
    if (!map) get(".radar").hidden = true;
    if (sound && stage.motor) audio?.rev(stage.motor());
    if (sound && stage.hum) audio?.hum(...stage.hum());
    if (stage.result()) {
      // Leave a moment to see how it ended.
      finished += dt;
      if (finished > 1.6) end();
    }
  }
  resize();
  mark();
  renderer.setAnimationLoop(frame);
  Object.assign(window, {
    arcade: () => ({
      ready,
      paused,
      running,
      calls: renderer.info.render.calls,
      ...stage.info(),
    }),
  });
  return () => {
    renderer.setAnimationLoop(null);
    abort.abort();
    audio?.close();
    stage.dispose();
    screen.dispose();
    renderer.dispose();
    canvas.remove();
    choices.replaceChildren();
    meters.replaceChildren();
  };
}
