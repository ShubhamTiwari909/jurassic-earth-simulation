// Kill chains, levels and the perks picked along the way.
export type Perk = {
  id: string;
  name: string;
  text: string;
  icon: string;
  // How often it can be picked.
  most: number;
  // Needs the city: the dog, turrets, scrap or zombies that listen.
  city?: boolean;
};
export const perks: Perk[] = [
  {
    id: "hands",
    name: "Quick hands",
    text: "Reload 20% faster",
    icon: "↻",
    most: 3,
  },
  {
    id: "pockets",
    name: "Deep pockets",
    text: "30% bigger magazines",
    icon: "▤",
    most: 3,
  },
  { id: "runner", name: "Runner", text: "Move 8% faster", icon: "»", most: 3 },
  {
    id: "hunter",
    name: "Head hunter",
    text: "Headshots deal 30% more",
    icon: "◎",
    most: 3,
  },
  {
    id: "skin",
    name: "Thick skin",
    text: "Take 15% less damage",
    icon: "⛨",
    most: 3,
  },
  {
    id: "wind",
    name: "Second wind",
    text: "Survive one deadly blow each wave",
    icon: "♥",
    most: 1,
  },
  {
    id: "medic",
    name: "Bloodlust",
    text: "Heal 8 every 10 kills",
    icon: "✚",
    most: 3,
  },
  {
    id: "fire",
    name: "Tracer rounds",
    text: "Every fifth hit sets a target alight",
    icon: "✹",
    most: 1,
  },
  {
    id: "wire",
    name: "Live wire",
    text: "Headshot kills shock two more",
    icon: "ϟ",
    most: 2,
  },
  {
    id: "blast",
    name: "Big bang",
    text: "Explosions reach 20% further",
    icon: "✺",
    most: 2,
  },
  {
    id: "rush",
    name: "Adrenaline",
    text: "Fire 20% faster at ×3 or more",
    icon: "⚡",
    most: 2,
  },
  {
    id: "quiet",
    name: "Soft steps",
    text: "Zombies see and hear you 30% less",
    icon: "☾",
    most: 1,
    city: true,
  },
  {
    id: "scrap",
    name: "Scavenger",
    text: "Fallen zombies give more scrap",
    icon: "⚙",
    most: 2,
    city: true,
  },
  {
    id: "tech",
    name: "Engineer",
    text: "Turrets hit 50% harder and last longer",
    icon: "⌖",
    most: 2,
    city: true,
  },
  {
    id: "dog",
    name: "Guard dog",
    text: "Biscuit bites whatever comes close",
    icon: "♞",
    most: 2,
    city: true,
  },
];
export const chainTime = 4;
// Kills in a chain for each step of the multiplier.
export const worth = (chain: number) => Math.min(5, 1 + Math.floor(chain / 4));
export const needed = (level: number) => 60 + 65 * level;
export const calls: [number, string][] = [
  [8, "KILLING SPREE"],
  [15, "RAMPAGE"],
  [30, "UNSTOPPABLE"],
  [60, "LEGEND"],
  [100, "ONE-PERSON ARMY"],
];
type Saved = {
  xp: number;
  level: number;
  points: number;
  best: number;
  owned: number[];
  offer: number[];
  waiting: number;
  spared: number;
};
export function growth(
  city: boolean,
  random: () => number,
  cue: (event: string, n: number) => void,
) {
  const state = {
    xp: 0,
    level: 0,
    // The score of the run.
    points: 0,
    chain: 0,
    left: 0,
    best: 0,
    owned: perks.map(() => 0),
    // Perks on the table, and how many more levels wait for a choice.
    offer: [] as number[],
    waiting: 0,
    // The last wave in which a deadly blow was survived.
    spared: 0,
    // The latest shout, and how long ago.
    call: "",
    called: 9,
  };
  const at = new Map(perks.map((p, i) => [p.id, i])),
    has = (id: string) => state.owned[at.get(id)!];
  function deal() {
    const open = perks.flatMap((p, i) =>
      state.owned[i] < p.most && (city || !p.city) ? [i] : [],
    );
    state.offer = [];
    while (state.offer.length < 3 && open.length)
      state.offer.push(...open.splice(Math.floor(random() * open.length), 1));
    if (!state.offer.length) state.waiting = 0;
    else cue("level", 0);
  }
  return {
    state,
    has,
    // Points count double during some events.
    double: false,
    // A perk without a level.
    gift() {
      state.waiting++;
      if (!state.offer.length) deal();
    },
    // A free pick before the first shot, or none.
    grant(on: boolean) {
      if (state.level || state.points || on === state.offer.length > 0) return;
      state.offer = [];
      state.waiting = Number(on);
      if (on) deal();
    },
    get worth() {
      return worth(state.chain);
    },
    kill(value: number) {
      if (this.double) value *= 2;
      state.chain++;
      state.left = chainTime;
      state.best = Math.max(state.best, state.chain);
      const gain = value * worth(state.chain);
      state.points += gain;
      state.xp += gain;
      const call = calls.find(([n]) => n === state.chain);
      if (call) {
        state.call = call[1];
        state.called = 0;
        cue("spree", calls.indexOf(call));
      }
      while (state.xp >= needed(state.level)) {
        state.xp -= needed(state.level++);
        state.waiting++;
      }
      if (state.waiting && !state.offer.length) deal();
    },
    pick(n: number) {
      const id = state.offer[n];
      if (id === undefined) return;
      state.owned[id]++;
      state.offer = [];
      state.waiting--;
      cue("perk", 0);
      if (state.waiting > 0) deal();
      return perks[id];
    },
    update(dt: number) {
      state.called += dt;
      if (state.chain && (state.left -= dt) <= 0) state.chain = state.left = 0;
    },
    save: (): Saved => {
      const { xp, level, points, best, owned, offer, waiting, spared } = state;
      return { xp, level, points, best, owned, offer, waiting, spared };
    },
    load(a: Saved | undefined) {
      const whole = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
      if (
        !a ||
        ![a.level, a.waiting, a.best, a.spared].every(whole) ||
        ![a.xp, a.points].every(Number.isFinite) ||
        !Array.isArray(a.owned) ||
        a.owned.length !== perks.length ||
        !a.owned.every((n, i) => whole(n) && n <= perks[i].most) ||
        !Array.isArray(a.offer) ||
        a.offer.length > 3 ||
        !a.offer.every((i) => perks[i])
      )
        return;
      Object.assign(state, a, { chain: 0, left: 0, call: "", called: 9 });
    },
  };
}
