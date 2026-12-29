// Five skills that grow by use. Every level helps a little, and none of them
// is needed for anything.
export const skills = [
  {
    name: "Driving",
    how: "Drive, and slide through bends.",
    perk: "Crashes hurt less and nitro comes back sooner.",
  },
  {
    name: "Shooting",
    how: "Hit whoever fights you.",
    perk: "Steadier aim and quicker reloads.",
  },
  {
    name: "Stamina",
    how: "Run, swim, or work out at the beach.",
    perk: "You run and swim faster and recover more health.",
  },
  {
    name: "Stealth",
    how: "Creep around guards and take them down quietly.",
    perk: "Guards need longer to notice you, and you creep faster.",
  },
  {
    name: "Flying",
    how: "Fly anything, and finish the ring races.",
    perk: "Aircraft take less damage in your hands.",
  },
] as const;
export const driving = 0,
  shooting = 1,
  stamina = 2,
  stealth = 3,
  flying = 4;
// What it takes in all to reach each level.
export const steps = [0, 30, 90, 200, 380, 650] as const;
export const best = steps.length - 1;
export const levelOf = (n: number) => {
  let l = 0;
  while (l < best && n >= steps[l + 1]) l++;
  return l;
};
export function practice(
  saved: unknown,
  // Called with the skill and its new level.
  risen: (i: number, level: number) => void,
) {
  const list = Array.isArray(saved) ? saved : [],
    done = skills.map((_, i) =>
      Number.isFinite(list[i])
        ? Math.max(0, Math.min(steps[best], list[i] as number))
        : 0,
    ),
    levels = done.map(levelOf);
  return {
    levels,
    // From 0 to 1 on the way to the next level.
    part(i: number) {
      const l = levels[i];
      return l === best ? 1 : (done[i] - steps[l]) / (steps[l + 1] - steps[l]);
    },
    grow(i: number, n: number) {
      if (!(n > 0) || levels[i] === best) return;
      done[i] = Math.min(steps[best], done[i] + n);
      const l = levelOf(done[i]);
      if (l > levels[i]) {
        levels[i] = l;
        risen(i, l);
      }
    },
    // A share that shrinks with every level, for damage, spread and time.
    less: (i: number, each: number) => 1 - levels[i] * each,
    get sum() {
      return levels.reduce((a, b) => a + b, 0);
    },
    save: () => done.map((n) => Math.round(n * 10) / 10),
  };
}
// The open-air gym on the beach.
export const gym = { x: -632, z: 40 } as const;
export const session = 7,
  rest = 75;
