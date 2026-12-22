import * as T from "three";
import { model } from "./assets";
import { cameraDistance } from "./driving";
import type { Pose } from "./navigation";
import type { Block } from "./types";

// Express rotations in bind-space axes so left and right bones can have different rolls.
export function rig(root: T.Object3D) {
  root.updateMatrixWorld(true);
  const joints = new Map<string, (x: number, y: number, z: number) => void>();
  root.traverse((b) => {
    if (b instanceof T.Mesh) b.castShadow = true;
    if (!(b instanceof T.Bone)) return;
    const rest = b.quaternion.clone(),
      basis = b.parent!.getWorldQuaternion(new T.Quaternion()),
      inv = basis.clone().invert(),
      q = new T.Quaternion(),
      e = new T.Euler();
    joints.set(b.name, (x, y, z) =>
      b.quaternion
        .copy(inv)
        .multiply(q.setFromEuler(e.set(x, y, z)))
        .multiply(basis)
        .multiply(rest),
    );
  });
  return (
    phase: number,
    speed: number,
    bend: number,
    air: boolean,
    t: number,
    reach = 0,
    look = 0,
    nod = 0,
    gesture = 0,
    seated = false,
  ) => {
    const stride = Math.min(1, speed / 1.4),
      run = Math.min(1, Math.max(0, (speed - 1.6) / 2)),
      swing = Math.sin(phase) * stride;
    joints.get("Torso")?.(
      0.06 + run * 0.18 + bend * 0.38 + 0.015 * Math.sin(t * 3),
      swing * 0.13,
      0,
    );
    joints.get("Head")?.(-0.08 - bend * 0.3 + nod, -swing * 0.12 + look, 0);
    for (const side of ["L", "R"]) {
      const sign = side === "L" ? 1 : -1,
        step = sign * swing,
        lift = Math.max(0, sign * Math.cos(phase)) * stride;
      const knee =
        0.1 + lift * (0.55 + run * 0.6) + bend * 1.3 + (air ? 0.72 : 0);
      joints.get("UpperLeg" + side)?.(
        -knee * 0.5 - step * (0.32 + run * 0.28),
        0,
        seated ? sign * 0.86 : 0,
      );
      joints.get("LowerLeg" + side)?.(knee, 0, 0);
      joints.get("Foot" + side)?.(-knee * 0.5 + step * 0.24, 0, 0);
      joints.get("UpperArm" + side)?.(
        step * 0.42 - 0.1 - bend * 0.3 - reach - (side === "R" ? gesture : 0),
        0,
        -sign * (air ? 0.96 : 1.39),
      );
      joints.get("LowerArm" + side)?.(
        0,
        -sign *
          (0.24 +
            run * 0.85 +
            reach * 0.4 +
            (side === "R" ? gesture * 0.85 : 0)),
        0,
      );
    }
  };
}
// Whole-body motion for rolls and gliding. roll and bank are in radians.
export type Stunt = { roll: number; bank: number; gliding: boolean };
export function explorer() {
  let animate: ReturnType<typeof rig> | undefined,
    loading = false,
    disposed = false;
  const body = new T.Group();
  let entry: { x: number; z: number; time: number } | undefined;
  return {
    body,
    board(p: Pose) {
      entry = { x: p.x, z: p.z, time: p.time };
    },
    update(
      scene: T.Scene,
      p: Pose,
      camera: T.PerspectiveCamera,
      blocks: Block[],
      feet: number,
      phase: number,
      speed: number,
      enabled: boolean,
      crouch: boolean,
      air: boolean,
      seat?: T.Vector3,
      stunt?: Stunt,
    ) {
      body.visible = false;
      if (
        !enabled ||
        p.depth !== undefined ||
        p.deck ||
        p.express ||
        p.rail !== undefined
      )
        return;
      if (!loading) {
        loading = true;
        model("explorer")
          .then(({ root }) => {
            if (disposed) return;
            animate = rig(root);
            body.add(root);
          })
          .catch(() => {
            loading = false;
          });
      }
      if (!animate) return;
      if (body.parent !== scene) scene.add(body);
      let bend = crouch ? 1 : 0,
        reach = 0;
      body.position.set(p.x, feet, p.z);
      body.rotation.set(0, p.yaw + Math.PI, 0, "YXZ");
      if (p.mount && seat) {
        const a = p.air;
        body.rotation.set(
          a
            ? -Math.atan2(a.rise, Math.max(10, a.speed)) * 0.48 -
                (a.landing ? 0.21 : 0)
            : 0,
          (a?.heading ?? p.yaw) + Math.PI,
          -(a?.bank ?? 0),
          "YXZ",
        );
        body.position.copy(seat);
        body.translateY(-0.79);
        body.visible = true;
        animate(0, 0, a ? 1 : 0.75, false, p.time, 0.53, 0, 0, 0, true);
        return;
      }
      if (p.vehicle !== undefined) {
        if (!entry) return;
        const u = (p.time - entry.time) / 0.72;
        if (u < 0 || u >= 1) {
          entry = undefined;
          return;
        }
        body.position.set(
          T.MathUtils.lerp(entry.x, p.x, u),
          0.15 * u,
          T.MathUtils.lerp(entry.z, p.z, u),
        );
        body.rotation.y = Math.atan2(p.x - entry.x, p.z - entry.z);
        reach = Math.sin(u * Math.PI);
        bend = u;
      } else {
        entry = undefined;
        const back = cameraDistance(
          p,
          stunt?.gliding ? 8.2 : stunt ? 5 : 3.7,
          blocks,
          feet,
        );
        if (back < 0.95) return;
        const pitch = T.MathUtils.clamp(p.pitch - 0.22, -0.95, 0.27);
        camera.rotation.x = pitch;
        camera.position.set(
          p.x + Math.sin(p.yaw) * back * Math.cos(pitch),
          feet +
            Math.max(
              0.65,
              (stunt?.gliding ? 2.6 : 1.31) -
                bend * 0.32 -
                Math.sin(pitch) * back,
            ),
          p.z + Math.cos(p.yaw) * back * Math.cos(pitch),
        );
      }
      body.position.y +=
        Math.abs(Math.cos(phase)) * 0.035 * Math.min(1, speed) - bend * 0.24;
      body.visible = true;
      if (stunt) {
        // Turn about the waist, not the feet.
        body.rotation.set(stunt.roll, p.yaw + Math.PI, -stunt.bank, "YXZ");
        body.position.y += stunt.gliding ? 1.05 : 0.55;
        body.translateY(stunt.gliding ? -1.05 : -0.75);
        animate(
          0,
          0,
          stunt.gliding ? 0.15 : 1,
          true,
          p.time,
          stunt.gliding ? 2.1 : 0.9,
        );
        return;
      }
      animate(phase, speed, bend, air, p.time, reach);
    },
    dispose() {
      disposed = true;
      body.removeFromParent();
      body.traverse((b) => {
        if (b instanceof T.SkinnedMesh) b.skeleton.dispose();
      });
    },
  };
}
