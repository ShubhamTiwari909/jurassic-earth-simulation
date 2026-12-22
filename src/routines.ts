import { forecast } from "./weather";
import type { Pedestrian } from "./transit";
type Stop = [number, number, number, string];
// Seconds since 08:00, x, z and activity. Routes follow the two cleared
// aisles and their common pavement. A day repeats every 1,200 seconds.
const courier: Stop[] = [
  [0, -133, 68, "Collecting produce"],
  [11, -133, 82, "Leaving garage"],
  [38, -167, 82, "Delivery round"],
  [51, -167, 66, "Stocking shelves"],
  [182, -167, 66, "Stocking shelves"],
  [195, -167, 82, "Leaving shop"],
  [222, -133, 82, "Lunch break"],
  [236, -133, 65, "Lunch break"],
  [284, -133, 65, "Waiting out shower"],
  [300, -133, 82, "Afternoon round"],
  [328, -167, 82, "Afternoon round"],
  [341, -167, 66, "Helping customers"],
  [487, -167, 66, "Closing shop"],
  [500, -167, 82, "Walking home"],
  [527, -133, 82, "Walking home"],
  [538, -133, 68, "Off duty"],
  [1200, -133, 68, "Off duty"],
];
function local(x: number, z: number, activity: string): Stop[] {
  return [
    [0, x, z - 5, "At home"],
    [24, x, z + 8, activity],
    [37, x, z + 16, "Outside"],
    [62, x + 5, z + 16, "Morning walk"],
    [115, x + 5, z + 16, "Taking a break"],
    [120, x, z + 16, "Returning"],
    [138, x, z - 5, activity],
    [200, x, z - 5, activity],
    [218, x, z + 16, "Lunch"],
    [257, x, z + 16, "Lunch"],
    [275, x, z - 5, activity],
    [490, x, z - 5, activity],
    [510, x, z + 16, "Evening walk"],
    [535, x, z + 16, "Evening walk"],
    [555, x, z - 5, "At home"],
    [1200, x, z - 5, "At home"],
  ];
}
const routes = [
  courier,
  local(167, -133, "Sorting records"),
  local(-133, -133, "At reception"),
];
export function routine(id: number, time: number): Pedestrian {
  const stops = routes[id - 100],
    t = time % 1200;
  // Stay in the shop through severe weather instead of making the second run.
  const delay =
    id === 100 &&
    forecast("city", Math.floor(time / 1200) * 1200 + 330, 0, 0).rain > 0.36
      ? 95
      : 0;
  let length = 0;
  const at = (i: number) => stops[i][0] + (i >= 8 && i <= 11 ? delay : 0);
  for (let i = 1; i < stops.length; i++) {
    const [, x, z, task] = stops[i - 1],
      [, u, v, next] = stops[i];
    const distance = Math.hypot(u - x, v - z);
    if (t < at(i)) {
      const span = at(i) - at(i - 1),
        f = (t - at(i - 1)) / span;
      return {
        id,
        deck: undefined,
        x: x + (u - x) * f,
        z: z + (v - z) * f,
        yaw: distance ? Math.atan2(z - v, u - x) : -Math.PI / 2,
        phase: ((length + distance * f) * Math.PI * 2) / 1.41,
        speed: distance / span,
        activity: distance ? next : i === 8 && !delay ? "Lunch break" : task,
      };
    }
    length += distance;
  }
  throw Error("Invalid schedule time");
}
export function residents(time: number, x: number, z: number, range: number) {
  if (Math.abs(x) > 200 + range || Math.abs(z) > 160 + range) return [];
  return routes.flatMap((_, i) => {
    const a = routine(100 + i, time);
    return Math.hypot(a.x - x, a.z - z) < range ? [a] : [];
  });
}
export function approaching(
  x: number,
  z: number,
  yaw: number,
  speed: number,
  px: number,
  pz: number,
) {
  const dx = px - x,
    dz = pz - z;
  const ahead = -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) * Math.sign(speed);
  return (
    Math.abs(speed) > 2 &&
    ahead > 0 &&
    ahead < Math.min(14, 3 + Math.abs(speed)) &&
    Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 2.35
  );
}
