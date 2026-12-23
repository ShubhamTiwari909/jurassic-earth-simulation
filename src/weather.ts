import { hash, ramp, noise } from "./geo";
import { destinations } from "./downtown";
import { inside } from "./places";
import { building } from "./venues";
import type { Id } from "./types";

export function sheltered(x: number, z: number) {
  return (
    (Math.abs(x) < 15 && Math.abs(z) < 22) ||
    (Math.abs(x - 33) < 13 && Math.abs(z + 33) < 11) ||
    !!building(x, z) ||
    !!inside(x, z) ||
    Object.values(destinations).some(
      ([a, b]) => Math.abs(x - a) < 11 && Math.abs(z - b + 17) < 10.5,
    )
  );
}
// Absolute time keeps gusts, rain, lightning and thunder synchronized across reloads.
export function forecast(id: Id | "zombie", t: number, x: number, z: number) {
  const seed = id === "earth" ? 97 : 131,
    cycle = Math.floor(t / 600);
  const delta = (t % 600) - (310 + hash(cycle, seed) * 55);
  const storm =
    ramp(-109, -34, delta) *
    ramp(108, 29, delta) *
    (0.82 + 0.18 * hash(cycle, seed + 1));
  const rain = ramp(0.64, 0.9, storm) * (0.7 + 0.3 * noise(t * 0.18, seed));
  const wet = Math.max(
    rain,
    ramp(-55, -14, delta) * ramp(196, 45, delta) * 0.75,
  );
  const gust =
    (0.25 + storm * 0.75) * (0.48 + 0.52 * noise(t * 0.45, seed + 2));
  const mist =
    ramp(0.48, 0.86, noise(x / 410 + t * 0.002, z / 410 + seed)) * (1 - storm);
  const slot = Math.floor(t / 16);
  const age = (t % 16) - 1 - hash(slot, seed) * 6;
  const delay = (410 + hash(slot, seed + 1) * 1310) / 343;
  const pulse = (a: number, life: number) =>
    a < 0 ? 0 : Math.exp(-a / life) * ramp(0, 0.07, a);
  const intensity = ramp(0.7, 0.85, storm);
  const flash = intensity * pulse(age, 0.25);
  const thunder = intensity * pulse(age - delay, 1.45);
  const label =
    storm > 0.79
      ? "Thunderstorm"
      : rain > 0.01
        ? "Rain"
        : mist > 0.55
          ? "Mist"
          : storm > 0.25
            ? "Overcast"
            : "Clear";
  return {
    rain,
    storm,
    wet,
    gust,
    mist,
    delay,
    flash,
    thunder,
    label,
    pan: hash(slot, seed + 3) * 2 - 1,
  };
}
