import { contact, flex, type Surface } from "./footing";
import { captured } from "./stride";
import * as T from "three";
import { model } from "./assets";
import { cameraDistance } from "./driving";
import type { Pose } from "./navigation";
import type { Hang } from "./aerial-view";
import type { Look } from "./life";
import { dresser } from "./outfit";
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
  const pose = (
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
    ground?: { surface: Surface; body: T.Group },
  ) => {
    const stride = Math.min(1, speed / 1.4),
      run = Math.min(1, Math.max(0, (speed - 1.6) / 2)),
      swing = Math.sin(phase) * stride;
    joints.get("Torso")?.(
      0.06 + run * 0.18 + bend * 0.38 + 0.015 * Math.sin(t * 3),
      swing * 0.13,
      seated || air ? 0 : 0.035 * stride * Math.cos(phase),
    );
    joints.get("Head")?.(-0.08 - bend * 0.3 + nod, -swing * 0.12 + look, 0);
    const legs = ground
      ? ([] as {
          side: string;
          hip: number;
          knee: number;
          foot: number;
          rise: number;
          pitch: number;
        }[])
      : undefined;
    for (const side of ["L", "R"]) {
      const sign = side === "L" ? 1 : -1,
        step = sign * swing,
        lift = Math.max(0, sign * Math.cos(phase)) * stride;
      const clip = captured(phase, run, sign < 0);
      const weight = air || seated ? 0 : stride * Math.max(0, 1 - bend * 2);
      const arms = gesture || reach ? 0 : weight;
      const knee = T.MathUtils.lerp(
        0.1 + lift * (0.55 + run * 0.6) + bend * 1.3 + (air ? 0.72 : 0),
        clip.knee,
        weight,
      );
      const hip = T.MathUtils.lerp(
        -knee * 0.5 - step * (0.32 + run * 0.28),
        clip.hip,
        weight,
      );
      if (ground && legs) {
        const { body, surface } = ground;
        const { x, z } = body.position;
        legs.push({
          side,
          hip,
          knee,
          foot: -knee * 0.5 + step * 0.24,
          ...contact(
            surface,
            x,
            z,
            body.rotation.y - Math.PI,
            sign,
            hip,
            knee,
            surface(x, z),
          ),
        });
      }
      joints.get("UpperLeg" + side)?.(hip, 0, seated ? sign * 0.86 : 0);
      joints.get("LowerLeg" + side)?.(knee, 0, 0);
      joints.get("Foot" + side)?.(-knee * 0.5 + step * 0.24, 0, 0);
      joints.get("UpperArm" + side)?.(
        T.MathUtils.lerp(
          step * (0.42 + 0.16 * run) +
            (air || seated || reach
              ? 0
              : 0.035 * (1 - stride) * Math.sin(t * 2.1 + sign)) -
            0.1 -
            bend * 0.3 -
            reach -
            (side === "R" ? gesture : 0),
          clip.shoulder - 0.12,
          arms,
        ),
        0,
        -sign * (air ? 0.96 : 1.39),
      );
      joints.get("LowerArm" + side)?.(
        0,
        -sign *
          T.MathUtils.lerp(
            0.24 +
              run * 0.85 +
              reach * 0.4 +
              (side === "R" ? gesture * 0.85 : 0),
            Math.min(1.85, clip.elbow),
            arms,
          ),
        0,
      );
    }
    if (ground && legs) {
      const drop = Math.min(0, legs[0].rise, legs[1].rise);
      ground.body.position.y += drop;
      for (const leg of legs) {
        const a = flex(leg.hip, leg.knee, leg.rise - drop);
        joints.get("UpperLeg" + leg.side)?.(a.hip, 0, 0);
        joints.get("LowerLeg" + leg.side)?.(a.knee, 0, 0);
        joints.get("Foot" + leg.side)?.(leg.foot + a.ankle + leg.pitch, 0, 0);
      }
    }
  };
  // Direct control of single joints, in the same bind-space axes.
  const set = (name: string, x: number, y: number, z: number) =>
    joints.get(name)?.(x, y, z);
  return Object.assign(pose, {
    set,
    hold: grasp(root, ["UpperArm", "LowerArm", "Hand"]),
    // The same for a leg, with the knee towards the given direction.
    stand: grasp(root, ["UpperLeg", "LowerLeg", "Foot"]),
  });
}
// Bend an arm so that its hand reaches a point in the world. The elbow drops
// towards the given direction.
function grasp(root: T.Object3D, names: string[]) {
  const bone = (n: string) => root.getObjectByName(n);
  const arms = ["L", "R"].map((s) => names.map((n) => bone(n + s)));
  const [s, e, h, to, pole, was, now] = Array.from(
      { length: 7 },
      () => new T.Vector3(),
    ),
    q = new T.Quaternion(),
    basis = new T.Quaternion(),
    inv = new T.Quaternion();
  // Turn a bone in world space so that one direction becomes another.
  function swing(b: T.Object3D, from: T.Vector3, into: T.Vector3) {
    q.setFromUnitVectors(from.normalize(), into.normalize());
    b.parent!.getWorldQuaternion(basis);
    inv.copy(basis).invert();
    b.quaternion.premultiply(basis).premultiply(q).premultiply(inv);
    b.updateWorldMatrix(false, true);
  }
  return (side: 0 | 1, target: T.Vector3, down: T.Vector3) => {
    const [upper, lower, hand] = arms[side];
    if (!upper || !lower || !hand) return;
    upper.updateWorldMatrix(true, true);
    s.setFromMatrixPosition(upper.matrixWorld);
    e.setFromMatrixPosition(lower.matrixWorld);
    h.setFromMatrixPosition(hand.matrixWorld);
    const a = s.distanceTo(e),
      b = e.distanceTo(h);
    to.subVectors(target, s);
    const d = Math.min((a + b) * 0.995, Math.max(0.12, to.length()));
    to.normalize();
    pole.copy(down).addScaledVector(to, -down.dot(to)).normalize();
    const along = (a * a - b * b + d * d) / (2 * d),
      out = Math.sqrt(Math.max(0, a * a - along * along));
    now.copy(to).multiplyScalar(along).addScaledVector(pole, out);
    swing(upper, was.subVectors(e, s), now);
    e.setFromMatrixPosition(lower.matrixWorld);
    h.setFromMatrixPosition(hand.matrixWorld);
    swing(
      lower,
      was.subVectors(h, e),
      now.copy(s).addScaledVector(to, d).sub(e),
    );
  };
}
// Whole-body motion for rolls in radians, or a body hung from a wing or rope.
export type Rig = ReturnType<typeof rig>;
export type Stunt = {
  roll: number;
  hang?: Hang;
  // Takes over the whole body. The caller places the camera.
  act?: (animate: Rig, body: T.Group) => void;
};
const elbows = new T.Vector3();
export function explorer() {
  let animate: ReturnType<typeof rig> | undefined,
    loading = false,
    disposed = false;
  const body = new T.Group();
  let entry: { x: number; z: number; time: number } | undefined;
  let look: Look | undefined, dress: ReturnType<typeof dresser> | undefined;
  return {
    body,
    wear(next: Look) {
      look = next;
      dress?.wear(next);
    },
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
      surface?: Surface,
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
            dress = dresser(root);
            if (look) dress.wear(look);
            body.add(root);
          })
          .catch(() => {
            loading = false;
          });
      }
      if (!animate) return;
      if (body.parent !== scene) scene.add(body);
      if (stunt?.act) {
        entry = undefined;
        body.rotation.set(0, 0, 0, "YXZ");
        body.position.set(p.x, feet, p.z);
        body.visible = true;
        stunt.act(animate, body);
        return;
      }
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
          stunt?.hang ? 8.6 : stunt ? 5 : 3.7,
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
              (stunt?.hang ? 2.5 : 1.31) - bend * 0.32 - Math.sin(pitch) * back,
            ),
          p.z + Math.cos(p.yaw) * back * Math.cos(pitch),
        );
      }
      body.position.y +=
        Math.abs(Math.cos(phase)) * 0.035 * Math.min(1, speed) - bend * 0.24;
      body.visible = true;
      if (stunt) {
        const { hang } = stunt;
        if (hang) {
          body.position.copy(hang.at);
          body.quaternion.copy(hang.turn);
          hang.limbs(animate.set);
          for (const side of [0, 1] as const) {
            const grip = hang.hands[side];
            // Elbows fall outwards and down, away from the chest.
            elbows.set(side ? -0.7 : 0.7, -1, -0.25).applyQuaternion(hang.turn);
            if (grip) animate.hold(side, grip, elbows);
          }
          return;
        }
        // Turn about the waist, not the feet.
        body.rotation.set(stunt.roll, p.yaw + Math.PI, 0, "YXZ");
        body.position.y += 0.55;
        body.translateY(-0.75);
        animate(0, 0, 1, true, p.time, 0.9);
        return;
      }
      animate(
        phase,
        speed,
        bend,
        air,
        p.time,
        reach,
        0,
        0,
        0,
        false,
        surface && !air && !p.mount && p.vehicle === undefined
          ? { surface, body }
          : undefined,
      );
    },
    dispose() {
      disposed = true;
      body.removeFromParent();
      dress?.dispose();
      body.traverse((b) => {
        if (b instanceof T.SkinnedMesh) b.skeleton.dispose();
      });
    },
  };
}
