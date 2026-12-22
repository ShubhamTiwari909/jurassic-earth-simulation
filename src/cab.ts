import type { Pose } from "./navigation";
import { lines, regionalTrain } from "./regional";
import { schedule, half, period, track } from "./transit";
import { localLine, onboard, service } from "./rail-clock";
import { moveDeck } from "./journey";

// Drive the existing train on its own service clock. Other lines, traffic
// and the day/night cycle keep advancing at their ordinary rates.
function leg(p: Pose, t = p.time) {
  const line = p.rail ?? localLine,
    loop = line === localLine;
  const time = service(p, line, t),
    interval = loop ? period : 40,
    base = Math.floor(time / interval) * interval;
  const length = loop ? half : 1000;
  const local = time - base;
  const distance = loop
    ? schedule(time).d % half
    : Math.max(0, (local - 8) / 32);
  const metres = loop ? distance : 1000 * distance ** 2 * (3 - 2 * distance);
  const docked = local < (loop ? 12 : 8);
  const next = loop
    ? schedule(time).segment
      ? "Garden Exchange"
      : "North Terminal"
    : lines[line].name +
      " " +
      (regionalTrain(line, time).from + regionalTrain(line, time).dir + 1);
  return { line, loop, base, interval, length, metres, local, docked, next };
}
export function cabStatus(p: Pose) {
  const a = leg(p);
  return { ...a, remaining: Math.ceil(a.length - a.metres) };
}
export function toggleCab(p: Pose) {
  if (!onboard(p)) return;
  if (p.cab) {
    delete p.cab;
    return;
  }
  const a = leg(p);
  const phase = Math.max(0, (a.local - 8) / 32);
  const speed = a.loop
    ? (Math.min(1, Math.max(0, (a.local - 12) / 8), (period - a.local) / 8) *
        half) /
      66
    : (6000 / 32) * phase * (1 - phase);
  p.cab = { speed, hold: 0 };
  if (a.docked) {
    const offsets = (p.offsets ??= [0, 0, 0]);
    offsets[a.line] = a.base + 3 - p.time;
  }
}
// Inverse of the passenger timetable curves, in seconds from the last station.
function clockAt(loop: boolean, metres: number) {
  if (!loop)
    return 8 + 32 * (0.5 - Math.sin(Math.asin(1 - (2 * metres) / 1000) / 3));
  const u = (66 * metres) / half;
  return (
    12 +
    (u < 4 ? Math.sqrt(16 * u) : u > 62 ? 74 - Math.sqrt(16 * (66 - u)) : u + 4)
  );
}
export function driveTrain(p: Pose, dt: number, input: number, brake: boolean) {
  const cab = p.cab;
  if (!cab) return;
  const a = leg(p, p.time - dt),
    left = a.length - a.metres;
  const throttle = Math.min(1, Math.max(0, input));
  cab.hold = Math.max(0, cab.hold - dt);
  const acceleration = brake
    ? -4.5
    : input < -0.05
      ? -2.8
      : throttle * 1.85 - 0.06;
  const speed = Math.min(
    a.loop ? 19 : 42,
    Math.max(0, cab.speed + acceleration * dt),
  );
  // Station protection limits speed by remaining stopping distance.
  cab.speed = cab.hold ? 0 : Math.min(speed, Math.sqrt(2 * 2.5 * left));
  const travel = cab.speed * dt;
  let time = a.base + a.local;
  if (left <= travel + 0.001) {
    time = a.base + a.interval + 3;
    cab.speed = 0;
    cab.hold = 3;
  } else if (travel > 0) time = a.base + clockAt(a.loop, a.metres + travel);
  const offsets = (p.offsets ??= [0, 0, 0]);
  offsets[a.line] = time - p.time;
  if (a.loop) moveDeck(p, 0, 0, 0);
  else {
    const q = regionalTrain(a.line, time);
    p.x = q.x;
    p.z = q.z;
  }
}
export function cabView(p: Pose) {
  if (p.rail !== undefined) {
    const l = lines[p.rail],
      { dir } = regionalTrain(p.rail, service(p, p.rail, p.time));
    return {
      x: p.x + (l.vertical ? 0 : dir * 18.1),
      z: p.z + (l.vertical ? dir * 18.1 : 0),
      yaw: l.vertical ? (dir > 0 ? Math.PI : 0) : (-dir * Math.PI) / 2,
    };
  }
  const d = schedule(service(p, localLine, p.time)).d;
  const nose = track(d + 17.6),
    ahead = track(d + 21);
  return {
    x: nose.x,
    z: nose.y,
    yaw: Math.atan2(nose.x - ahead.x, nose.y - ahead.y),
  };
}
