// Separate modes started from the menu. Exploration has no goals or danger.
export const arcade = {
  race: {
    title: ["Street", "Racing"],
    tag: "FUTURE CIVILIZATION　 CLOSED ROADS",
    about:
      "Follow the arrows through every corner gate. Your best lap returns as a ghost. Slide with the handbrake to build a drift chain, and bank it by straightening up without a crash. In a knockout the last car over the line leaves after every lap. A drift event gives you 90 seconds to score.",
    keys: "W/S or arrows to drive and brake · A/D to steer · N or Shift for nitro · Space for the handbrake · R returns to the last gate",
    touch:
      "Steer and accelerate with the stick. Hold Drift to slide or Nitro to boost.",
    button: "Drift",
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
  ["escape", "Eruption Escape"],
  ["hunt", "Dino Survival"],
  ["heat", "Crosstown Heat"],
] as const;
export function modeOf(search: string) {
  const w = new URLSearchParams(search).get("world") ?? "";
  if (w === "zombie" || w === "hunt" || w === "heat") return w;
  return w in arcade ? (w as ModeKey) : undefined;
}
