import * as T from "three";
import type { Block, Ladder, Zip } from "./heights";
import { parts } from "./parts";

// Draw the climbable parts of the district in 56 m batches.
export function upstairs(
  scene: T.Object3D,
  blocks: Block[],
  ladders: Ladder[],
  zips: Zip[],
) {
  const batches = new Map<string, ReturnType<typeof parts>>();
  const batch = (x: number, z: number) => {
    const key = [Math.floor(x / 56), Math.floor(z / 56)].join();
    if (!batches.has(key)) batches.set(key, parts(scene));
    return batches.get(key)!;
  };
  for (const b of blocks) {
    const { box } = batch(b.x, b.z),
      lo = b.lo ?? 0,
      look = b.look ?? 0x777777;
    // Drawn with the river.
    if (look < 0) continue;
    if (!b.ramp) {
      box(b.x, (lo + b.h) / 2, b.z, b.w, b.h - lo, b.d, look);
      continue;
    }
    // Ramps are drawn as stairs with a string on each side.
    const along = b.ramp[1] === "x",
      way = b.ramp[0] === "+" ? 1 : -1,
      long = along ? b.w : b.d,
      wide = along ? b.d : b.w,
      steps = Math.round((b.h - lo) / 0.2);
    for (let i = 0; i < steps; i++) {
      const u = ((i + 0.5) / steps - 0.5) * long * way,
        y = lo + ((i + 0.6) / steps) * (b.h - lo);
      box(
        b.x + (along ? u : 0),
        y - 0.04,
        b.z + (along ? 0 : u),
        along ? long / steps + 0.03 : wide,
        0.09,
        along ? wide : long / steps + 0.03,
        look,
      );
    }
    const angle = Math.atan2(b.h - lo, long),
      far = Math.hypot(long, b.h - lo);
    for (const s of [-1, 1])
      for (const [y, h] of [
        [-0.14, 0.26],
        [0.9, 0.06],
      ])
        box(
          b.x + (along ? 0 : (s * wide) / 2),
          (lo + b.h) / 2 + y,
          b.z + (along ? (s * wide) / 2 : 0),
          along ? far : 0.07,
          h,
          along ? 0.07 : far,
          0x3c3934,
          along ? 0 : -angle * way,
          along ? angle * way : 0,
        );
  }
  function rungs(
    box: ReturnType<typeof parts>["box"],
    l: Ladder,
    color: number,
  ) {
    const side = l.nx ? [0, 1] : [1, 0],
      top = l.hi + 0.9;
    for (const s of [-1, 1])
      box(
        l.x + side[0] * 0.26 * s,
        (l.lo + top) / 2,
        l.z + side[1] * 0.26 * s,
        0.06,
        top - l.lo,
        0.06,
        color,
      );
    for (let y = l.lo + 0.3; y < l.hi + 0.1; y += 0.32)
      box(l.x, y, l.z, side[0] ? 0.5 : 0.04, 0.04, side[1] ? 0.5 : 0.04, color);
  }
  const loose: { ladder: Ladder; mesh: T.Group }[] = [];
  for (const l of ladders) {
    if (!l.loose) {
      rungs(batch(l.x, l.z).box, l, 0x57504a);
      continue;
    }
    const mesh = new T.Group(),
      b = parts(mesh);
    // Yellow marks the ladders that can be kicked away.
    rungs(b.box, { ...l, x: 0, z: 0 }, 0xc79a36);
    b.finish().castShadow = true;
    mesh.position.set(l.x, 0, l.z);
    scene.add(mesh);
    loose.push({ ladder: l, mesh });
  }
  for (const b of batches.values()) {
    const mesh = b.finish();
    mesh.castShadow = mesh.receiveShadow = true;
  }
  const cable = new T.CylinderGeometry(0.022, 0.022, 1, 5).rotateX(Math.PI / 2),
    steel = new T.MeshStandardMaterial({ color: 0x1e2224, roughness: 0.4 });
  const handle = new T.Mesh(new T.BoxGeometry(0.5, 0.05, 0.05), steel);
  handle.visible = false;
  scene.add(handle);
  for (const { from, to } of zips) {
    const a = new T.Vector3(from.x, from.y + 2.45, from.z),
      b = new T.Vector3(to.x, to.y + 2.45, to.z),
      mesh = new T.Mesh(cable, steel);
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.scale.z = a.distanceTo(b);
    mesh.lookAt(b);
    scene.add(mesh);
  }
  return (
    px: number,
    pz: number,
    riding?: { x: number; y: number; z: number },
  ) => {
    for (const { ladder, mesh } of loose) {
      mesh.visible = Math.hypot(ladder.x - px, ladder.z - pz) < 130;
      mesh.rotation.x = ladder.down ? Math.PI / 2 - 0.02 : 0;
      mesh.position.y = ladder.down ? 0.1 : 0;
      mesh.position.x = ladder.x - (ladder.down ? ladder.nx * 0.7 : 0);
    }
    handle.visible = !!riding;
    if (riding) handle.position.set(riding.x, riding.y + 2.1, riding.z);
  };
}
