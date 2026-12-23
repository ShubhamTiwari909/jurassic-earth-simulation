import { careerKey, separate } from "./saves";
// What carries over between runs: tags, daily contracts and the locker.
// Everything stays in this browser. Missing a day costs nothing.
import { dice, seedOf, valid } from "./daily";

export type Fact =
  | "kill"
  | "head"
  | "blade"
  | "car"
  | "blast"
  | "boss"
  | "quiet"
  | "chain"
  | "wave"
  | "night"
  | "roof"
  | "jungle"
  | "mine"
  | "metro"
  | "part"
  | "saved"
  | "perk"
  | "built"
  | "event"
  | "rex"
  | "ride";
type Contract = {
  text: string;
  fact: Fact;
  goal: number;
  pay: number;
  // Counted over the day, or the best value reached in one run.
  sum: boolean;
};
export const pool: Contract[] = [
  { text: "Clear 40 zombies", fact: "kill", goal: 40, pay: 15, sum: true },
  { text: "Clear 120 zombies", fact: "kill", goal: 120, pay: 30, sum: true },
  {
    text: "Land 15 headshot kills",
    fact: "head",
    goal: 15,
    pay: 20,
    sum: true,
  },
  {
    text: "Clear 10 with a blade",
    fact: "blade",
    goal: 10,
    pay: 25,
    sum: true,
  },
  { text: "Run over 20 zombies", fact: "car", goal: 20, pay: 20, sum: true },
  { text: "Blow up 15 zombies", fact: "blast", goal: 15, pay: 20, sum: true },
  { text: "Defeat a boss", fact: "boss", goal: 1, pay: 30, sum: true },
  {
    text: "Clear 8 before they notice you",
    fact: "quiet",
    goal: 8,
    pay: 25,
    sum: true,
  },
  { text: "Chain 12 kills", fact: "chain", goal: 12, pay: 15, sum: false },
  { text: "Chain 25 kills", fact: "chain", goal: 25, pay: 30, sum: false },
  { text: "Reach wave 2", fact: "wave", goal: 2, pay: 30, sum: false },
  { text: "Live to see day 3", fact: "night", goal: 3, pay: 20, sum: false },
  {
    text: "Stand on a roof 15 m up",
    fact: "roof",
    goal: 15,
    pay: 15,
    sum: false,
  },
  { text: "Reach the jungle", fact: "jungle", goal: 1, pay: 25, sum: false },
  { text: "Go down into the mine", fact: "mine", goal: 1, pay: 30, sum: false },
  {
    text: "Take the stairs to the metro",
    fact: "metro",
    goal: 1,
    pay: 15,
    sum: false,
  },
  { text: "Find a radio part", fact: "part", goal: 1, pay: 20, sum: false },
  { text: "Rescue a survivor", fact: "saved", goal: 1, pay: 25, sum: false },
  {
    text: "Pick 4 perks in one run",
    fact: "perk",
    goal: 4,
    pay: 20,
    sum: false,
  },
  { text: "Win 2 live events", fact: "event", goal: 2, pay: 20, sum: true },
  { text: "Win 4 live events", fact: "event", goal: 4, pay: 30, sum: true },
  { text: "Bring down a T. rex", fact: "rex", goal: 1, pay: 35, sum: true },
  { text: "Ride a raptor", fact: "ride", goal: 1, pay: 20, sum: false },
  { text: "Build 5 defences", fact: "built", goal: 5, pay: 15, sum: true },
];
// Paid on top when all three are done.
export const bonus = 25;
export function contracts(date: string) {
  const roll = dice(seedOf(date) ^ 0x2f6e2b1),
    list: number[] = [];
  while (list.length < 3) {
    const i = Math.floor(roll() * pool.length);
    // Three different things to do.
    if (!list.some((k) => pool[k].fact === pool[i].fact)) list.push(i);
  }
  return list;
}
export type Item = {
  id: string;
  name: string;
  text: string;
  cost: number;
  // Only one of a group can be used at a time.
  group: "gun" | "extra" | "finish";
  gun?: number;
  color?: number;
};
export const locker: Item[] = [
  {
    id: "scrap",
    name: "Full pockets",
    text: "Start with 6 more scrap",
    cost: 30,
    group: "extra",
  },
  {
    id: "shotgun",
    name: "Scattergun",
    text: "Start with it in hand",
    cost: 40,
    group: "gun",
    gun: 2,
  },
  {
    id: "dog",
    name: "Man's best friend",
    text: "Biscuit is with you from the start",
    cost: 60,
    group: "extra",
  },
  {
    id: "carbine",
    name: "Carbine",
    text: "Start with it in hand",
    cost: 70,
    group: "gun",
    gun: 1,
  },
  {
    id: "perk",
    name: "Veteran",
    text: "Pick a perk before the first shot",
    cost: 90,
    group: "extra",
  },
  {
    id: "ember",
    name: "Ember finish",
    text: "Dark red metal on every gun",
    cost: 100,
    group: "finish",
    color: 0xb0361c,
  },
  {
    id: "crossbow",
    name: "Crossbow",
    text: "Start with it in hand",
    cost: 110,
    group: "gun",
    gun: 9,
  },
  {
    id: "arctic",
    name: "Arctic finish",
    text: "Ice blue metal on every gun",
    cost: 120,
    group: "finish",
    color: 0x9fd4f2,
  },
  {
    id: "car",
    name: "Ram car",
    text: "The car beside the start has a ram and spikes",
    cost: 140,
    group: "extra",
  },
  {
    id: "flamer",
    name: "Flamethrower",
    text: "Start with it in hand",
    cost: 180,
    group: "gun",
    gun: 8,
  },
  {
    id: "gold",
    name: "Gold finish",
    text: "You earned it",
    cost: 300,
    group: "finish",
    color: 0xffc23d,
  },
];
export const ranks: [number, string][] = [
  [0, "Rookie"],
  [50, "Scout"],
  [150, "Survivor"],
  [350, "Hunter"],
  [700, "Warden"],
  [1200, "Nightmare"],
  [2000, "Legend"],
];
export const rankOf = (earned: number) => {
  const i = ranks.findLastIndex(([n]) => earned >= n);
  return { name: ranks[i][1], from: ranks[i][0], next: ranks[i + 1] };
};
// What a run is worth so far.
export const wages = (a: { points: number; wave: number; out: boolean }) =>
  Math.floor(a.points / 200) + (a.wave - 1) * 10 + (a.out ? 40 : 0);

const key = careerKey;
export function career(date: string, say: (text: string) => void = () => {}) {
  const state = {
    tags: 0,
    earned: 0,
    date,
    progress: [0, 0, 0],
    paid: [false, false, false],
    owned: [] as string[],
    used: [] as string[],
    runs: 0,
    // The most points in one run.
    top: 0,
  };
  const count = (n: unknown): n is number =>
    typeof n === "number" && Number.isFinite(n) && n >= 0;
  try {
    separate();
    const a = JSON.parse(localStorage.getItem(key) ?? "{}");
    for (const k of ["tags", "earned", "runs", "top"] as const)
      if (count(a[k])) state[k] = Math.floor(a[k]);
    const known = (list: unknown) =>
      Array.isArray(list)
        ? locker.filter((i) => list.includes(i.id)).map((i) => i.id)
        : [];
    state.owned = known(a.owned);
    state.used = known(a.used).filter((id) => state.owned.includes(id));
    if (
      valid(a.date) &&
      a.date === date &&
      Array.isArray(a.progress) &&
      a.progress.length === 3 &&
      a.progress.every(count) &&
      Array.isArray(a.paid) &&
      a.paid.length === 3
    ) {
      state.progress = a.progress;
      state.paid = a.paid.map((b: unknown) => b === true);
    }
  } catch {}
  const today = contracts(date).map((i) => pool[i]);
  let dirty = false;
  function save() {
    dirty = false;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }
  function pay(n: number) {
    state.tags += n;
    state.earned += n;
    dirty = true;
  }
  return {
    state,
    today,
    get items() {
      return locker.filter((i) => state.used.includes(i.id));
    },
    pay,
    // Something happened. `n` adds up, or is the best value so far.
    note(fact: Fact, n = 1) {
      today.forEach((c, i) => {
        if (c.fact !== fact || state.paid[i]) return;
        const now = c.sum
          ? state.progress[i] + n
          : Math.max(state.progress[i], n);
        if (now === state.progress[i]) return;
        state.progress[i] = Math.min(c.goal, now);
        dirty = true;
        if (now < c.goal) return;
        state.paid[i] = true;
        pay(c.pay);
        const all = state.paid.every(Boolean);
        if (all) pay(bonus);
        say(
          all
            ? `All contracts done · ${c.pay + bonus} tags`
            : `Contract done · ${c.pay} tags`,
        );
        save();
      });
    },
    // Buys an item, or takes a bought one in and out of use.
    use(id: string) {
      const item = locker.find((i) => i.id === id);
      if (!item) return false;
      if (!state.owned.includes(id)) {
        if (state.tags < item.cost) return false;
        state.tags -= item.cost;
        state.owned.push(id);
      } else if (state.used.includes(id)) {
        state.used = state.used.filter((k) => k !== id);
        save();
        return true;
      }
      if (item.group !== "extra")
        state.used = state.used.filter(
          (k) => locker.find((i) => i.id === k)!.group !== item.group,
        );
      state.used.push(id);
      save();
      return true;
    },
    save,
    // Saves now and then while something has changed.
    flush() {
      if (dirty) save();
    },
  };
}
