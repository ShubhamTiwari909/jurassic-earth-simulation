// Five challenges a week. The date alone decides them, so they need no
// connection, and everyone has the same ones. The three weeks before stay
// open, and nothing is lost by leaving one out.
import { dice, seedOf } from "./daily";
import type { Row } from "./phone";

export type Deed =
  | "drive"
  | "fly"
  | "sail"
  | "run"
  | "swim"
  | "jump"
  | "far"
  | "speed"
  | "race"
  | "ring"
  | "trial"
  | "ghost"
  | "job"
  | "call"
  | "escape"
  | "fish"
  | "big"
  | "photo"
  | "help";
type Challenge = {
  deed: Deed;
  // An easy, a middle and a long one. It counts up, or takes the best single
  // try.
  goals: [number, number, number];
  best?: boolean;
  unit?: string;
  text: (n: string) => string;
  line: string;
};
const plain = (n: number) => n.toLocaleString("en-US");
// One of each group every week, so no week is all about the same thing.
export const groups: Challenge[][] = [
  [
    {
      deed: "drive",
      goals: [6000, 9000, 12000],
      unit: "km",
      text: (n) => "Drive " + n,
      line: "Any vehicle on wheels counts.",
    },
    {
      deed: "fly",
      goals: [5000, 8000, 12000],
      unit: "km",
      text: (n) => "Fly " + n,
      line: "Helicopters stand on the pads, planes at the airfield.",
    },
    {
      deed: "sail",
      goals: [2000, 3000, 4500],
      unit: "km",
      text: (n) => "Sail " + n,
      line: "Boats wait at the pier and on Lake Ember.",
    },
    {
      deed: "run",
      goals: [1500, 2500, 3500],
      unit: "km",
      text: (n) => "Go " + n + " on foot",
      line: "Walking counts as well.",
    },
  ],
  [
    {
      deed: "race",
      goals: [1, 2, 3],
      text: (n) => "Win street races: " + n,
      line: "Their starts are on the Work page of the phone.",
    },
    {
      deed: "ring",
      goals: [2, 3, 5],
      text: (n) => "Finish ring races: " + n,
      line: "Fly or sail through a golden ring to begin.",
    },
    {
      deed: "trial",
      goals: [1, 2, 3],
      text: (n) => "Medals on timed runs: " + n,
      line: "Three of them start in the hills around Ember.",
    },
    {
      deed: "ghost",
      goals: [1, 1, 2],
      text: (n) => "Beat your own ghost: " + n,
      line: "Finish any race once, and then faster.",
    },
  ],
  [
    {
      deed: "job",
      goals: [1, 2, 3],
      text: (n) => "Finish jobs: " + n,
      line: "Of the story, of a stranger, of a firm, or one played again.",
    },
    {
      deed: "call",
      goals: [3, 5, 8],
      text: (n) => "Answer calls: " + n,
      line: "With the ambulance, the fire engine, a patrol car or a cab.",
    },
    {
      deed: "help",
      goals: [1, 2, 3],
      text: (n) => "Help people in the street: " + n,
      line: "Somebody needs you now and then. Look for the blue dot.",
    },
  ],
  [
    {
      deed: "speed",
      goals: [150, 170, 190],
      best: true,
      unit: "km/h",
      text: (n) => "Drive " + n,
      line: "On wheels, on a long road, with nitro.",
    },
    {
      deed: "far",
      goals: [25, 32, 40],
      best: true,
      unit: "m",
      text: (n) => "Jump " + n + " with a car",
      line: "The ramps are on the map.",
    },
    {
      deed: "jump",
      goals: [3, 5, 8],
      text: (n) => "Land stunt jumps: " + n,
      line: "The same ramp counts again.",
    },
    {
      deed: "escape",
      goals: [1, 2, 3],
      text: (n) => "Shake off the police: " + n,
      line: "Out of sight, until the stars go out.",
    },
  ],
  [
    {
      deed: "photo",
      goals: [3, 4, 6],
      text: (n) => "Take photos: " + n,
      line: "With the camera of the phone.",
    },
    {
      deed: "fish",
      goals: [2, 3, 5],
      text: (n) => "Catch fish: " + n,
      line: "From the jetty of Lake Ember.",
    },
    {
      deed: "big",
      goals: [35, 45, 55],
      best: true,
      unit: "cm",
      text: (n) => "Catch a fish of " + n,
      line: "Night and rain bring other fish to the jetty of Lake Ember.",
    },
    {
      deed: "swim",
      goals: [200, 300, 450],
      unit: "m",
      text: (n) => "Swim " + n,
      line: "The sea is warm.",
    },
  ],
];
export type Weeks = Record<string, number[]>;
export const pays = [250, 350, 500];
export const whole = 1500,
  open = 4;
const day = 864e5;
// Monday of the week, by the calendar on the player's wall.
export function monday(now: Date) {
  const d = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
  );
  return new Date(+d - ((d.getUTCDay() + 6) % 7) * day)
    .toISOString()
    .slice(0, 10);
}
export const before = (week: string, n: number) =>
  new Date(Date.parse(week) - n * 7 * day).toISOString().slice(0, 10);
export function setOf(week: string) {
  const roll = dice(seedOf(week) ^ 0x1c37a55e);
  return groups.map((group) => {
    const c = group[Math.floor(roll() * group.length)],
      level = Math.floor(roll() * 3);
    return { ...c, goal: c.goals[level], pay: pays[level] };
  });
}
export type Item = ReturnType<typeof setOf>[number];
const amount = (q: Item, n: number) =>
  q.unit === "km"
    ? (n / 1000).toFixed(1).replace(".0", "") + " km"
    : plain(Math.floor(n)) + (q.unit ? " " + q.unit : "");
export const title = (q: Item) => q.text(amount(q, q.goal));
export function weekly(
  t: {
    now: () => Date;
    pay: (n: number) => void;
    say: (text: string, seconds?: number) => void;
    banner: (title: string, line: string) => void;
    sound: (name: string) => void;
  },
  saved?: { weeks?: Weeks; sets?: number },
) {
  let week = monday(t.now()),
    back = 0,
    changed = false,
    wait = 0,
    sets = Number.isFinite(saved?.sets)
      ? Math.max(0, Math.min(999, Math.floor(saved!.sets!)))
      : 0;
  const all = new Map<string, { items: Item[]; have: number[] }>(),
    of = (key: string) => {
      let one = all.get(key);
      if (!one) {
        const items = setOf(key),
          was = saved?.weeks?.[key];
        all.set(
          key,
          (one = {
            items,
            have: items.map((q, i) => {
              const n = Array.isArray(was) ? was[i] : 0;
              return Number.isFinite(n) ? Math.max(0, Math.min(q.goal, n)) : 0;
            }),
          }),
        );
      }
      return one;
    },
    shown = () => of(before(week, back)),
    count = (w: { items: Item[]; have: number[] }) =>
      w.items.filter((q, i) => w.have[i] >= q.goal).length;
  function add(deed: Deed, n = 1) {
    const w = shown();
    w.items.forEach((q, i) => {
      if (q.deed !== deed || w.have[i] >= q.goal || !(n > 0)) return;
      w.have[i] = Math.min(
        q.goal,
        q.best ? Math.max(w.have[i], n) : w.have[i] + n,
      );
      if (w.have[i] < q.goal) {
        // Distances only matter to the save when something else does.
        if (!q.unit) changed = true;
        return;
      }
      changed = true;
      const done = count(w),
        last = done === w.items.length;
      if (last) sets++;
      t.pay(q.pay + (last ? whole : 0));
      t.sound("victory");
      t.banner(
        last ? "All five of the week" : "Challenge " + done + " of 5",
        title(q) + " · +" + plain(q.pay + (last ? whole : 0)) + " credits",
      );
    });
  }
  return {
    add,
    get sets() {
      return sets;
    },
    get week() {
      return before(week, back);
    },
    get list() {
      const w = shown();
      return w.items.map((q, i) => ({ ...q, have: w.have[i] }));
    },
    get note() {
      return count(of(week)) + " of 5";
    },
    // A new week may begin while somebody plays.
    step(dt: number) {
      if ((wait -= dt) > 0) return;
      wait = 20;
      const now = monday(t.now());
      if (now === week) return;
      week = now;
      back = 0;
      t.say("A new week: five new challenges on your phone.", 5);
    },
    rows(home: Row): Row[] {
      const w = shown();
      return [
        ...w.items.map((q, i) => {
          const done = w.have[i] >= q.goal;
          return {
            name: title(q),
            note: done
              ? "Done"
              : q.goal > 1
                ? amount(q, w.have[i]) + " · +" + q.pay
                : "+" + q.pay,
            on: done,
            line: q.line,
            run: () => t.say(q.line, 5),
          };
        }),
        {
          name: back
            ? back === 1
              ? "Last week"
              : back + " weeks ago"
            : "This week",
          note: count(w) + " of 5 · change",
          on: false,
          line: "Earlier weeks stay open for a while. Only the one shown counts.",
          run: () => void (back = (back + 1) % open),
        },
        home,
      ];
    },
    save: () => ({
      sets,
      weeks: Object.fromEntries(
        Array.from({ length: open }, (_, i) => before(week, i))
          .map((key) => [
            key,
            all.get(key)?.have.map((n) => Math.round(n * 10) / 10) ??
              saved?.weeks?.[key],
          ])
          .filter(([, v]) => Array.isArray(v) && v.some((n) => n > 0)),
      ) as Weeks,
    }),
    get changed() {
      const was = changed;
      changed = false;
      return was;
    },
  };
}
