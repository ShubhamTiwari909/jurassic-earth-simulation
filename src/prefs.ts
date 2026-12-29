// What the player set for every mode: how hard it is, how fast the view
// turns, the size of the text and which key does what. Kept in this browser.
export const prefsKey = "wb-prefs";
export const levels = ["easy", "normal", "hard"] as const;
export type Level = (typeof levels)[number];
export type Prefs = {
  level: Level;
  // Speed of the view, and whether up is down.
  look: number;
  flip: boolean;
  text: number;
  // Pictures a second in the corner.
  rate: boolean;
  // The key on the keyboard for a key of the game, only where they differ.
  keys: Record<string, { code: string; label: string }>;
};
// Keys that can move, by the code the game listens to.
export const actions: [code: string, name: string][] = [
  ["KeyW", "Forward"],
  ["KeyS", "Back"],
  ["KeyA", "Left"],
  ["KeyD", "Right"],
  ["Space", "Jump or handbrake"],
  ["ShiftLeft", "Run"],
  ["KeyE", "Use, get in and out"],
  ["KeyF", "Fire, or a stunt"],
  ["KeyR", "Reload, or ride"],
  ["KeyQ", "Next gun"],
  ["KeyC", "Crouch or sink"],
  ["KeyV", "Roll, strike or view"],
  ["KeyG", "Throw or grapple"],
  ["KeyN", "Nitro"],
  ["KeyT", "Phone, or a trap"],
  ["KeyX", "Crew"],
  ["KeyB", "Radio, or build"],
  ["KeyJ", "Jobs"],
  ["KeyL", "Lamp"],
  ["KeyH", "Hop, or swap"],
  ["KeyP", "Photo"],
  ["KeyY", "Plan"],
];
// Everything else keeps its place: the menu, numbers and arrows, and keys
// that belong to the browser.
export const movable = (code: string) =>
  /^(Key[A-LN-Z]|Space|ShiftLeft|Semicolon|Quote|Comma|Period|Slash|Backslash|IntlBackslash|Backquote|BracketLeft|BracketRight|Minus|Equal)$/.test(
    code,
  );
export const plain = (code: string) =>
  code.startsWith("Key")
    ? code[3]
    : ({
        Space: "Space",
        ShiftLeft: "Shift",
        Semicolon: ";",
        Quote: "'",
        Comma: ",",
        Period: ".",
        Slash: "/",
        Backslash: "\\",
        IntlBackslash: "<",
        Backquote: "`",
        BracketLeft: "[",
        BracketRight: "]",
        Minus: "-",
        Equal: "=",
      }[code] ?? code);
const standard = (): Prefs => ({
  level: "normal",
  look: 1,
  flip: false,
  text: 1,
  rate: false,
  keys: {},
});
export const sizes = [1, 1.15, 1.3];
// Reads whatever was stored. Anything strange falls back to the standard.
export function read(raw: string | null | undefined): Prefs {
  const out = standard();
  let q: Partial<Prefs>;
  try {
    q = JSON.parse(raw ?? "null") ?? {};
  } catch {
    return out;
  }
  if (typeof q !== "object") return out;
  if (levels.includes(q.level as Level)) out.level = q.level as Level;
  if (Number.isFinite(q.look))
    out.look = Math.max(0.3, Math.min(2.5, q.look as number));
  out.flip = q.flip === true;
  if (sizes.includes(q.text as number)) out.text = q.text as number;
  out.rate = q.rate === true;
  const used = new Set<string>();
  for (const [key, to] of Object.entries(q.keys ?? {})) {
    if (!movable(key) || !movable(to?.code) || used.has(to.code)) continue;
    used.add(to.code);
    out.keys[key] = {
      code: to.code,
      label:
        typeof to.label === "string" && [...to.label].length === 1
          ? to.label
          : plain(to.code),
    };
  }
  // Every key that was taken has to be given back somewhere, or two actions
  // would share one.
  const taken = Object.values(out.keys).map((k) => k.code);
  if (
    taken.length !== Object.keys(out.keys).length ||
    taken.some((c) => !(c in out.keys))
  )
    out.keys = {};
  return out;
}
let now = standard();
if (typeof localStorage !== "undefined")
  try {
    now = read(localStorage.getItem(prefsKey));
  } catch {}
export const prefs = () => now;
export function change(next: Partial<Prefs>) {
  now = { ...now, ...next };
  try {
    localStorage.setItem(prefsKey, JSON.stringify(now));
  } catch {}
  show();
  if (typeof window !== "undefined")
    window.dispatchEvent(new CustomEvent("wb-prefs"));
}
// Damage to the player, and seconds on the clock of a job.
export const pain = (level: Level) =>
    ({ easy: 0.55, normal: 1, hard: 1.4 })[level],
  leisure = (level: Level) => ({ easy: 1.4, normal: 1, hard: 0.88 })[level];

// --- keys ---
const held = (keys: Prefs["keys"], action: string) =>
  keys[action] ?? { code: action, label: plain(action) };
// Two actions change places, so that no key is ever lost.
export function swap(
  keys: Prefs["keys"],
  action: string,
  code: string,
  label = plain(code),
): Prefs["keys"] {
  const out = { ...keys },
    old = held(keys, action),
    // What that key did until now.
    other =
      Object.keys(keys).find((k) => keys[k].code === code) ??
      (keys[code] ? undefined : code);
  if (old.code === code || !movable(code)) return out;
  out[action] = { code, label };
  if (other) out[other] = old;
  for (const k of Object.keys(out)) if (out[k].code === k) delete out[k];
  return out;
}
// The key of the game behind a key of the keyboard.
export const meant = (keys: Prefs["keys"], code: string) =>
  Object.keys(keys).find((k) => keys[k].code === code) ?? code;
// The name of the key for an action, given by its standard letter.
export const cap = (name: string) => {
  const code = name === "Space" ? name : "Key" + name;
  return held(now.keys, code).label;
};
// Texts such as "E · " or "A / D · Turn" with the player's own keys.
export const keyed = (text: string) =>
  Object.keys(now.keys).length
    ? text.replace(/\b(Space|[A-Z])\b(?=(?: \/ (?:Space|[A-Z]))* ·)/g, (k) =>
        cap(k),
      )
    : text;
let grabbing: ((e: KeyboardEvent) => void) | undefined;
// The next key press goes to the settings instead of the game.
export const grab = (f?: (e: KeyboardEvent) => void) => void (grabbing = f);
function translate(e: KeyboardEvent) {
  // Controllers and this function itself speak the language of the game.
  if (!e.isTrusted) return;
  if (grabbing && e.type === "keydown") {
    e.preventDefault();
    e.stopImmediatePropagation();
    return grabbing(e);
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const on = e.target as HTMLElement | null;
  if (on?.closest?.("[data-modal], input, select, textarea")) return;
  const code = meant(now.keys, e.code);
  if (code === e.code) return;
  e.stopImmediatePropagation();
  const next = new KeyboardEvent(e.type, {
    code,
    key: code === "Space" ? " " : plain(code).toLowerCase(),
    repeat: e.repeat,
    shiftKey: e.shiftKey,
    bubbles: true,
    cancelable: true,
  });
  (e.target ?? window).dispatchEvent(next);
  if (next.defaultPrevented || e.code === "Space") e.preventDefault();
}
// --- what shows on the page ---
let meter: HTMLElement | undefined;
function show() {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.text = String(sizes.indexOf(now.text));
  if (!now.rate) {
    meter?.remove();
    meter = undefined;
    return;
  }
  if (meter) return;
  const box = document.createElement("div");
  meter = box;
  box.id = "rate";
  box.textContent = "…";
  document.body.append(box);
  let n = 0,
    since = performance.now();
  const count = (t: number) => {
    if (meter !== box) return;
    n++;
    if (t - since > 500) {
      box.textContent = Math.round((n * 1000) / (t - since)) + " FPS";
      n = 0;
      since = t;
    }
    requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
}
let begun = false;
export function begin() {
  if (begun || typeof window === "undefined") return;
  begun = true;
  // Before any game listens.
  window.addEventListener("keydown", translate, true);
  window.addEventListener("keyup", translate, true);
  show();
}
