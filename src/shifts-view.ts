import * as T from "three";
import { model } from "./assets";
import { parts } from "./parts";
import type { Shift, Spot } from "./shifts";
import { actor } from "./street-life";

// The rider at the kerb and the parcels in the air.
export function shiftView() {
  const root = new T.Group();
  let rider: ReturnType<typeof actor> | undefined,
    asked = false,
    gone = false,
    // Where somebody just got out, and since when.
    left: { at: Spot; since: number } | undefined,
    count = 0;
  const box = new T.Group(),
    b = parts(box);
  b.box(0, 0.2, 0, 0.5, 0.4, 0.4, 0xb98a55);
  b.box(0, 0.2, 0, 0.51, 0.41, 0.09, 0xe8d9b0);
  b.finish();
  box.visible = false;
  root.add(box);
  let throwing: { from: Spot; to: Spot; since: number } | undefined;
  const shirts = [0xe2a32c, 0x3b7fc4, 0xb8414a, 0x4d9a62, 0xece7db];
  return {
    thrown(from: Spot, to: Spot, t: number) {
      throwing = { from: { x: from.x, z: from.z }, to: { ...to }, since: t };
    },
    dropped(at: Spot, t: number) {
      left = { at: { ...at }, since: t };
    },
    update(
      scene: T.Scene | undefined,
      shift: Shift | undefined,
      p: Spot,
      t: number,
    ) {
      root.visible = !!scene;
      if (!scene) return;
      if (root.parent !== scene) scene.add(root);
      const flight = throwing ? (t - throwing.since) / 0.7 : 9;
      box.visible = !!throwing && flight >= 0 && flight < 14;
      if (throwing && box.visible) {
        const k = Math.min(1, flight),
          { from, to } = throwing;
        box.position.set(
          from.x + (to.x - from.x) * k,
          1.1 * (1 - k) + 5 * k * (1 - k) + 0.05,
          from.z + (to.z - from.z) * k,
        );
        box.rotation.set(k * Math.PI * 2, k * 2, 0);
      }
      if (left && (t - left.since > 7 || t < left.since)) left = undefined;
      const waiting =
          shift?.kind === "taxi" && shift.phase === "seek" && !shift.over
            ? shift.goal
            : undefined,
        far = (a: Spot) => Math.hypot(a.x - p.x, a.z - p.z);
      // The last rider says goodbye first, unless the next one is closer.
      const at =
        left && (!waiting || far(left.at) < far(waiting)) ? left.at : waiting;
      if (at && !asked) {
        asked = true;
        model("local")
          .then((m) => {
            if (gone) return;
            rider = actor(m.root);
            root.add(m.root);
          })
          .catch(() => (asked = false));
      }
      if (!rider) return;
      rider.root.visible = !!at && far(at) < 90;
      if (!at || !rider.root.visible) return;
      if (count !== shift?.done) {
        count = shift?.done ?? 0;
        rider.cloth.forEach((c, i) =>
          c.color.setHex(shirts[(count + i * 2) % shirts.length]),
        );
      }
      const { root: body, animate } = rider;
      body.position.set(at.x, 0, at.z);
      body.rotation.y = Math.atan2(p.x - at.x, p.z - at.z);
      animate(0, 0, 0, false, t);
      // One arm high up, waving.
      animate.set("UpperArmR", -2.55, 0, 1.2);
      animate.set("LowerArmR", 0, 0.35 + 0.35 * Math.sin(t * 8), 0);
    },
    dispose() {
      gone = true;
      root.removeFromParent();
      rider?.cloth.forEach((c) => c.dispose());
      rider?.skin.forEach((c) => c.dispose());
    },
  };
}
