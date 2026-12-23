// What the tune bay does to a car, and how a car on hydraulics moves.
type Ware = { name: string; price: number; color: number };
export const coats: Ware[] = [
  { name: "Factory paint", price: 0, color: -1 },
  { name: "Candy red", price: 30, color: 0xb3131d },
  { name: "Midnight blue", price: 30, color: 0x142a63 },
  { name: "Grape", price: 30, color: 0x5b1f8a },
  { name: "Mint", price: 30, color: 0x6fd6ab },
  { name: "Sunset orange", price: 30, color: 0xf0641c },
  { name: "Pearl", price: 40, color: 0xeae6da },
  { name: "Jet black", price: 40, color: 0x111317 },
  { name: "Old gold", price: 60, color: 0xb98a2c },
];
export const glows: Ware[] = [
  { name: "No underglow", price: 0, color: -1 },
  { name: "Cyan glow", price: 40, color: 0x23e6ff },
  { name: "Violet glow", price: 40, color: 0xa04bff },
  { name: "Lime glow", price: 40, color: 0x7dff3c },
  { name: "Rose glow", price: 40, color: 0xff3f8e },
];
export const hydraulics = 80;
export type Kit = {
  coat: number;
  glow: number;
  hop: boolean;
  // Paid for once, for this model: "c3", "g1".
  owned: string[];
};
export type Kits = Record<number, Kit>;
// The bus and the motorcycles keep their own paint.
export const tunable = (model: number | undefined) =>
  model !== undefined && ![2, 3, 4].includes(model);
export const stockKit = (): Kit => ({
  coat: 0,
  glow: 0,
  hop: false,
  owned: [],
});
export function restoreKits(raw: string | null, models: number): Kits {
  const kits: Kits = {};
  try {
    const a = JSON.parse(raw ?? "null");
    if (a?.version !== 1) return kits;
    for (const [key, k] of Object.entries(a.kits ?? {}) as [string, Kit][]) {
      const model = Number(key);
      if (!Number.isInteger(model) || model < 0 || model >= models) continue;
      if (!tunable(model) || !coats[k?.coat] || !glows[k?.glow]) continue;
      kits[model] = {
        coat: k.coat,
        glow: k.glow,
        hop: k.hop === true,
        owned: Array.isArray(k.owned)
          ? [...new Set(k.owned)].filter((o) => /^[cg]\d$/.test(o))
          : [],
      };
    }
  } catch {}
  return kits;
}
export const price = (k: Kit, shelf: "c" | "g", i: number) =>
  k.owned.includes(shelf + i) ? 0 : (shelf === "c" ? coats : glows)[i].price;

export type Push = "up" | "down" | "left" | "right" | "all";
// Corners in the order front left, front right, rear left, rear right.
const corners: Record<Push, number[]> = {
  up: [0, 1],
  down: [2, 3],
  left: [0, 2],
  right: [1, 3],
  all: [0, 1, 2, 3],
};
// How far a cylinder extends before the wheel leaves the ground.
export const travel = 0.24;
export class Hydraulics {
  height = [0, 0, 0, 0];
  private rate = [0, 0, 0, 0];
  private rested = [9, 9, 9, 9];
  // Pushes in time with the landing build up, like a swing.
  power = 1;
  top = 0;
  push(side: Push) {
    const list = corners[side];
    // Nothing to push against while these wheels are up.
    if (list.some((i) => this.height[i] > 0.05)) return false;
    const timed = list.every(
      (i) => this.rested[i] < 0.16 || (this.height[i] > 0 && this.rate[i] < 0),
    );
    this.power = timed ? Math.min(1.7, this.power + 0.14) : 1;
    for (const i of list) this.rate[i] = 2.5 * this.power;
    return true;
  }
  step(dt: number) {
    for (let i = 0; i < 4; i++) {
      this.rested[i] += dt;
      if (!this.height[i] && !this.rate[i]) continue;
      this.rate[i] -= 9.81 * dt;
      this.height[i] += this.rate[i] * dt;
      if (this.height[i] > 0) continue;
      this.height[i] = 0;
      // One small bounce on the springs, then rest.
      const down = -this.rate[i];
      if (down > 1.2) this.rested[i] = 0;
      this.rate[i] = down > 1.2 ? down * 0.24 : 0;
    }
    this.top = Math.max(this.top, this.lift);
  }
  get moving() {
    return this.height.some((h) => h > 0);
  }
  get lift() {
    return this.height.reduce((a, b) => a + b) / 4;
  }
  // Nose up and right side up are positive.
  pose(base: number, width: number) {
    const [a, b, c, d] = this.height;
    return {
      y: this.lift,
      pitch: Math.atan((a + b - c - d) / 2 / base),
      roll: Math.atan((b + d - a - c) / 2 / width),
    };
  }
  wheel(i: number) {
    return Math.max(0, this.height[i] - travel);
  }
  rest() {
    this.height.fill(0);
    this.rate.fill(0);
    this.power = 1;
    this.top = 0;
  }
}
