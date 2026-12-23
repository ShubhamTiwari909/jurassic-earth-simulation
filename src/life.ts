// What a visitor keeps from the city: a look, a trained build, own guns at the
// range and best scores. It never changes how fast or strong anybody is.
export type Look = {
  jacket: number;
  trim: number;
  legs: number;
  boots: number;
  hair: number;
  cut: number;
  hat: number;
  pack: boolean;
  arms: number;
  chest: number;
  thighs: number;
};
type Ware = { name: string; price: number; color: number };
const plain: Ware = { name: "Explorer", price: 0, color: -1 };
export const wardrobe = {
  jacket: [
    plain,
    { name: "Harbor blue", price: 15, color: 0x24548c },
    { name: "Ember red", price: 15, color: 0xa22a20 },
    { name: "Sunny yellow", price: 15, color: 0xe0a51f },
    { name: "Orchid", price: 20, color: 0x8a3a9c },
    { name: "Snow", price: 20, color: 0xdfe3e2 },
    { name: "Black", price: 25, color: 0x15171a },
    { name: "Signal orange", price: 25, color: 0xf0641c },
  ],
  trim: [
    plain,
    { name: "White", price: 10, color: 0xe8e8e4 },
    { name: "Black", price: 10, color: 0x17181b },
    { name: "Teal", price: 10, color: 0x1c8c88 },
    { name: "Rose", price: 10, color: 0xd9688a },
    { name: "Gold", price: 30, color: 0xc9962f },
  ],
  legs: [
    plain,
    { name: "Denim", price: 15, color: 0x2c4a72 },
    { name: "Black", price: 15, color: 0x191a1e },
    { name: "Stone", price: 15, color: 0xa59d8a },
    { name: "Olive", price: 15, color: 0x4b5532 },
    { name: "Crimson", price: 20, color: 0x7f1f2b },
  ],
  boots: [
    plain,
    { name: "White runners", price: 20, color: 0xe9ebec },
    { name: "Red runners", price: 20, color: 0xc92f26 },
    { name: "Neon runners", price: 30, color: 0x7ff04a },
    { name: "Tan boots", price: 15, color: 0xa8733c },
  ],
  hat: [
    { name: "Nothing", price: 0, color: -1 },
    { name: "Cap", price: 15, color: 0x24548c },
    { name: "Beanie", price: 15, color: 0xa22a20 },
    { name: "Sun hat", price: 20, color: 0xd9bd84 },
    { name: "Sunglasses", price: 25, color: 0x111316 },
  ],
  hair: [
    plain,
    { name: "Black", price: 10, color: 0x120f0e },
    { name: "Blond", price: 10, color: 0xd8b05a },
    { name: "Silver", price: 15, color: 0xc4ccd2 },
    { name: "Copper", price: 10, color: 0xa84a1c },
    { name: "Electric blue", price: 20, color: 0x1f7be0 },
    { name: "Pink", price: 20, color: 0xe85a9c },
  ],
  cut: [
    { name: "Classic", price: 0, color: -1 },
    { name: "Shaved", price: 10, color: -1 },
    { name: "Mohawk", price: 20, color: -1 },
    { name: "Afro", price: 20, color: -1 },
    { name: "Top knot", price: 20, color: -1 },
  ],
} satisfies Record<string, Ware[]>;
export type Rack = keyof typeof wardrobe;
export const racks = Object.keys(wardrobe) as Rack[];
// Guns that can be shot at the range, by number in the weapon list.
export const lockers = [
  { gun: 0, price: 0 },
  { gun: 4, price: 0 },
  { gun: 1, price: 40 },
  { gun: 2, price: 40 },
  { gun: 9, price: 60 },
  { gun: 3, price: 80 },
  { gun: 5, price: 120 },
];
export type Score =
  | "dance"
  | "swarm"
  | "bricks"
  | "snake"
  | "range"
  | "dash"
  | "press"
  | "run"
  | "bag"
  | "bounce";
export type Life = {
  // Chosen number in each rack.
  wear: Record<Rack, number>;
  pack: boolean;
  owned: string[];
  best: Partial<Record<Score, number>>;
  arms: number;
  chest: number;
  thighs: number;
};
export const fresh = (): Life => ({
  wear: Object.fromEntries(racks.map((r) => [r, 0])) as Life["wear"],
  pack: true,
  owned: [],
  best: {},
  arms: 0,
  chest: 0,
  thighs: 0,
});
export const ticket = (rack: Rack | "gun", i: number) => rack + ":" + i;
export function owns(l: Life, rack: Rack | "gun", i: number) {
  const price =
    rack === "gun"
      ? lockers.find((g) => g.gun === i)?.price
      : wardrobe[rack][i]?.price;
  return price === 0 || l.owned.includes(ticket(rack, i));
}
export function restoreLife(raw: string | null): Life {
  const life = fresh();
  try {
    const a = JSON.parse(raw ?? "null");
    if (a?.version !== 1) return life;
    const share = (n: unknown) =>
      typeof n === "number" && n >= 0 && n <= 1 ? n : 0;
    life.arms = share(a.arms);
    life.chest = share(a.chest);
    life.thighs = share(a.thighs);
    life.pack = a.pack !== false;
    if (Array.isArray(a.owned))
      life.owned = [
        ...new Set<string>(
          a.owned.filter((s: unknown) => typeof s === "string").slice(0, 99),
        ),
      ];
    for (const r of racks) {
      const n = a.wear?.[r];
      if (Number.isInteger(n) && wardrobe[r][n] && owns(life, r, n))
        life.wear[r] = n;
    }
    for (const k of [
      "dance",
      "swarm",
      "bricks",
      "snake",
      "range",
      "dash",
      "press",
      "run",
      "bag",
      "bounce",
    ] as const) {
      const n = a.best?.[k];
      if (Number.isSafeInteger(n) && n > 0) life.best[k] = n;
    }
  } catch {}
  return life;
}
export function appearance(l: Life): Look {
  const c = (r: Rack) => wardrobe[r][l.wear[r]].color;
  return {
    jacket: c("jacket"),
    trim: c("trim"),
    legs: c("legs"),
    boots: c("boots"),
    hair: c("hair"),
    cut: l.wear.cut,
    hat: l.wear.hat,
    pack: l.pack,
    arms: l.arms,
    chest: l.chest,
    thighs: l.thighs,
  };
}
// Each good workout closes part of the gap, so early visits show the most.
export function train(
  l: Life,
  part: "arms" | "chest" | "thighs",
  effort: number,
) {
  l[part] = Math.min(
    1,
    l[part] + Math.max(0, Math.min(1, effort)) * (0.06 + 0.16 * (1 - l[part])),
  );
}
// Returns whether the score is a new best.
export function note(l: Life, key: Score, score: number) {
  score = Math.round(score);
  if (score <= (l.best[key] ?? 0)) return false;
  l.best[key] = score;
  return true;
}
