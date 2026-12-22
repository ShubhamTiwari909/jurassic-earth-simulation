import * as T from "three";
import { activity } from "./eruption";
import { height } from "./geo";
import type { Pose } from "./navigation";

// kind follows breeds in bond.ts: 0 runner, 1 stegosaurus, 2 camarasaurus.
export const nests = [
  { x: -8, z: 9, kind: 1 },
  { x: -80, z: -20, kind: 0 },
  { x: 505, z: -99, kind: 2 },
  { x: -413, z: 324, kind: 0 },
  { x: 950, z: -638, kind: 1 },
] as const;
type Chick = { x: number; z: number; yaw: number; speed: number };
export function brood(site: { x: number; z: number }) {
  const chicks: Chick[] = [0, 1, 2].map((i) => ({
    x: site.x + 1.6 * Math.cos(i * 2.1),
    z: site.z + 1.6 * Math.sin(i * 2.1),
    yaw: i * 2,
    speed: 0,
  }));
  return {
    chicks,
    // Curious near a calm visitor, back in the nest during a tremor.
    step(t: number, dt: number, p: { x: number; z: number }, afraid: boolean) {
      const near = Math.hypot(p.x - site.x, p.z - site.z);
      chicks.forEach((c, i) => {
        const a = i * 2.1;
        let x: number, z: number, pace: number;
        if (afraid) {
          x = site.x + 0.42 * Math.cos(a);
          z = site.z + 0.42 * Math.sin(a);
          pace = 3.4;
        } else if (near < 8) {
          const d = Math.hypot(p.x - c.x, p.z - c.z) || 1,
            stop = 1.15 + i * 0.35;
          x = p.x - ((p.x - c.x) / d) * stop + 0.5 * Math.cos(a);
          z = p.z - ((p.z - c.z) / d) * stop + 0.5 * Math.sin(a);
          pace = 1.7;
        } else {
          const r = 2.1 + 1.1 * Math.sin(t * 0.13 + i * 1.7);
          x = site.x + r * Math.cos(a + t * 0.09 * (i % 2 ? -1 : 1));
          z = site.z + r * Math.sin(a + t * 0.09 * (i % 2 ? -1 : 1));
          pace = 0.55;
        }
        const dx = x - c.x,
          dz = z - c.z,
          d = Math.hypot(dx, dz),
          target = d < 0.12 ? 0 : Math.min(pace, d * 2.4);
        c.speed += (target - c.speed) * Math.min(1, dt * 6);
        const s = Math.min(d, c.speed * dt);
        if (d > 0.001) {
          c.x += (dx / d) * s;
          c.z += (dz / d) * s;
        }
        const face =
          c.speed > 0.12
            ? Math.atan2(-dx, -dz)
            : near < 8
              ? Math.atan2(c.x - p.x, c.z - p.z)
              : c.yaw;
        const turn = Math.atan2(Math.sin(face - c.yaw), Math.cos(face - c.yaw));
        c.yaw += turn * Math.min(1, dt * 5);
      });
    },
  };
}

type Rig = {
  root: T.Group;
  animate: (t: number, running: boolean, grazing: boolean) => void;
  dispose: () => void;
};
export function nursery(scene: T.Scene, breed: (kind: number) => Rig) {
  const straw = new T.MeshStandardMaterial({ color: 0x7a6238, roughness: 1 }),
    shell = new T.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.6 });
  const ring = new T.TorusGeometry(0.72, 0.17, 6, 18).rotateX(-Math.PI / 2),
    bed = new T.CircleGeometry(0.72, 18).rotateX(-Math.PI / 2),
    egg = new T.SphereGeometry(0.13, 10, 8).scale(1, 1.32, 1),
    twig = new T.CylinderGeometry(0.018, 0.026, 0.8, 4);
  const sites = nests.map((site) => ({
    ...site,
    brood: brood(site),
    built: undefined as
      undefined | { group: T.Group; young: Rig[]; adult: Rig },
  }));
  function build(site: (typeof sites)[number]) {
    const group = new T.Group();
    group.position.set(site.x, height("earth", site.x, site.z), site.z);
    group.add(new T.Mesh(ring, straw), new T.Mesh(bed, straw));
    group.children[0].position.y = 0.1;
    group.children[1].position.y = 0.07;
    const o = new T.Object3D();
    const twigs = new T.InstancedMesh(twig, straw, 30),
      eggs = new T.InstancedMesh(egg, shell, 4);
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4;
      o.position.set(
        0.74 * Math.cos(a),
        0.17 + (i % 3) * 0.05,
        0.74 * Math.sin(a),
      );
      o.rotation.set(Math.PI / 2 + 0.3 * Math.sin(i * 7), 0, a + i * 0.4);
      o.updateMatrix();
      twigs.setMatrixAt(i, o.matrix);
    }
    for (let i = 0; i < 4; i++) {
      o.position.set(0.27 * Math.cos(i * 1.7), 0.2, 0.27 * Math.sin(i * 1.7));
      o.rotation.set(0.9 + i * 0.2, i * 2, 0.3);
      o.updateMatrix();
      eggs.setMatrixAt(i, o.matrix);
    }
    group.add(twigs, eggs);
    group.traverse((m) => (m.receiveShadow = m.castShadow = true));
    scene.add(group);
    const young = site.brood.chicks.map(() => {
      const r = breed(site.kind);
      r.root.scale.setScalar(site.kind === 0 ? 0.33 : 0.3);
      return r;
    });
    const adult = breed(site.kind);
    if (site.kind === 0) adult.root.scale.setScalar(1.05);
    site.built = { group, young, adult };
  }
  function clear(site: (typeof sites)[number]) {
    if (!site.built) return;
    site.built.group.removeFromParent();
    site.built.group.traverse((m) => {
      if (m instanceof T.InstancedMesh) m.dispose();
    });
    site.built.young.forEach((r) => r.dispose());
    site.built.adult.dispose();
    site.built = undefined;
  }
  return {
    // Everything a camera or a microphone may be interested in.
    near(p: { x: number; z: number }) {
      return sites.filter(
        (s) => s.built && Math.hypot(s.x - p.x, s.z - p.z) < 70,
      );
    },
    update(t: number, dt: number, p: Pose | { x: number; z: number }) {
      const event = activity(t);
      for (const site of sites) {
        const d = Math.hypot(site.x - p.x, site.z - p.z);
        if (d > 95) {
          clear(site);
          continue;
        }
        if (!site.built) build(site);
        const afraid = event.warning > 0.3 || event.blast > 0.05;
        site.brood.step(t, dt, p, afraid);
        const { young, adult } = site.built!;
        young.forEach((r, i) => {
          const c = site.brood.chicks[i];
          r.root.position.set(c.x, height("earth", c.x, c.z), c.z);
          r.root.rotation.y = c.yaw;
          r.animate(
            t * (1.3 + c.speed) + i * 2,
            c.speed > 0.9,
            c.speed < 0.1 && d > 8,
          );
        });
        const x = site.x + 3.3,
          z = site.z + 2.2;
        adult.root.position.set(x, height("earth", x, z), z);
        // The parent keeps the visitor in view without leaving the nest.
        adult.root.rotation.y =
          d < 14 ? Math.atan2(x - p.x, z - p.z) : 0.9 + 0.3 * Math.sin(t * 0.1);
        adult.animate(t * 0.5, false, d >= 14 && t % 30 < 14);
      }
    },
    dispose() {
      sites.forEach(clear);
      for (const g of [ring, bed, egg, twig]) g.dispose();
      straw.dispose();
      shell.dispose();
    },
  };
}
