// The speed test: four scenes of Crosstown Heat, about fifty seconds, always
// the same. The result stays on the device until the player copies it.
import { choose, type Quality } from "./quality";
import { roof, towerX, towerZ } from "./lookout";
export const scenes = [
  { name: "Street by day", clock: 160, x: -97.7, z: 330, drive: true },
  { name: "Street at night", clock: 530, x: 102.3, z: 330, drive: true },
  { name: "Square in the rain", clock: 345, x: 0, z: 60 },
  { name: "Over the roofs", clock: 160, x: towerX, z: towerZ, y: roof },
] as const;
const settle = 3,
  measure = 10;
export type Line = { name: string; mean: number; low: number; worst: number };
// Pictures a second on average, in the slowest hundredth, and the longest
// wait in milliseconds. Averages come from the time, not from the rates.
export function sum(name: string, ms: number[]): Line {
  if (!ms.length) return { name, mean: 0, low: 0, worst: 0 };
  const total = ms.reduce((a, b) => a + b, 0),
    slow = ms.slice().sort((a, b) => b - a),
    part = slow.slice(0, Math.max(1, Math.round(ms.length / 100)));
  return {
    name,
    mean: Math.round((1000 * ms.length) / total),
    low: Math.round((1000 * part.length) / part.reduce((a, b) => a + b, 0)),
    worst: Math.round(slow[0]),
  };
}
const tiers = ["low", "medium", "high", "ultra"] as const;
// What to tell the player, and the quality that suits the device.
export function verdict(lines: Line[], tier: string): [string, Quality] {
  const mean = Math.min(...lines.map((l) => l.mean)),
    low = Math.min(...lines.map((l) => l.low)),
    i = Math.max(0, tiers.indexOf(tier as (typeof tiers)[number]));
  if (mean >= 57 && low >= 40)
    return i < 3
      ? ["Very smooth. This device can probably do more.", tiers[i + 1]]
      : ["Very smooth, at the highest quality.", tiers[i]];
  if (mean >= 40) return ["Smooth. This quality suits the device.", tiers[i]];
  if (mean >= 27)
    return [
      i ? "Playable. One step lower will feel better." : "Playable.",
      tiers[Math.max(0, i - 1)],
    ];
  return [
    i
      ? "Too slow at this quality."
      : "Slow, even at the lowest quality. Close other programs and tabs, or plug the device in.",
    tiers[Math.max(0, i - 1)],
  ];
}
export function bench(
  host: HTMLElement,
  gl: WebGL2RenderingContext | WebGLRenderingContext,
  tier: string,
) {
  let i = 0,
    t = 0,
    yaw = 0,
    entered = -1,
    frames: number[] = [],
    done = false;
  const lines: Line[] = [],
    note = document.createElement("div");
  note.id = "bench";
  note.setAttribute("role", "status");
  host.append(note);
  function report() {
    const info = gl.getExtension("WEBGL_debug_renderer_info"),
      card = String(
        gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      ),
      [text, next] = verdict(lines, tier),
      size = gl.drawingBufferWidth + " × " + gl.drawingBufferHeight,
      rows = lines.map(
        (l) =>
          l.name +
          ": " +
          l.mean +
          " FPS, slowest " +
          l.low +
          ", longest wait " +
          l.worst +
          " ms",
      ),
      all = [
        "Worlds Beyond speed test",
        "Quality: " + tier + ", picture " + size,
        "Screen: " +
          innerWidth +
          " × " +
          innerHeight +
          " at " +
          devicePixelRatio,
        "Graphics: " + card,
        ...rows,
      ].join("\n");
    note.replaceChildren();
    note.classList.add("done");
    note.dataset.modal = "";
    const add = (tag: string, words: string) => {
      const e = document.createElement(tag);
      e.textContent = words;
      note.append(e);
      return e;
    };
    add("b", text);
    add("pre", all);
    add("button", "Copy result").onclick = async (e) => {
      const button = e.target as HTMLElement;
      try {
        await navigator.clipboard.writeText(all);
        button.textContent = "Copied";
      } catch {
        button.textContent = "Select the text above to copy it";
      }
    };
    if (next !== tier)
      add("button", "Test again with " + next + " quality").onclick = () => {
        choose(next);
        go(next);
      };
    add("button", "Back to the game").onclick = () =>
      (location.search = "?world=heat");
  }
  return {
    get done() {
      return done;
    },
    get scene() {
      return scenes[i];
    },
    // Whether a scene just began, so that the view can set it up.
    get fresh() {
      if (done || entered === i) return false;
      entered = i;
      return true;
    },
    // Somebody looked away. The scene starts over.
    again() {
      frames = [];
      t = 0;
      entered = -1;
    },
    tick(ms: number, busy: boolean) {
      if (done) return;
      t += ms / 1000;
      // The place has to be there first, but nobody waits forever.
      if (t < settle || (busy && t < settle + 6 && !frames.length)) return;
      if (!frames.length) t = settle;
      frames.push(ms);
      const left =
        (scenes.length - i - 1) * (settle + measure) + settle + measure - t;
      note.textContent =
        "Speed test · " +
        scenes[i].name +
        " · " +
        Math.max(1, Math.round(left)) +
        " s left";
      if (t < settle + measure) return;
      lines.push(sum(scenes[i].name, frames));
      frames = [];
      t = 0;
      yaw = 0;
      if (++i < scenes.length) return;
      i--;
      done = true;
      report();
    },
    // Drives up the street, or looks around once.
    steer(dt: number) {
      const s = scenes[i];
      if (!("drive" in s)) yaw += (dt * Math.PI * 2) / (settle + measure);
      return { yaw, forward: "drive" in s ? 0.55 : 0 };
    },
  };
}
export function go(tier: string) {
  location.search =
    "?world=heat&test=speed&fixedQuality&quality=" + encodeURIComponent(tier);
}
