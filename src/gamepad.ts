// Game controllers with the standard layout. Buttons press the same keys as a
// keyboard, so every mode keeps one set of rules for its controls.
type Press = string | ((down: boolean) => string | void);
export type Layout = {
  // By standard button number.
  buttons: Record<number, Press>;
  // Whether the triggers work as pedals and add to the forward axis.
  pedals?: () => boolean;
  // Pixels a second that a full push of the right stick looks around.
  look?: number;
  help: string;
};
// A stick rests a little off centre. Beyond that, gentle pushes stay gentle.
export function eased(x: number, y: number, rest = 0.16) {
  const n = Math.hypot(x, y);
  if (n < rest) return [0, 0];
  const k = Math.min(1, (n - rest) / (0.96 - rest)) / n;
  return [x * k, y * k];
}
export const layouts = {
  explore: {
    buttons: {
      0: "Space",
      1: "KeyC",
      2: "KeyE",
      3: "KeyR",
      4: "KeyF",
      5: "KeyG",
      8: "KeyP",
      10: "ShiftLeft",
      11: "KeyV",
      14: "KeyB",
      15: "KeyH",
    },
    pedals: () => true,
    look: 520,
    help: "Left stick to move, right stick to look · A jump or brake · B crouch · X interact · Y ride · LB stunt · RB grapple · Triggers to drive · D-pad left for the radio, right to hop · Press the left stick to hurry · Start for menu",
  },
  drive: {
    buttons: {
      0: "Space",
      1: "KeyS",
      2: "KeyN",
      3: "KeyR",
      5: "KeyN",
    },
    pedals: () => true,
    help: "Left stick to steer · Triggers for throttle and brake · A drift or jump · X or RB nitro · Y last gate or look back · Start for menu",
  },
  fight: {
    buttons: {
      0: "Space",
      1: "KeyC",
      3: "KeyQ",
      4: "KeyG",
      5: "KeyV",
      7: "KeyF",
      8: "KeyL",
      10: "ShiftLeft",
      11: "KeyR",
      13: "KeyH",
    },
    look: 900,
    help: "Left stick to move, right stick to aim · RT fire · LT sights · A jump · B crouch · X use, or reload · Y next weapon · RB swing · LB throw · D-pad to build or choose a perk · Back lamp · Start for menu",
  },
} satisfies Record<string, Layout>;
export function gamepad(
  host: HTMLElement,
  signal: AbortSignal,
  layout: Layout,
  stick: { forward: number; right: number },
  look: (dx: number, dy: number) => void = () => {},
  // The controller of somebody else.
  other: () => number | undefined = () => undefined,
) {
  const held = new Map<number, string>();
  let pressed: boolean[] = [],
    steering = false,
    frame = 0,
    last = 0,
    nudged = 0,
    id = -1;
  const menu = host.querySelector<HTMLElement>("main")!,
    help = host.querySelector<HTMLElement>(".pads");
  const key = (type: string, code: string) =>
    window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  function release() {
    for (const code of held.values()) key("keyup", code);
    held.clear();
    for (const press of Object.values(layout.buttons) as Press[])
      if (typeof press === "function") press(false);
    if (steering) stick.forward = stick.right = 0;
    steering = false;
  }
  // A panel in front of the menu takes over.
  const root = () =>
    document.querySelector<HTMLElement>("[data-modal]") ?? menu;
  // Buttons of the open menu that a player can reach, in reading order.
  const stops = () =>
    [...root().querySelectorAll<HTMLElement>("button, summary")].filter(
      (e) => !(e as HTMLButtonElement).disabled && e.getClientRects().length,
    );
  function focus(e?: HTMLElement) {
    root().querySelector("[data-chosen]")?.removeAttribute("data-chosen");
    e?.setAttribute("data-chosen", "");
    e?.scrollIntoView({ block: "nearest" });
  }
  const chosen = () => {
    const e = root().querySelector<HTMLElement>("[data-chosen]");
    return e?.getClientRects().length ? e : undefined;
  };
  // The closest button in the pushed direction. Sideways distance counts more.
  function move(x: number, y: number) {
    const list = stops(),
      from = chosen() ?? root().querySelector<HTMLElement>("#go") ?? list[0];
    if (!from || !chosen()) return focus(from ?? list[0]);
    const a = from.getBoundingClientRect(),
      at = [a.x + a.width / 2, a.y + a.height / 2];
    let best: HTMLElement | undefined,
      near = Infinity;
    for (const e of list) {
      const b = e.getBoundingClientRect(),
        dx = b.x + b.width / 2 - at[0],
        dy = b.y + b.height / 2 - at[1],
        ahead = dx * x + dy * y,
        aside = Math.abs(dx * y) + Math.abs(dy * x);
      if (e === from || ahead < 6 || aside > ahead * 4 + 60) continue;
      if (ahead + aside * 2.2 < near) {
        near = ahead + aside * 2.2;
        best = e;
      }
    }
    if (best) focus(best);
  }
  function poll(now: number) {
    frame = requestAnimationFrame(poll);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const not = other(),
      pads = [...(navigator.getGamepads?.() ?? [])].filter(
        (p) => p?.connected && p.index !== not,
      ),
      pad = pads.find((p) => p?.index === id) ?? pads[0];
    if (!pad) {
      id = -1;
      if (held.size || steering || pressed.length) release();
      pressed = [];
      return;
    }
    id = pad.index;
    const down = pad.buttons.map((b) => b.pressed || b.value > 0.45),
      hit = (n: number) => down[n] && !pressed[n];
    const [x, y] = eased(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
    if (!menu.hidden) {
      release();
      const side = Number(down[15]) - Number(down[14]) || Math.round(x),
        rise = Number(down[13]) - Number(down[12]) || Math.round(y);
      if (!side && !rise) nudged = 0;
      else if (now - nudged > (nudged ? 190 : 0)) {
        nudged = now + (nudged ? 0 : 160);
        if (rise) move(0, rise);
        else move(side, 0);
      }
      if (hit(0))
        (chosen() ?? root().querySelector<HTMLElement>("#go, .done"))?.click();
      if (hit(1)) root().querySelector<HTMLElement>(".done")?.click();
      if (hit(9) && root() === menu)
        menu.querySelector<HTMLElement>("#go")?.click();
      pressed = down;
      return;
    }
    if (hit(9)) {
      pressed = down;
      release();
      key("keydown", "Escape");
      key("keyup", "Escape");
      return;
    }
    for (const [n, press] of Object.entries(layout.buttons) as [
      string,
      Press,
    ][]) {
      const i = Number(n);
      if (down[i] === !!pressed[i]) continue;
      if (down[i]) {
        const code = typeof press === "function" ? press(true) : press;
        if (!code) continue;
        held.set(i, code);
        key("keydown", code);
      } else {
        if (typeof press === "function") press(false);
        const code = held.get(i);
        held.delete(i);
        if (code && ![...held.values()].includes(code)) key("keyup", code);
      }
    }
    pressed = down;
    const pedal = layout.pedals?.()
      ? (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0)
      : 0;
    const forward = Math.max(-1, Math.min(1, pedal - y));
    // Leave the touch stick alone while the controller rests.
    if (forward || x || steering) {
      stick.forward = forward;
      stick.right = x;
      steering = !!(forward || x);
    }
    const [u, v] = eased(pad.axes[2] ?? 0, pad.axes[3] ?? 0),
      rate = (layout.look ?? 0) * dt * (0.35 + 0.65 * Math.hypot(u, v));
    if (rate && (u || v)) look(u * rate, v * rate * 0.75);
  }
  function wake() {
    if (help) {
      help.hidden = false;
      help.textContent = "Controller · " + layout.help;
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(poll);
  }
  window.addEventListener("gamepadconnected", wake, { signal });
  window.addEventListener(
    "gamepaddisconnected",
    () => {
      if ([...navigator.getGamepads()].some((p) => p?.connected)) return;
      cancelAnimationFrame(frame);
      frame = 0;
      id = -1;
      pressed = [];
      release();
      if (help) help.hidden = true;
      // Nobody is steering any more.
      if (!menu.hidden) return;
      key("keydown", "Escape");
      key("keyup", "Escape");
    },
    { signal },
  );
  signal.addEventListener("abort", () => cancelAnimationFrame(frame));
  // A page reload keeps the controller without a new event.
  if ([...(navigator.getGamepads?.() ?? [])].some((p) => p?.connected)) wake();
  return {
    get id() {
      return id;
    },
    // Short shake, where the browser and the controller support it.
    rumble(strength: number, ms = 160) {
      if (id < 0) return;
      const pad = navigator.getGamepads()[id];
      pad?.vibrationActuator
        ?.playEffect?.("dual-rumble", {
          duration: ms,
          strongMagnitude: Math.min(1, strength),
          weakMagnitude: Math.min(1, strength * 0.7),
        })
        ?.catch(() => {});
    },
  };
}
