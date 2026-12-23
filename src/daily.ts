// One run a day that starts the same for everyone.
export const today = (now = new Date()) => now.toISOString().slice(0, 10);
export function dice(seed: number) {
  let a = seed >>> 0;
  const roll = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(roll, { state: () => a });
}
export function seedOf(date: string) {
  let h = 2166136261;
  for (const c of date) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export const valid = (date: unknown): date is string =>
  typeof date === "string" && /^\d{4}-\d\d-\d\d$/.test(date);
// The rules of the day: which run, which gun and how much scrap.
export function rules(date: string) {
  const roll = dice(seedOf(date) ^ 0x5bd1e995);
  return {
    tough: roll() < 0.5,
    gun: [1, 2, 3, 4, 5, 8, 9][Math.floor(roll() * 7)],
    scrap: 6 + Math.floor(roll() * 9),
  };
}
export const score = (a: {
  kills: number;
  wave: number;
  parts: number;
  saved: number;
  out: boolean;
}) =>
  a.kills * 10 +
  (a.wave - 1) * 250 +
  a.parts * 200 +
  a.saved * 300 +
  (a.out ? 3000 : 0);
const key = "wb-daily";
// The best score of a day on this device. The last week is kept.
export function best(date: string, now = 0) {
  let top = 0;
  try {
    const all: Record<string, number> = JSON.parse(
      localStorage.getItem(key) ?? "{}",
    );
    if (Number.isFinite(all[date])) top = all[date];
    if (now > top) {
      all[date] = now;
      const kept = Object.entries(all)
        .filter(([d]) => valid(d))
        .sort()
        .slice(-7);
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(kept)));
    }
  } catch {}
  return Math.max(top, now);
}
