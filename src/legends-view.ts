// The five legends, as simple shapes that glow, float or fade.
import * as T from "three";
import { legends, type Legend } from "./strangers";

export function legendary(scene: T.Scene) {
  const glow = (color: number, opacity = 1) =>
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: opacity === 1,
      }),
    dull = (color: number, opacity = 1) =>
      new T.MeshStandardMaterial({
        color,
        roughness: 0.75,
        transparent: opacity < 1,
        opacity,
        side: T.DoubleSide,
      });
  const build: Record<Legend["look"], (g: T.Group) => void> = {
    // A long coat, a hood, and a lamp.
    keeper(g) {
      const cloth = dull(0xb9cdd2, 0.62),
        coat = new T.Mesh(
          new T.LatheGeometry(
            [
              [0.02, 0.55],
              [0.17, 0.5],
              [0.24, 0.25],
              [0.3, -0.35],
              [0.42, -1.15],
            ].map(([x, y]) => new T.Vector2(x, y)),
            18,
          ),
          cloth,
        ),
        hood = new T.Mesh(new T.SphereGeometry(0.19, 16, 12), cloth),
        arm = new T.Mesh(
          new T.CylinderGeometry(0.05, 0.08, 0.6, 8).rotateZ(1.1),
          cloth,
        ),
        lamp = new T.Mesh(
          new T.CylinderGeometry(0.09, 0.11, 0.24, 8),
          glow(0xffd37a),
        ),
        halo = new T.Mesh(
          new T.SphereGeometry(0.5, 16, 12),
          glow(0xffc060, 0.16),
        );
      hood.position.y = 0.66;
      arm.position.set(0.35, 0.32, 0);
      lamp.position.set(0.62, 0.05, 0);
      halo.position.copy(lamp.position);
      const light = new T.PointLight(0xffc060, 9, 12);
      light.position.copy(lamp.position);
      g.add(coat, hood, arm, lamp, halo, light);
    },
    lights(g) {
      for (let i = 0; i < 3; i++) {
        const ball = new T.Group();
        for (const [r, o] of [
          [0.9, 1],
          [1.9, 0.3],
          [3.6, 0.12],
        ])
          ball.add(
            new T.Mesh(
              new T.SphereGeometry(r, 18, 12),
              glow([0x9fffe0, 0xbfe0ff, 0xffe6a8][i], o),
            ),
          );
        g.add(ball);
      }
    },
    // A neck with a small head, and three humps.
    nessa(g) {
      const skin = new T.MeshStandardMaterial({
          color: 0x2f4a44,
          roughness: 0.35,
        }),
        neck = new T.CatmullRomCurve3(
          [
            [0, -1, 0],
            [0, 1.2, -0.3],
            [0, 3, 0.1],
            [0, 4.1, -0.7],
          ].map(([x, y, z]) => new T.Vector3(x, y, z)),
        );
      g.add(new T.Mesh(new T.TubeGeometry(neck, 24, 0.42, 12), skin));
      const head = new T.Mesh(new T.SphereGeometry(0.62, 18, 12), skin);
      head.scale.set(0.8, 0.7, 1.5);
      head.position.set(0, 4.2, -1);
      g.add(head);
      for (const s of [-1, 1]) {
        const eye = new T.Mesh(
          new T.SphereGeometry(0.09, 8, 6),
          glow(0xfff2a0),
        );
        eye.position.set(s * 0.38, 4.4, -1.45);
        g.add(eye);
      }
      for (let i = 0; i < 3; i++) {
        const hump = new T.Mesh(
          new T.TorusGeometry(1.5 - i * 0.25, 0.55 - i * 0.08, 12, 24, Math.PI),
          skin,
        );
        hump.rotation.y = Math.PI / 2;
        hump.position.set(0, -0.5, 3.4 + i * 3.4);
        g.add(hump);
      }
    },
    cab(g) {
      const body = dull(0xdfe7c0, 0.42),
        part = (
          w: number,
          h: number,
          d: number,
          x: number,
          y: number,
          z: number,
          m: T.Material,
        ) => {
          const b = new T.Mesh(new T.BoxGeometry(w, h, d), m);
          b.position.set(x, y - 0.8, z);
          g.add(b);
        };
      part(1.85, 0.62, 4.8, 0, 0.66, 0, body);
      part(1.6, 0.55, 2.3, 0, 1.24, 0.25, dull(0x20343c, 0.5));
      part(0.7, 0.2, 0.3, 0, 1.62, 0.1, glow(0xffe08a));
      for (const s of [-1, 1]) {
        part(0.34, 0.16, 0.06, s * 0.66, 0.74, -2.42, glow(0xfff6d8));
        part(0.3, 0.12, 0.06, s * 0.66, 0.74, 2.42, glow(0xff5040));
        for (const z of [-1.45, 1.45]) {
          const wheel = new T.Mesh(
            new T.CylinderGeometry(0.34, 0.34, 0.22, 18).rotateZ(Math.PI / 2),
            dull(0x1a2022, 0.6),
          );
          wheel.position.set(s * 0.82, 0.34 - 0.8, z);
          g.add(wheel);
        }
      }
    },
    kite(g) {
      const shape = new T.BufferGeometry();
      shape.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [
            0, 2.6, 0, -1.7, 0.6, 0.35, 0, 0.6, 0, 0, 2.6, 0, 0, 0.6, 0, 1.7,
            0.6, 0.35, 0, 0.6, 0, -1.7, 0.6, 0.35, 0, -2.9, 0, 0, 0.6, 0, 0,
            -2.9, 0, 1.7, 0.6, 0.35,
          ],
          3,
        ),
      );
      shape.computeVertexNormals();
      shape.scale(1.7, 1.7, 1.7);
      g.add(new T.Mesh(shape, dull(0x4b535b)));
      for (const [w, h, y] of [
        [5.6, 0.1, 1],
        [0.1, 9.2, -0.2],
      ]) {
        const spar = new T.Mesh(new T.BoxGeometry(w, h, 0.1), dull(0xd8d2c2));
        spar.position.set(0, y, 0.12);
        g.add(spar);
      }
      for (let i = 0; i < 7; i++) {
        const bow = new T.Mesh(
          new T.ConeGeometry(0.34, 0.8, 4).rotateZ(Math.PI / 2),
          dull(i % 2 ? 0xc9ced2 : 0x59636b),
        );
        bow.name = "tail";
        bow.position.y = -5.4 - i * 0.9;
        g.add(bow);
      }
    },
  };
  const all = legends.map((l) => {
    const group = new T.Group();
    build[l.look](group);
    group.position.set(l.x, l.y, l.z);
    group.visible = false;
    scene.add(group);
    return { l, group, there: 0 };
  });
  return {
    // Fades in and out by size, so that nothing pops up.
    draw(
      about: Legend[],
      p: { x: number; y: number; z: number },
      t: number,
      dt: number,
    ) {
      for (const a of all) {
        const { l, group } = a,
          on = about.includes(l);
        a.there = Math.max(0, Math.min(1, a.there + (on ? dt / 2 : -dt * 2.5)));
        group.visible =
          a.there > 0.01 && Math.hypot(l.x - p.x, l.z - p.z) < 420;
        if (!group.visible) continue;
        group.scale.setScalar(0.05 + a.there * 0.95);
        const { look } = l;
        if (look === "keeper") {
          group.position.y = l.y + Math.sin(t * 1.1) * 0.05;
          group.rotation.y = Math.sin(t * 0.3) * 0.7 + 0.5;
        } else if (look === "lights")
          group.children.forEach((b, i) => {
            const e = t * 0.6 + (i * Math.PI * 2) / 3;
            b.position.set(
              Math.cos(e) * 7,
              Math.sin(t * 1.3 + i * 2) * 2.4,
              Math.sin(e) * 7,
            );
          });
        else if (look === "nessa") {
          group.position.y = l.y - 0.4 + Math.sin(t * 0.7) * 0.45;
          group.rotation.set(Math.sin(t * 0.7) * 0.05, -1.1, 0);
        } else if (look === "cab")
          group.position.y = l.y + 0.12 + Math.sin(t) * 0.05;
        else {
          group.position.set(
            l.x + Math.sin(t * 0.35) * 5,
            l.y + Math.sin(t * 0.8) * 1.6,
            l.z + Math.cos(t * 0.27) * 4,
          );
          group.rotation.set(
            -0.35,
            Math.sin(t * 0.4) * 0.6,
            Math.sin(t * 0.9) * 0.3,
          );
          group.children.forEach((b, i) => {
            if (b.name) b.position.x = Math.sin(t * 2.6 - i * 0.7) * 0.07 * i;
          });
        }
      }
    },
  };
}
