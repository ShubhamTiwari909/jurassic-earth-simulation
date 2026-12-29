// The other one on the track: the same vehicle, made of light.
import * as T from "three";
import { helicopter, jeep } from "./army";
import { craftModel } from "./craft-model";
import type { Ghosts } from "./ghost";
import { build } from "./vehicles";

export function ghostView(scene: T.Scene) {
  // Clear in the middle and bright along the edges.
  const skin = new T.ShaderMaterial({
      uniforms: { power: { value: 1 } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 p = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalMatrix * normal;
          vView = -p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        uniform float power;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float facing = abs(dot(normalize(vNormal), normalize(vView)));
          float rim = pow(1.0 - facing, 1.6);
          vec3 tone = mix(vec3(0.02, 0.35, 0.75), vec3(0.45, 0.95, 1.0), rim);
          gl_FragColor = vec4(tone, (0.42 + 0.5 * rim) * power);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    }),
    // Drawn first and never seen: only the outside of the car remains.
    shell = new T.MeshBasicMaterial({ colorWrite: false, transparent: true }),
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
    const lights: T.Object3D[] = [],
      meshes: T.Mesh[] = [];
    root.traverse((o) => {
      const m = o as T.Mesh;
      if ((o as T.Light).isLight || (o as T.Sprite).isSprite) lights.push(o);
      if (!m.isMesh) return;
      // Glow and painted shadows do not belong to the body.
      if ([m.material].flat().some((k) => k.transparent && k.opacity < 0.75))
        lights.push(o);
      else meshes.push(m);
    });
    for (const m of meshes) {
      m.material = skin;
      m.castShadow = m.receiveShadow = false;
      m.renderOrder = 6;
      const under = new T.Mesh(m.geometry, shell);
      under.renderOrder = 5;
      m.add(under);
    }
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
      skin.uniforms.power.value = Math.min(
        1,
        Math.max(0.12, (Math.hypot(now.x - p.x, now.z - p.z) - 1) * 0.2),
      );
    },
    dispose() {
      for (const o of made.values()) {
        o.traverse((m) => (m as T.Mesh).geometry?.dispose());
        o.removeFromParent();
      }
      skin.dispose();
      shell.dispose();
    },
  };
}
