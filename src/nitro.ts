import { keyed } from "./prefs";
import type { motion } from "./driving";
export type Tank = Pick<ReturnType<typeof motion>, "nitro" | "boosting">;

export function nitroControl(
  host: HTMLElement,
  signal: AbortSignal,
  touch: boolean,
  keys: Set<string>,
) {
  const button = document.createElement("button");
  button.type = "button";
  button.id = "nitro";
  button.hidden = true;
  button.classList.toggle("touchBoost", touch);
  button.setAttribute("aria-label", "Hold for nitro");
  host.append(button);
  let pointer: number | undefined;
  button.addEventListener(
    "pointerdown",
    (e) => {
      if (pointer !== undefined) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
    },
    { signal },
  );
  function up(e: PointerEvent) {
    if (pointer === e.pointerId) pointer = undefined;
  }
  for (const event of [
    "lostpointercapture",
    "pointerup",
    "pointercancel",
  ] as const)
    button.addEventListener(event, up, { signal });
  signal.addEventListener("abort", () => button.remove(), { once: true });
  return {
    held: () =>
      pointer !== undefined ||
      keys.has("KeyN") ||
      keys.has("ShiftLeft") ||
      keys.has("ShiftRight"),
    show(tank?: Tank) {
      button.hidden = !tank;
      if (!tank) {
        pointer = undefined;
        return;
      }
      const pct = Math.ceil(tank.nitro * 100);
      const text = (touch ? "" : keyed("N · ")) + "Nitro " + pct + "%";
      if (text !== button.textContent) {
        button.textContent = text;
        button.style.setProperty("--fuel", pct + "%");
      }
      button.classList.toggle("firing", tank.boosting);
    },
  };
}
