// Separate modes started from the menu. Exploration has no goals or danger.
export const arcade = {
  race: {
    title: ["Street", "Racing"],
    tag: "FUTURE CIVILIZATION　 CLOSED ROADS",
    about:
      "Follow the arrows through every corner gate. Your best lap returns as a ghost. Slide with the handbrake to build a drift chain, and bank it by straightening up without a crash.",
    keys: "W/S or arrows to drive and brake · A/D to steer · N or Shift for nitro · Space for the handbrake · R returns to the last gate",
    touch:
      "Steer and accelerate with the stick. Hold Drift to slide or Nitro to boost.",
    button: "Drift",
  },
  surf: {
    title: ["Train", "Surfer"],
    tag: "FUTURE CIVILIZATION　 VIADUCT LINE",
    about:
      "Run three tracks to the end of the line. Change lanes, jump low barriers, slide under gantries and take the ramps to run along carriage roofs. A hit costs one of three lives.",
    keys: "A/D or arrows to change track · W or Space to jump · S to slide",
    touch: "Swipe left or right to change track, up to jump and down to slide.",
    button: "",
  },
  escape: {
    title: ["Eruption", "Escape"],
    tag: "JURASSIC EARTH　 EMBER PEAK",
    about:
      "Ride from the crater rim to the valley before the lava reaches you. Jump cracks and logs, steer round rocks and leave the glowing circles before the bombs land.",
    keys: "W to sprint · A/D to steer · S to slow · Space to jump · R to look back",
    touch: "Push the stick up to sprint and sideways to steer. Tap Jump.",
    button: "Jump",
  },
} as const;
export type ModeKey = keyof typeof arcade;
export const modeLinks = [
  ["race", "Street Racing"],
  ["surf", "Train Surfer"],
  ["escape", "Eruption Escape"],
  ["hunt", "Dino Survival"],
] as const;
export function modeOf(search: string) {
  const w = new URLSearchParams(search).get("world") ?? "";
  if (w === "zombie" || w === "hunt") return w;
  return w in arcade ? (w as ModeKey) : undefined;
}
