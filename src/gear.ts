// What people fight with in Crosstown Heat. The first ten weapons are shared
// with Dead Streets.
import { flamer, grenade, rocket, weapons as shared } from "./outbreak";

export const fists = 10,
  bat = 11,
  knife = 12,
  twins = 13,
  minigun = 14,
  sticky = 15;
const bare = { interval: 0, pellets: 0, color: 0xffffff, mag: 0, load: 0 };
export const weapons = [
  ...shared,
  { ...bare, name: "Fists", damage: 26, spread: 0, kick: 0 },
  { ...bare, name: "Nailed bat", damage: 58, spread: 0, kick: 0 },
  { ...bare, name: "Knife", damage: 48, spread: 0, kick: 0 },
  {
    ...shared[0],
    name: "Twin pistols",
    interval: 0.115,
    mag: 24,
    load: 1.9,
    spread: 0.03,
    kick: 0.009,
  },
  {
    ...shared[5],
    name: "Minigun",
    damage: 30,
    interval: 0.045,
    mag: 200,
    load: 4.4,
    spread: 0.04,
    kick: 0.004,
  },
  { ...shared[grenade], name: "Sticky bombs", interval: 0.7 },
];
// How each hand weapon strikes. The third blow in a row is the hard one.
export const strikes: Record<
  number,
  { time: number; reach: number; arc: number; targets: number; push: number }
> = {
  [fists]: { time: 0.36, reach: 1.7, arc: 0.7, targets: 1, push: 5 },
  [bat]: { time: 0.6, reach: 2.1, arc: 1, targets: 3, push: 11 },
  [knife]: { time: 0.38, reach: 1.75, arc: 0.6, targets: 1, push: 2 },
};
// One number key for each kind. Pressing it again takes the next one.
export const slots = [
  [fists, bat, knife],
  [0, twins],
  [4],
  [2],
  [1, 3],
  [rocket, flamer, minigun],
  [grenade, sticky],
];
export const order = slots.flat();
// Things that make guns better. One purchase fits every gun of its list.
export const extras = [
  {
    name: "Silencer",
    line: "Pistols, SMG and rifles",
    fits: [0, 1, 3, 4, twins],
  },
  { name: "Bigger magazines", line: "Half as much again", fits: [] },
  {
    name: "Laser sight",
    line: "Closer groups from the hip",
    fits: [0, 1, 2, 3, 4, twins],
  },
];
export const silencer = 0,
  drums = 1,
  laser = 2;
export type Ware = {
  name: string;
  // Which weapon, or -1 for the vest.
  gun: number;
  rounds: number;
  price: number;
  // Or one of the extras.
  extra?: number;
};
export const stock: Ware[] = [
  { name: "SMG", gun: 4, rounds: 160, price: 500 },
  { name: "Scattergun", gun: 2, rounds: 36, price: 800 },
  { name: "Carbine", gun: 1, rounds: 150, price: 1200 },
  { name: "Marksman", gun: 3, rounds: 25, price: 1800 },
  { name: "Grenades", gun: grenade, rounds: 5, price: 400 },
  { name: "Rocket launcher", gun: rocket, rounds: 4, price: 2600 },
  { name: "Armour vest", gun: -1, rounds: 100, price: 350 },
  { name: "Nailed bat", gun: bat, rounds: 0, price: 80 },
  { name: "Knife", gun: knife, rounds: 0, price: 120 },
  { name: "Twin pistols", gun: twins, rounds: 120, price: 700 },
  { name: "Sticky bombs", gun: sticky, rounds: 5, price: 600 },
  { name: "Flamethrower", gun: flamer, rounds: 330, price: 2200 },
  { name: "Minigun", gun: minigun, rounds: 600, price: 4500 },
  ...[450, 600, 500].map((price, extra) => ({
    name: extras[extra].name,
    gun: -1,
    rounds: 0,
    price,
    extra,
  })),
];
// The counter shows this many at once.
export const page = 7;
export { flamer, grenade, rocket };
