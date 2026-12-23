import * as T from "three";
import type { Rig } from "./avatar";
// Body movements for the city: dancing, lifting, running on the spot, boxing.
const { PI, sin, cos, abs, max, floor } = Math;
const sides = [
  ["L", 1],
  ["R", -1],
] as const;
export function dance(a: Rig, body: T.Object3D, beat: number, who = 0) {
  const bounce = abs(sin(PI * beat)),
    step = floor(beat / 8 + who * 1.7) % 4,
    sway = sin((PI * beat) / 2),
    base = body.position.y;
  if (step === 3) {
    // Running man, on the spot.
    a(PI * beat, 1.9, 0.1, false, beat);
    body.position.y = base + 0.05 * bounce;
    return;
  }
  a(0, 0, 0.12 + 0.1 * (1 - bounce), false, beat);
  a.set("Torso", 0.05 + 0.07 * bounce, sway * 0.3, sway * 0.12);
  a.set("Head", -0.05 + 0.16 * bounce, sway * 0.2, 0);
  for (const [s, k] of sides) {
    const lead = max(0, k * sway);
    a.set("UpperLeg" + s, -0.18 - lead * 0.42, 0, k * 0.08);
    a.set("LowerLeg" + s, 0.36 + lead * 0.6, 0, 0);
    a.set("Foot" + s, -0.16, 0, 0);
    if (step === 0) {
      // Bent arms that pump with the beat.
      a.set("UpperArm" + s, -0.5 + 0.35 * sin(PI * beat + k), 0, -k * 1.15);
      a.set("LowerArm" + s, 0, -k * (1.5 + 0.3 * bounce), 0);
    } else if (step === 1) {
      // Hands in the air.
      a.set("UpperArm" + s, -0.25, 0, k * (0.85 + 0.25 * sway * k));
      a.set("LowerArm" + s, 0, -k * 0.25, k * (0.4 + 0.3 * bounce));
    } else {
      // Point up on one side, hand on the hip on the other, then swap.
      const up = (sway > 0 ? 1 : -1) === k;
      a.set("UpperArm" + s, up ? -0.2 : 0.35, 0, up ? k * 0.95 : -k * 0.75);
      a.set("LowerArm" + s, 0, -k * (up ? 0.1 : 1.75), 0);
    }
  }
  body.position.y = base - 0.045 * (1 - bounce) - 0.02;
}
const basis = new T.Matrix4(),
  grip = new T.Vector3(),
  elbow = new T.Vector3();
// On the back on a bench that runs east and west, head to the west.
export function bench(
  a: Rig,
  body: T.Object3D,
  bar: { x: number; y: number; z: number },
) {
  body.position.set(bar.x + 1.36, 0.66, bar.z);
  basis.makeBasis(
    new T.Vector3(0, 0, -1),
    new T.Vector3(-1, 0, 0),
    new T.Vector3(0, 1, 0),
  );
  body.quaternion.setFromRotationMatrix(basis);
  a(0, 0, 0, false, 0);
  a.set("Torso", 0, 0, 0);
  a.set("Head", 0.05, 0, 0);
  for (const [s, k] of sides) {
    a.set("UpperLeg" + s, 0.12, 0, k * 0.16);
    a.set("LowerLeg" + s, 1.35, 0, 0);
    a.set("Foot" + s, 0.1, 0, 0);
  }
  body.updateMatrixWorld(true);
  for (const side of [0, 1] as const) {
    const k = side ? 1 : -1;
    a.hold(
      side,
      grip.set(bar.x + 0.03, bar.y - 0.06, bar.z + k * 0.4),
      elbow.set(0.25, -1, k * 0.9),
    );
  }
}
export function jog(
  a: Rig,
  body: T.Object3D,
  at: T.Vector3,
  yaw: number,
  phase: number,
  speed: number,
) {
  body.position.copy(at);
  body.rotation.set(0, yaw, 0);
  a(phase, speed, 0, false, phase);
  body.position.y += 0.05 * abs(cos(phase)) * Math.min(1, speed / 3);
}
// Facing south, fists up. `since` is the time after the last punch.
export function box(
  a: Rig,
  body: T.Object3D,
  t: number,
  since: number,
  hit: "left" | "right" | "up" | "down" | "go",
  target: { x: number; y: number; z: number },
) {
  const out = since < 0.34 ? sin((PI * since) / 0.34) : 0,
    fist = hit === "left" || hit === "up" ? 0 : 1,
    bob = sin(t * 5) * 0.02;
  body.rotation.set(0, 0, 0);
  body.position.y += bob;
  a(0, 0, 0.16, false, t);
  a.set("Torso", 0.12 + 0.1 * out, (fist ? 0.55 : -0.55) * out - 0.15, 0);
  for (const [s, k] of sides) {
    a.set("UpperLeg" + s, k > 0 ? -0.42 : 0.1, 0, k * 0.1);
    a.set("LowerLeg" + s, k > 0 ? 0.45 : 0.3, 0, 0);
    a.set("Foot" + s, k > 0 ? -0.03 : -0.3, 0, 0);
  }
  body.updateMatrixWorld(true);
  const { x, z } = body.position,
    tall = hit === "up" ? 0.22 : hit === "down" ? -0.28 : 0;
  for (const side of [0, 1] as const) {
    // The left hand of somebody who faces south is to the east.
    const k = side ? -1 : 1,
      go = side === fist ? out : 0;
    grip.set(
      x + k * 0.13 + (target.x - k * 0.02 - x - k * 0.13) * go,
      1.36 + bob + (target.y + tall - 1.36) * go,
      z + 0.3 + (target.z - z - 0.3) * go,
    );
    a.hold(side, grip, elbow.set(k * 0.6, -1, -0.2));
  }
}
