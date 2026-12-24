// What a hunt looks like: spikes on the road, the light from a helicopter,
// badges in the corners, and cars that show what they went through.
import * as T from "three";
import { mesher, satin } from "./bodywork";
import { bribes } from "./chase-map";
import type { Game } from "./heat";

// Pushes the metal in, darkens it and lets the bumper hang. `level` goes from
// 1 for a few dents to 3 for a car that is about to give up.
export function batter(
  body: T.Object3D,
  level: number,
  wide: number,
  long: number,
) {
  const v = new T.Vector3(),
    back = new T.Matrix4(),
    c = new T.Color(),
    deep = [0, 0.07, 0.15, 0.24][level],
    // The same dents for the same level, wherever the car is.
    noise = (x: number, y: number, z: number) =>
      Math.sin(x * 5.1 + level) *
      Math.sin(y * 6.3 + 1.7) *
      Math.sin(z * 3.7 + level * 2);
  body.updateMatrixWorld(true);
  const home = body.matrixWorld.clone().invert();
  body.traverse((m) => {
    if (!(m instanceof T.Mesh) || !m.geometry.attributes.position) return;
    if (m.material instanceof T.ShaderMaterial) return;
    const g = m.geometry.clone() as T.BufferGeometry,
      at = g.attributes.position,
      paint = g.attributes.color,
      into = home.clone().multiply(m.matrixWorld);
    back.copy(into).invert();
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(into);
      // Ends and corners take most of it.
      const end = Math.min(
          1,
          Math.max(0, Math.abs(v.z) / (long / 2) - 0.35) / 0.55,
        ),
        n = noise(v.x, v.y, v.z),
        push = deep * (0.25 + end) * (0.55 + 0.75 * n);
      v.z -= Math.sign(v.z) * push * (0.5 + end);
      v.x -= (v.x / (wide / 2)) * push * 0.45;
      if (v.y > 0.55) v.y += deep * 0.5 * end * noise(v.z, v.x, v.y);
      if (paint) {
        c.fromBufferAttribute(paint, i).multiplyScalar(
          1 - Math.min(0.6, (0.1 + 0.16 * level) * end * (0.6 + n)),
        );
        paint.setXYZ(i, c.r, c.g, c.b);
      }
      v.applyMatrix4(back);
      at.setXYZ(i, v.x, v.y, v.z);
    }
    at.needsUpdate = true;
    g.computeVertexNormals();
    m.geometry = g;
  });
}
export function hunt(scene: T.Scene) {
  // Two strips are the most that lie on the roads at once.
  const strips = [0, 1].map(() => {
    const m = mesher();
    m.box(0, 0.03, 0, 5, 0.05, 0.62, 0x15181b);
    for (let i = 0; i < 24; i++)
      for (const z of [-0.16, 0.16])
        m.add(new T.ConeGeometry(0.035, 0.14, 5), 0xc9ced2, [
          -2.4 + i * 0.208 + (z > 0 ? 0.1 : 0),
          0.12,
          z,
        ]);
    for (const s of [-2.42, 2.42])
      m.box(s, 0.07, 0, 0.12, 0.09, 0.66, 0xe0b322);
    const mesh = m.finish(satin());
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const badges = bribes.map((q) => {
    const m = mesher(),
      star = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.13 : 0.3,
        a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    m.add(
      new T.ExtrudeGeometry(star, {
        depth: 0.05,
        bevelSize: 0.02,
        bevelThickness: 0.02,
        bevelSegments: 2,
      }),
      0x3f7dff,
      [0, 0, -0.025],
    );
    const mesh = m.finish(
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.7,
        roughness: 0.28,
        emissive: 0x1b4bd0,
        emissiveIntensity: 0.6,
      }),
    );
    mesh.position.set(q.x, 1.1, q.z);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  // The beam from the sky, one unit long, and the bright patch below it.
  const beams = [0, 1].map(() => {
    const shine = (fall: string) =>
        new T.ShaderMaterial({
          uniforms: { power: { value: 1 } },
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
          vertexShader: `varying vec2 at;varying float rim;void main(){at=uv;vec4 p=modelViewMatrix*vec4(position,1.);rim=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}`,
          fragmentShader: `varying vec2 at;varying float rim;uniform float power;void main(){float a=${fall};gl_FragColor=vec4(vec3(.82,.91,1.)*a*power,1.);
#include <colorspace_fragment>
}`,
        }),
      cone = new T.Mesh(
        new T.CylinderGeometry(0.06, 1, 1, 28, 1, true).translate(0, -0.5, 0),
        shine("(.03+.15*at.y*at.y)*rim*rim"),
      ),
      pool = new T.Mesh(
        new T.CircleGeometry(1, 36).rotateX(-Math.PI / 2),
        shine("smoothstep(.5,.12,length(at-.5))*.17"),
      );
    cone.frustumCulled = false;
    cone.visible = pool.visible = false;
    scene.add(cone, pool);
    return { cone, pool };
  });
  const down = new T.Vector3(0, -1, 0),
    way = new T.Vector3();
  return {
    draw(game: Game, t: number, dark: number) {
      strips.forEach((m, i) => {
        const b = game.hunters.blocks[i];
        m.visible = !!b;
        if (!b) return;
        m.position.set(b.x, 0, b.z);
        m.rotation.y = b.vertical ? 0 : Math.PI / 2;
      });
      badges.forEach((m, i) => {
        m.visible = !!game.law.stars && game.hunters.back[i] <= game.time;
        m.rotation.y = t * 1.8 + i;
        m.position.y = 1.1 + 0.08 * Math.sin(t * 2 + i);
      });
      const lit = game.cars.filter((c) => c.beam && c.driver && !c.dead);
      beams.forEach(({ cone, pool }, i) => {
        const c = lit[i];
        cone.visible = pool.visible = !!c;
        if (!c) return;
        const b = c.beam!,
          r = game.car ? 6.5 : 4.4;
        way.set(b.x - c.x, 0.1 - c.y - 0.6, b.z - c.z);
        const l = way.length();
        cone.position.set(c.x, c.y + 0.6, c.z);
        cone.quaternion.setFromUnitVectors(down, way.divideScalar(l));
        cone.scale.set(r, l, r);
        pool.position.set(b.x, 0.12, b.z);
        pool.scale.setScalar(r * 1.15);
        for (const m of [cone, pool])
          m.material.uniforms.power.value = 0.35 + 0.65 * dark;
      });
    },
  };
}
