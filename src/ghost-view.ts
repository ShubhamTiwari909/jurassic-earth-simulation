// The other one on the track: the same vehicle, made of light.
import * as T from "three";
import { helicopter, jeep } from "./army";
import { craftModel } from "./craft-model";
import type { Ghosts } from "./ghost";
import { build } from "./vehicles";

export function ghostView(scene: T.Scene) {
  const skin = new T.MeshBasicMaterial({
      color: 0x7fdcff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    made = new Map<string, T.Object3D>();
  function body(b: NonNullable<Ghosts["now"]>["body"]) {
    const key = b.craft ?? b.kind + b.model;
    let root = made.get(key);
    if (root) return root;
    root = (
      b.craft
        ? craftModel(b.craft as never)
        : b.kind === "jeep"
          ? jeep()
          : b.kind === "heli"
            ? helicopter(false)
            : build(Math.max(0, Math.min(8, Math.floor(b.model))))
    ).root;
    const lights: T.Object3D[] = [];
    root.traverse((o) => {
      const m = o as T.Mesh;
      if ((o as T.Light).isLight || (o as T.Sprite).isSprite) lights.push(o);
      if (!m.isMesh) return;
      m.material = skin;
      m.castShadow = m.receiveShadow = false;
    });
    for (const l of lights) l.removeFromParent();
    root.visible = false;
    scene.add(root);
    made.set(key, root);
    return root;
  }
  return {
    update(g: Ghosts, p: { x: number; z: number }) {
      const now = g.now,
        root = now && body(now.body);
      for (const o of made.values()) o.visible = o === root;
      if (!now || !root) return;
      root.position.set(now.x, now.y, now.z);
      root.rotation.set(now.tilt, now.yaw, now.roll, "YXZ");
      // Fades where it would only be in the way.
      skin.opacity = Math.min(
        0.2,
        Math.max(0.03, (Math.hypot(now.x - p.x, now.z - p.z) - 1) * 0.04),
      );
    },
    dispose() {
      for (const o of made.values()) {
        o.traverse((m) => (m as T.Mesh).geometry?.dispose());
        o.removeFromParent();
      }
      skin.dispose();
    },
  };
}
