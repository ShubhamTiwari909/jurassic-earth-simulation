// Places that matter while the police are looking for somebody.
import type { Spot } from "./crosstown";
// Badges that take a star away, in corners away from the traffic.
export const bribes: Spot[] = [
  { x: -188.5, z: 111.5 },
  { x: 88.5, z: -211.5 },
  { x: 311.5, z: 88.5 },
  { x: -388.5, z: -188.5 },
  { x: -111.5, z: -388.5 },
  { x: 188.5, z: 311.5 },
  { x: 511.5, z: -111.5 },
  { x: -288.5, z: 311.5 },
];
// What the clothes shop sells, and what it takes for it.
export const fitting = 60;
const look = {
  hair: -1,
  cut: 0,
  hat: 0,
  pack: false,
  arms: 0,
  chest: 0,
  thighs: 0,
};
export const outfits = [
  {
    name: "Traveller",
    look: { ...look, jacket: -1, trim: -1, legs: -1, boots: -1, pack: true },
  },
  {
    name: "Palm shirt",
    look: {
      ...look,
      jacket: 0x1f8a86,
      trim: 0xf1e3c4,
      legs: 0xcfc3a5,
      boots: 0x7a5232,
    },
  },
  {
    name: "Night driver",
    look: {
      ...look,
      jacket: 0x1b1d22,
      trim: 0x8f1d24,
      legs: 0x23262e,
      boots: 0x111214,
      hat: 1,
    },
  },
  {
    name: "Track suit",
    look: {
      ...look,
      jacket: 0xa3262c,
      trim: 0xf0efe9,
      legs: 0xa3262c,
      boots: 0xe9e7e0,
    },
  },
  {
    name: "Dock worker",
    look: {
      ...look,
      jacket: 0xd98a1f,
      trim: 0x3a4552,
      legs: 0x2f4560,
      boots: 0x4b3a28,
      hat: 2,
    },
  },
  {
    name: "White suit",
    look: {
      ...look,
      jacket: 0xe9e4d8,
      trim: 0x2b3a55,
      legs: 0xe4dfd2,
      boots: 0x5a3a22,
    },
  },
  // Only from the desk of the police station.
  {
    name: "Uniform",
    look: {
      ...look,
      jacket: 0x23385c,
      trim: 0xd9b23c,
      legs: 0x1a2437,
      boots: 0x101216,
      hat: 1,
    },
  },
];
export const uniform = outfits.length - 1;
