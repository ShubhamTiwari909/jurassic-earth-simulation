// The pictures of the phone camera that hang at home, and the two sheets that
// show them and the paper over the paused city.
import type { Game } from "./heat";
import { paper, host as reader, type Story } from "./gossip";

export type Print = { src: string; text: string };
const key = "wb-wall";
export const places = 8;
// Whatever the browser kept, without anything that is no picture.
export function tidy(raw: unknown): Print[] {
  return (Array.isArray(raw) ? raw : [])
    .filter(
      (q): q is Print =>
        !!q &&
        typeof q.src === "string" &&
        q.src.startsWith("data:image/jpeg;base64,") &&
        q.src.length < 200000 &&
        typeof q.text === "string",
    )
    .slice(0, places)
    .map(({ src, text }) => ({ src, text: text.slice(0, 60) }));
}
export function album() {
  let list: Print[] = [],
    version = 0;
  try {
    list = tidy(JSON.parse(localStorage.getItem(key) ?? "[]"));
  } catch {}
  function store() {
    version++;
    // Fewer pictures rather than none when the browser has no room left.
    for (;;)
      try {
        return localStorage.setItem(key, JSON.stringify(list));
      } catch {
        if (!list.length) return;
        list.pop();
      }
  }
  return {
    get list() {
      return list;
    },
    get version() {
      return version;
    },
    // The newest first. The oldest one makes room.
    add(source: HTMLCanvasElement, text: string) {
      const small = document.createElement("canvas"),
        g = small.getContext("2d");
      if (!g) return;
      small.width = 480;
      small.height = 288;
      const k = Math.max(480 / source.width, 288 / source.height),
        w = source.width * k,
        h = source.height * k;
      g.drawImage(source, (480 - w) / 2, (288 - h) / 2, w, h);
      list = tidy([
        { src: small.toDataURL("image/jpeg", 0.72), text },
        ...list,
      ]);
      store();
    },
    drop(i: number) {
      list = list.filter((_, k) => k !== i);
      store();
    },
  };
}
export type Album = ReturnType<typeof album>;

// The picture above the first story, drawn from its mood.
export function sketch(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  story: Story,
) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, story.tone === "bad" ? "#6d6a63" : "#aaa69a");
  sky.addColorStop(1, "#d8d3c4");
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  // The same story always shows the same street.
  let seed = [...story.head].reduce(
    (n, c) => (n * 31 + c.charCodeAt(0)) | 0,
    7,
  );
  const roll = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (const [tone, top, wide] of [
    ["#8b887d", 0.62, 0.09],
    ["#55534c", 0.45, 0.13],
  ] as const)
    for (let u = -0.05; u < 1.05;) {
      const b = wide * (0.6 + roll() * 0.8),
        t = h * top * (0.5 + roll() * 0.7);
      g.fillStyle = tone;
      g.fillRect(x + u * w, y + h * 0.82 - t, b * w, t);
      g.fillStyle = "#d8d3c455";
      for (let i = 0; i < 9; i++)
        g.fillRect(
          x + (u + b * (0.15 + 0.3 * (i % 3))) * w,
          y + h * 0.82 - t * (0.9 - 0.25 * Math.floor(i / 3)),
          b * w * 0.12,
          h * 0.035,
        );
      u += b + 0.01;
    }
  g.fillStyle = "#34332f";
  g.fillRect(x, y + h * 0.82, w, h * 0.18);
  const cx = x + w * (0.3 + roll() * 0.35),
    base = y + h * 0.9;
  if (story.tone === "good") {
    // Somebody waves.
    g.fillStyle = "#1c1b19";
    g.beginPath();
    g.arc(cx, base - h * 0.4, h * 0.055, 0, 7);
    g.fill();
    g.fillRect(cx - h * 0.055, base - h * 0.34, h * 0.11, h * 0.2);
    g.fillRect(cx - h * 0.05, base - h * 0.16, h * 0.04, h * 0.17);
    g.fillRect(cx + h * 0.01, base - h * 0.16, h * 0.04, h * 0.17);
    g.lineWidth = h * 0.035;
    g.strokeStyle = "#1c1b19";
    g.beginPath();
    g.moveTo(cx + h * 0.05, base - h * 0.32);
    g.lineTo(cx + h * 0.16, base - h * 0.47);
    g.moveTo(cx - h * 0.05, base - h * 0.32);
    g.lineTo(cx - h * 0.12, base - h * 0.17);
    g.stroke();
  } else {
    // A low car, and speed lines behind it when it ran from the police.
    const l = h * 0.62;
    g.fillStyle = "#1c1b19";
    g.beginPath();
    g.moveTo(cx - l / 2, base);
    g.lineTo(cx - l / 2, base - l * 0.17);
    g.lineTo(cx - l * 0.2, base - l * 0.2);
    g.lineTo(cx - l * 0.05, base - l * 0.33);
    g.lineTo(cx + l * 0.2, base - l * 0.33);
    g.lineTo(cx + l * 0.34, base - l * 0.19);
    g.lineTo(cx + l / 2, base - l * 0.14);
    g.lineTo(cx + l / 2, base);
    g.fill();
    for (const s of [-0.3, 0.3]) {
      g.beginPath();
      g.arc(cx + s * l, base, l * 0.09, 0, 7);
      g.fill();
    }
    if (story.tone === "bad") {
      g.strokeStyle = "#1c1b1988";
      g.lineWidth = h * 0.012;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(cx - l * 0.6, base - l * 0.07 * i);
        g.lineTo(cx - l * (0.8 + roll() * 0.5), base - l * 0.07 * i);
        g.stroke();
      }
    }
  }
  // Coarse dots, as in print.
  g.fillStyle = "#00000012";
  const dot = Math.max(3, h / 60);
  for (let i = 0; i * dot < w; i++)
    for (let j = i % 2; j * dot < h; j += 2)
      g.fillRect(x + i * dot, y + j * dot, dot * 0.7, dot * 0.7);
  g.restore();
}

export function sheets(
  host: HTMLElement,
  signal: AbortSignal,
  photos: Album,
  close: () => void,
) {
  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text = "",
    inside?: HTMLElement,
  ) => {
    const e = document.createElement(tag);
    e.textContent = text;
    inside?.append(e);
    return e;
  };
  const box = make("div");
  box.id = "sheet";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  host.append(box);
  let kind: "paper" | "wall" | undefined;
  function leave() {
    const b = make("button", "Close");
    b.className = "leave";
    b.addEventListener("click", close, { signal });
    return b;
  }
  function front(game: Game) {
    const { press } = game.talk,
      page = make("article"),
      [first, ...rest] = press,
      lead = first ?? {
        head: "Nothing happened",
        line: "Our reporters went out and came back. If you do something, we will write about it.",
        tone: "odd" as const,
      };
    make("h2", paper, page);
    make(
      "p",
      "Edited by " + reader + " · Fifteen credits, or one good story",
      page,
    ).className = "date";
    make("h3", lead.head, page);
    const picture = make("canvas", "", page);
    picture.width = 720;
    picture.height = 300;
    picture.setAttribute("aria-hidden", "true");
    const g = picture.getContext("2d");
    if (g) sketch(g, 0, 0, 720, 300, lead);
    make("p", lead.line, page).className = "lead";
    const more = make("div", "", page);
    for (const q of rest) {
      const s = make("section", "", more);
      make("h4", q.head, s);
      make("p", q.line, s);
    }
    box.replaceChildren(page, leave());
    box.setAttribute("aria-label", paper);
  }
  function wall() {
    const page = make("article");
    make("h2", "Photo wall", page);
    make(
      "p",
      photos.list.length
        ? "The last " + places + " pictures of your phone hang here."
        : "Nothing hangs here yet. Take pictures with the camera of your phone.",
      page,
    ).className = "date";
    const rows = make("div", "", page);
    photos.list.forEach((q, i) => {
      const f = make("figure", "", rows),
        img = make("img", "", f);
      img.src = q.src;
      img.alt = "Photo: " + q.text;
      make("figcaption", q.text, f);
      const b = make("button", "Take down", f);
      b.setAttribute("aria-label", "Take down: " + q.text);
      b.addEventListener(
        "click",
        () => {
          photos.drop(i);
          wall();
        },
        { signal },
      );
    });
    box.replaceChildren(page, leave());
    box.setAttribute("aria-label", "Photo wall");
  }
  return {
    get open() {
      return !box.hidden;
    },
    show(game: Game, what: "paper" | "wall") {
      kind = what;
      box.className = what;
      if (what === "paper") front(game);
      else wall();
      box.hidden = false;
      box.querySelector<HTMLButtonElement>(".leave")?.focus();
    },
    hide() {
      if (!kind) return;
      kind = undefined;
      box.hidden = true;
      box.replaceChildren();
    },
  };
}
