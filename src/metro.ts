// Half extents in metres. The original two-kilometre core stays at the origin.
export const cityBounds = { x: 5000, z: 4000 } as const;
export const expressStops = [
  {
    name: "West express · GT",
    x: -4550,
    z: -1592,
    yaw: -Math.PI / 2,
    model: 0,
  },
  { name: "East express · SUV", x: 4550, z: 1592, yaw: Math.PI / 2, model: 1 },
  { name: "North express · Volt", x: -2392, z: -3550, yaw: Math.PI, model: 2 },
  { name: "South express · Cruiser", x: 2392, z: 3550, yaw: 0, model: 3 },
] as const;
export const expressPlaces = Object.fromEntries(
  expressStops.map(({ name, x, z, yaw }) => [
    name,
    [x + Math.sin(yaw) * 3.4, z + Math.cos(yaw) * 3.4] as const,
  ]),
);
export const isExpress = (vertical: boolean, axis: number) =>
  Math.abs(axis) === (vertical ? 2400 : 1600);
