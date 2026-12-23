// The chain counter, the level bar and the three perk cards.
import * as T from "three";
import { chainTime, needed, perks, type growth } from "./perks";

type Rise = ReturnType<typeof growth>;
export type Arc = {
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
  life: number;
};
export function perksView(
  host: HTMLElement,
  scene: T.Scene,
  rise: Rise,
  touch: boolean,
  signal: AbortSignal,
) {
  const make = (id: string, tag = "div") => {
    const e = document.createElement(tag);
    e.id = id;
    e.hidden = true;
    host.appendChild(e);
    return e;
  };
  const chain = make("chain"),
    shout = make("shout"),
    bar = make("rise"),
    cards = make("cards");
  chain.innerHTML = "<b></b><span></span><i></i>";
  bar.innerHTML = "<i></i><span></span>";
  cards.setAttribute("role", "group");
  cards.setAttribute("aria-label", "Choose a perk");
  const [times, count, fuse] = [...chain.children] as HTMLElement[],
    [fill, level] = [...bar.children] as HTMLElement[];
  let dealt = "",
    last = 0,
    bump = 0;
  // Time slows for a moment so that the cards can be read.
  let focus = 0;
  function pick(n: number) {
    if (cards.hidden || !rise.pick(n)) return false;
    focus = 0;
    return true;
  }
  cards.addEventListener(
    "click",
    (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (b) pick(Number(b.dataset.n));
    },
    { signal },
  );
  const points = new Float32Array(16 * 9 * 6),
    g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(points, 3));
  const lines = new T.LineSegments(
    g,
    new T.LineBasicMaterial({
      color: 0x9fe8ff,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  return {
    pick,
    // The speed of time while cards are open.
    pace(dt: number) {
      if (!rise.state.offer.length || focus <= 0) return 1;
      focus -= dt;
      return 0.2;
    },
    update(dt: number, paused: boolean, arcs: Arc[]) {
      const s = rise.state;
      bar.hidden = paused;
      fill.style.transform = `scaleX(${Math.min(1, s.xp / needed(s.level))})`;
      level.textContent = "LV " + (s.level + 1);
      chain.hidden = paused || s.chain < 2;
      if (s.chain !== last) {
        if (s.chain > last) bump = 1;
        last = s.chain;
        times.textContent = "×" + rise.worth;
        count.textContent = s.chain + " kills";
        chain.dataset.heat = String(rise.worth);
      }
      bump = Math.max(0, bump - dt * 6);
      times.style.transform = `scale(${1 + bump * 0.35})`;
      fuse.style.transform = `scaleX(${Math.max(0, s.left / chainTime)})`;
      shout.hidden = paused || s.called > 1.8;
      if (!shout.hidden) {
        shout.textContent = s.call;
        shout.style.opacity = String(Math.min(1, (1.8 - s.called) * 2));
      }
      const deal = s.offer.join() + ":" + s.level + ":" + s.waiting;
      if (deal !== dealt) {
        dealt = deal;
        focus = s.offer.length ? 6 : 0;
        cards.replaceChildren(
          ...s.offer.map((id, n) => {
            const p = perks[id],
              b = document.createElement("button"),
              own = s.owned[id];
            b.dataset.n = String(n);
            const part = (tag: string, text: string) => {
              const e = document.createElement(tag);
              e.textContent = text;
              b.appendChild(e);
            };
            part("i", p.icon);
            part("strong", p.name + (own ? " " + "I".repeat(own + 1) : ""));
            part("span", p.text);
            if (!touch) part("kbd", String(n + 1));
            return b;
          }),
        );
      }
      cards.hidden = paused || !s.offer.length;
      // Jagged sparks between shocked zombies.
      let n = 0;
      for (const a of arcs.slice(-16))
        for (let k = 0; k < 9; k++)
          for (const f of [k / 9, (k + 1) / 9]) {
            const wild = f > 0 && f < 1 ? 0.16 : 0,
              shake = (i: number) =>
                Math.sin(f * 91 + i * 17 + Math.floor(a.life * 30) * 3) * wild;
            points[n++] = a.from.x + (a.to.x - a.from.x) * f + shake(1);
            points[n++] = a.from.y + (a.to.y - a.from.y) * f + shake(2);
            points[n++] = a.from.z + (a.to.z - a.from.z) * f + shake(3);
          }
      lines.visible = n > 0;
      if (n) {
        g.setDrawRange(0, n / 3);
        g.attributes.position.needsUpdate = true;
      }
    },
    // What was picked, for the pause menu.
    list: () =>
      rise.state.owned
        .flatMap((n, i) => (n ? [perks[i].name + (n > 1 ? " " + n : "")] : []))
        .join(" · "),
  };
}
