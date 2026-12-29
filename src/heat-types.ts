// What the rules of Crosstown Heat work with. The rules are in heat.ts.
import type { Duty } from "./badge";
import type { Livery } from "./calls";
import type { Craft } from "./craft";
import type { Spot } from "./crosstown";
import type { motion } from "./driving";
import type { EstateSave } from "./estate";
import type { Turn } from "./guest";
import type { Mods } from "./mods";
import type { Rural } from "./outback";
import type { SquadSave } from "./squad";
import type { Paths } from "./story";
import type { Told } from "./strangers";
import type { Story } from "./gossip";
import type { TurfSave } from "./turf";
import type { Block } from "./types";
import type { Weeks } from "./weekly";

export type Kind = "car" | "jeep" | "tank" | "heli" | "plane" | "boat";
export type Role = "civil" | "police" | "army" | "crew" | "gang";
export type Car = {
  id: number;
  kind: Kind;
  // Index into the drivable models. Jeeps and tanks borrow the SUV's size.
  model: number;
  paint?: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  v: ReturnType<typeof motion>;
  // Speed from a knock, on top of the wheels.
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  // Seconds until a burning car blows up.
  burning?: number;
  dead: boolean;
  // Who drives, when it is not the player.
  driver?: "police" | "army" | "flees" | "gang" | "races" | "errand";
  gang?: number;
  // Where a gang car is going. It follows the player as its prey.
  goal?: Spot;
  prey?: boolean;
  crew: number;
  tag?: string;
  turret: number;
  path: Spot[];
  think: number;
  stuck: number;
  back: number;
  wait: number;
  idle: number;
  // The side that a burst tyre pulls to.
  flat?: number;
  // Part of a roadblock.
  hold?: boolean;
  // A van with a special unit.
  van?: boolean;
  // An ambulance or a fire engine.
  livery?: Livery;
  // Nose up or down on a ramp and in the air.
  tilt?: number;
  // Sideways, on a slope, and how fast the ground under it rises.
  roll?: number;
  climb?: number;
  // Parts from the workshop.
  mods?: Mods;
  // Crossings still ahead of a car on an errand, and whether it is there.
  way?: Spot[];
  pace?: number;
  there?: boolean;
  near?: Spot;
  // Which plane, boat or heavy helicopter it is.
  craft?: Craft;
  // What hangs under it, and whether this hangs somewhere.
  load?: Car;
  hung?: boolean;
  // Where the searchlight of a helicopter falls.
  beam?: Spot;
};
export type Person = {
  // Heavier armour and a rifle.
  elite?: boolean;
  id: number;
  role: Role;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  speed: number;
  phase: number;
  state: "walk" | "flee" | "post" | "fight" | "down";
  // Seconds in the state, and until the next shot.
  age: number;
  cool: number;
  aim: number;
  tag?: string;
  post?: [Spot, Spot?];
  leg: number;
  // Walking direction along a street.
  dir?: Spot;
  notice: number;
  // Members of a gang: which one, their corner, seconds of anger at the
  // player, whom they fight and when they look round again.
  gang?: number;
  corner?: number;
  raid?: boolean;
  mad?: number;
  foe?: Person;
  watch?: number;
  // One of the player's crew: the name, the seat in the car, and seconds of
  // being left behind or waiting for the car.
  mate?: string;
  seat?: number;
  lost?: number;
  wait?: number;
  // People at work, or waiting for a cab, do not run away.
  calm?: boolean;
  act?: "dance" | "lie" | "wave";
  // The second player, a long gun in their hands, and how high they look.
  guest?: boolean;
  long?: boolean;
  look?: number;
  // Seconds left of standing and staring at somebody known.
  awe?: number;
  goal?: Spot;
  // Somebody the police want: whether they run, for how long, and where to.
  runs?: { off?: boolean; t?: number; to?: Spot; last?: Spot; stuck?: number };
};
export type Drop = Spot & {
  y: number;
  kind: "cash" | "ammo" | "health" | "armour" | "case" | "grab";
  n: number;
  age: number;
};
export type Shell = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kind: "grenade" | "rocket" | "sticky";
  fuse: number;
  mine: boolean;
  // A sticky bomb that found its place, perhaps on something that moves.
  stuck?: boolean;
  on?: { x: number; y?: number; z: number };
  at?: Point;
  // What a missile follows, or null once it has lost it.
  prey?: Car | null;
};
// Loud attacks are crimes, a tick is a later part of one, and nobody ever
// hears of a silent one.
export type How = "loud" | "tick" | "silent";
export type Fx =
  | { type: "sound"; name: string; gun: number; x: number; z: number }
  | { type: "trace"; from: Point; to: Point; mine: boolean }
  | { type: "flame"; from: Point; dir: Point }
  | { type: "water"; from: Point; to: Point }
  | { type: "spark"; at: Point; dir: Point; block?: Block; soft?: boolean }
  | { type: "blast"; at: Point; size: number }
  | { type: "kick"; gun: number }
  | { type: "hurt"; from: Spot };
export type Point = { x: number; y: number; z: number };
export type Input = {
  forward: number;
  right: number;
  // Up and down in the air. On foot, up is the jump and down the crouch.
  up: boolean;
  down: boolean;
  run: boolean;
  fire: boolean;
  aim: boolean;
  boost: boolean;
  // Dive out of the way, and set off the sticky bombs.
  roll?: boolean;
  trigger?: boolean;
  yaw: number;
  pitch: number;
};
export type World = {
  blocks: Block[];
  rain: number;
  // From 0 by day to 1 at night.
  dark?: number;
  // Whether the player hears a car radio.
  radio?: boolean;
  // What the second player does.
  second?: Turn;
};
// Screens of the phone, and sheets to read.
export type Screen = "map" | "camera" | "treasure" | "paper" | "wall";
export type Save = {
  rural?: Partial<Rural>;
  press?: Story[];
  // Progress on the challenges of the last weeks, and finished sets.
  weeks?: Weeks;
  sets?: number;
  cash: number;
  done: number;
  // The step of the next job to go on from.
  step?: number;
  guns: number[];
  reserve: number[];
  armour: number;
  cases: number[];
  // What the four gangs think of the player.
  standing: number[];
  // Who owns the four districts, and the money waiting there.
  turf: TurfSave;
  // Respect, and who came along.
  squad: SquadSave;
  // Silencer, magazines, laser.
  kit: number[];
  outfit: number;
  // Best times of the ring races.
  best: (number | null)[];
  // Finished parts of the heists.
  heists: number;
  // Homes, garages with their cars, and firms.
  estate: EstateSave;
  // Best runs of the three side jobs, races won, jumps made, people helped,
  // and whether everything was finished once.
  calls: number[];
  won: number[];
  jumps: number[];
  helped: number;
  whole: boolean;
  // Practice in the five skills.
  skills: number[];
  // Won drag races, and the best points of each drift meet.
  drags: number;
  drifts: number[];
  // Ways out of the prison that worked.
  breaks?: number[];
  // People and quarters helped on storm nights.
  storm?: { saved: number; fixed: number };
  // The best medal of every story job, and what the player decided.
  medals: number[];
  paths: Paths;
  // Work for the police: points for the rank, and closed cases.
  duty: Duty;
} & Told;
