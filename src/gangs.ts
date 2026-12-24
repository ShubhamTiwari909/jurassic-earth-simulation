// The four gangs of Crosstown Heat and what they think of the player.
export type Mood = "friendly" | "neutral" | "wary" | "hostile";
export const gangs = [
  {
    name: "Rust Street crew",
    short: "Rust",
    color: "#e0664a",
    // Shirt, jacket and trousers, then the hat.
    clothes: [0x8c2f22, 0x5c211a, 0x2b2f38],
    hat: 0x9d2c20,
    car: { model: 5, paint: 0x7d2b1d },
    rival: 2,
    start: -10,
    greet: ["All good, neighbour.", "Rust Street looks after its own."],
    warn: "This is Rust Street. Keep walking.",
  },
  {
    name: "Tideliners",
    short: "Tide",
    color: "#35cfc2",
    clothes: [0x27b7ab, 0xf0e2b8, 0xd9c08a],
    hat: 0x178a86,
    car: { model: 0, paint: 0x25b3a8 },
    rival: 3,
    start: 10,
    greet: ["Surf is up, friend.", "Sun, sand and no trouble."],
    warn: "The beach is closed for you.",
  },
  {
    name: "Pier Nine",
    short: "Nine",
    color: "#f0ab2e",
    clothes: [0xd98f1c, 0x3a4350, 0x2c3a4c],
    hat: 0xe0a021,
    car: { model: 1, paint: 0xc98315 },
    rival: 0,
    start: 0,
    greet: ["Need something shipped?", "The docks are open to you."],
    warn: "Nothing here is yours. Move along.",
  },
  {
    name: "The Gilded",
    short: "Gilded",
    color: "#b995ff",
    clothes: [0xf1ece0, 0x4b3a78, 0x37295c],
    hat: 0x3b2c63,
    car: { model: 6, paint: 0x5f449c },
    rival: 1,
    start: -25,
    greet: ["Welcome to the Heights.", "Always a pleasure."],
    warn: "This hill is private. Turn around.",
  },
] as const;
// The player's own people come after the four gangs.
export const ours = 4;
export const factions = [
  ...gangs,
  {
    name: "Your crew",
    short: "Crew",
    color: "#8fe070",
    clothes: [0x3d8a45, 0x1f2a24, 0x2a2d31],
    hat: 0x24462b,
    car: { model: 6, paint: 0x2f7a3a },
    greet: ["All quiet, boss.", "We keep an eye on things."],
    warn: "",
  },
] as const;
export const moodOf = (score: number): Mood =>
  score >= 40
    ? "friendly"
    : score > -20
      ? "neutral"
      : score > -60
        ? "wary"
        : "hostile";
// Scores run from -100 to 100. Trouble with one gang pleases its rival.
export class Standing {
  score: number[];
  constructor(saved?: unknown) {
    const old = Array.isArray(saved) ? saved : [];
    this.score = gangs.map((g, i) =>
      Number.isFinite(old[i])
        ? Math.max(-100, Math.min(100, old[i] as number))
        : g.start,
    );
  }
  mood(i: number): Mood {
    if (i === ours) return "friendly";
    return moodOf(this.score[i]);
  }
  add(i: number, n: number) {
    const was = this.mood(i);
    this.score[i] = Math.max(-100, Math.min(100, this.score[i] + n));
    if (n < 0) {
      const r = gangs[i].rival;
      this.score[r] = Math.min(100, this.score[r] - n * 0.35);
    }
    return this.mood(i) !== was;
  }
  // Grudges fade. Friendship lasts.
  calm(dt: number) {
    gangs.forEach((g, i) => {
      if (this.score[i] < g.start)
        this.score[i] = Math.min(g.start, this.score[i] + dt * 0.06);
    });
  }
}
// The name inside a sentence, or at its start.
export function named(i: number, start = false) {
  const { name } = factions[i];
  if (i === 2 || i === ours) return name;
  return (start ? "The " : "the ") + name.replace(/^The /, "");
}
