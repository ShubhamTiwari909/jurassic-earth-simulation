import * as T from "three";
import { chest, type Glide, type Line } from "./aerial";

// Where and how the explorer hangs. The avatar follows it and bends the arms
// until the hands reach their holds.
export type Hang = {
  at: T.Vector3;
  turn: T.Quaternion;
  hands: [T.Vector3 | undefined, T.Vector3 | undefined];
  limbs(set: (name: string, x: number, y: number, z: number) => void): void;
};
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const ease = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = vec(0, 1, 0),
  about = new T.Quaternion().setFromAxisAngle(up, Math.PI);

// Sail grid from keel to tip and from leading to trailing edge.
const span = 10,
  chord = 6,
  length = 5.3;
// Height of the keel above the pilot's feet, and the bar below the keel.
const keel = 2.5,
  bar = vec(0, -1.52, -0.42);

// A flexible hang glider, its harness, and the grapple rope.
export function aerialView() {
  const craft = new T.Group(),
    wing = new T.Group();
  craft.add(wing);
  // ---- Sail
  const count = (span * 2 + 1) * (chord + 1),
    points = new Float32Array(count * 3),
    colors = new Float32Array(count * 3),
    index: number[] = [];
  const geo = new T.BufferGeometry(),
    ink = new T.Color();
  for (let i = 0; i <= span * 2; i++)
    for (let j = 0; j <= chord; j++) {
      const k = i * (chord + 1) + j,
        s = Math.abs(i - span) / span,
        c = j / chord;
      if (i < span * 2 && j < chord)
        index.push(
          k,
          k + 1,
          k + chord + 1,
          k + 1,
          k + chord + 2,
          k + chord + 1,
        );
      // White cloth, an orange leading edge and red tips.
      ink.set(
        c < 0.17
          ? 0xe9762b
          : s > 0.78
            ? 0xc93a2b
            : s > 0.5
              ? 0xf6b13d
              : 0xfdf4df,
      );
      ink.toArray(colors, k * 3);
    }
  geo.setAttribute("position", new T.BufferAttribute(points, 3));
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  geo.setIndex(index);
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.62,
    // Daylight glows through the sail from above.
    emissive: 0xffffff,
    emissiveIntensity: 0.05,
  });
  const sail = new T.Mesh(geo, cloth);
  sail.castShadow = true;
  sail.frustumCulled = false;
  wing.add(sail);
  // half is the angle between the keel and each leading edge.
  function shape(
    half: number,
    load: number,
    speed: number,
    twist: number,
    t: number,
    loose: number,
  ) {
    const sin = Math.sin(half),
      cos = Math.cos(half);
    for (let i = 0; i <= span * 2; i++) {
      const side = Math.sign(i - span),
        s = Math.abs(i - span) / span,
        along = s * length,
        // Battens keep the trailing edge gently scalloped.
        deep =
          (2.75 - 1.95 * s ** 1.25) * (1 - 0.35 * loose) -
          0.1 * Math.abs(Math.sin(s * Math.PI * 5));
      for (let j = 0; j <= chord; j++) {
        const c = j / chord,
          k = (i * (chord + 1) + j) * 3;
        const camber = Math.sin(Math.PI * Math.min(1, c * 1.25) ** 0.7),
          ripple =
            c ** 2 *
            (0.006 + speed * 0.0011 + loose * 0.16) *
            Math.sin(t * (17 + speed * 0.7) - s * 9 - c * 4 + side);
        points[k] = side * sin * along;
        // Tips bend up under load and wash out behind the leading edge.
        points[k + 1] =
          s ** 2 * (0.1 + 0.3 * load) +
          camber * (0.13 + 0.09 * load) * (1 - 0.45 * s) +
          c * s * (0.18 + side * twist * 0.3) +
          ripple;
        points[k + 2] = -1.75 + cos * along + c * deep;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }
  // ---- Airframe: tubes in one draw call and wires in another
  const tube = new T.CylinderGeometry(1, 1, 1, 7),
    metal = new T.MeshStandardMaterial({
      color: 0xaeb9bf,
      metalness: 0.55,
      roughness: 0.35,
    }),
    frame = new T.InstancedMesh(tube, metal, 12);
  frame.frustumCulled = false;
  frame.castShadow = true;
  wing.add(frame);
  const part = new T.Object3D(),
    run = vec(),
    dark = new T.Color(0x20282d),
    bright = new T.Color(0xffffff);
  function link(
    mesh: T.InstancedMesh,
    i: number,
    a: T.Vector3,
    b: T.Vector3,
    r: number,
  ) {
    run.subVectors(b, a);
    const n = run.length();
    part.position.lerpVectors(a, b, 0.5);
    part.scale.set(r, n || 1e-4, r);
    part.quaternion.setFromUnitVectors(up, n ? run.divideScalar(n) : up);
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix);
  }
  for (let i = 0; i < 12; i++)
    frame.setColorAt(i, i === 7 || i > 9 ? dark : bright);
  const wires = new T.BufferGeometry(),
    wire = new T.BufferAttribute(new Float32Array(12 * 6), 3);
  wires.setAttribute("position", wire);
  const steel = new T.LineBasicMaterial({
    color: 0x5a666d,
    transparent: true,
    opacity: 0.75,
  });
  const rigging = new T.LineSegments(wires, steel);
  rigging.frustumCulled = false;
  wing.add(rigging);
  const nose = vec(0, 0.02, -1.75),
    tail = vec(0, 0.02, 1.35),
    post = vec(0, 0, -0.3),
    top = vec(0, -0.03, -0.32),
    hip = [vec(), vec()],
    tip = [vec(), vec()],
    corner = [vec(-0.76, bar.y, bar.z), vec(0.76, bar.y, bar.z)];
  function build(half: number, load: number, open: number) {
    // The A-frame swings down from the keel as the wing opens.
    const drop = 0.12 + 0.88 * open;
    for (const [i, s] of [-1, 1].entries()) {
      hip[i].set(
        s * Math.sin(half) * length * 0.52,
        0.03 + 0.04 * load,
        -1.75 + Math.cos(half) * length * 0.52,
      );
      tip[i].set(
        s * Math.sin(half) * length,
        0.1 + 0.3 * load,
        -1.75 + Math.cos(half) * length,
      );
      corner[i].set(s * 0.76 * drop, bar.y * drop, bar.z + 1.2 * (1 - drop));
      link(frame, i * 2, nose, hip[i], 0.036);
      link(frame, i * 2 + 1, hip[i], tip[i], 0.03);
      link(frame, 4 + i, post, hip[i], 0.03);
      link(frame, 8 + i, top, corner[i], 0.021);
      // Rubber grips where the pilot holds the bar.
      const grip = s * 0.27;
      link(
        frame,
        10 + i,
        vec(grip - 0.1, corner[i].y, corner[i].z),
        vec(grip + 0.1, corner[i].y, corner[i].z),
        0.03,
      );
    }
    link(frame, 6, nose, tail, 0.032);
    link(frame, 7, corner[0], corner[1], 0.021);
    frame.instanceMatrix.needsUpdate = true;
    const king = vec(0, 0.98 * open, -0.3);
    let n = 0;
    const run = (a: T.Vector3, b: T.Vector3) => {
      wire.setXYZ(n++, a.x, a.y, a.z);
      wire.setXYZ(n++, b.x, b.y, b.z);
    };
    run(king, nose);
    run(king, tail);
    run(king, post);
    for (const i of [0, 1]) {
      run(king, hip[i]);
      run(corner[i], hip[i]);
      run(corner[i], nose);
      run(corner[i], tail);
    }
    wires.setDrawRange(0, n);
    wire.needsUpdate = true;
  }
  // ---- Harness: a streamlined pod around the pilot's legs, and its strap
  const pod = new T.Group();
  const shell = new T.LatheGeometry(
    (
      [
        [0.02, -0.16],
        [0.1, -0.12],
        [0.15, 0.05],
        [0.21, 0.4],
        [0.27, 0.75],
        [0.3, 1.02],
        [0.27, 1.2],
      ] as const
    ).map(([x, y]) => new T.Vector2(x, y)),
    14,
  );
  const fabric = new T.MeshStandardMaterial({
      color: 0x23444f,
      roughness: 0.7,
      side: T.DoubleSide,
    }),
    stripe = new T.MeshStandardMaterial({ color: 0xe9762b, roughness: 0.7 }),
    band = new T.CylinderGeometry(0.262, 0.243, 0.08, 14, 1, true);
  const cocoon = new T.Mesh(shell, fabric),
    trim = new T.Mesh(band, stripe);
  cocoon.castShadow = true;
  trim.position.y = 0.62;
  trim.scale.setScalar(1.03);
  pod.add(cocoon, trim);
  const strap = new T.Mesh(
    tube,
    new T.MeshStandardMaterial({ color: 0x20282d }),
  );
  strap.frustumCulled = false;
  // ---- Rope and hook
  const links = 22,
    rope = new T.InstancedMesh(
      tube,
      new T.MeshStandardMaterial({ color: 0xe8c98d, roughness: 0.9 }),
      links,
    );
  rope.frustumCulled = false;
  const claw = new T.Group(),
    iron = new T.MeshStandardMaterial({
      color: 0x59636a,
      metalness: 0.6,
      roughness: 0.4,
    }),
    prong = new T.TorusGeometry(0.13, 0.022, 5, 8, 2.6),
    shank = new T.Mesh(tube, iron);
  shank.scale.set(0.026, 0.34, 0.026);
  claw.add(shank);
  for (let i = 0; i < 3; i++) {
    const m = new T.Mesh(prong, iron),
      turn = new T.Group();
    m.position.set(0.13, 0.14, 0);
    m.rotation.z = Math.PI * 0.95;
    turn.rotation.y = (i * Math.PI * 2) / 3;
    turn.add(m);
    claw.add(turn);
  }
  // ---- Motion state, eased over game time so a pause freezes everything
  let last = 0,
    flying: Glide | undefined,
    held: Line | undefined,
    lift = 0,
    nod = 0,
    stride = 0,
    face = 0,
    slack = 0,
    plant = 0,
    fresh = true;
  const lean = new T.Quaternion(),
    goal = new T.Quaternion(),
    basis = new T.Matrix4(),
    kick = vec(),
    speedWas = vec(),
    out = vec(),
    a = vec(),
    b = vec(),
    c = vec(),
    q = new T.Quaternion();
  const hang: Hang = {
    at: vec(),
    turn: new T.Quaternion(),
    hands: [vec(), vec()],
    limbs() {},
  };
  const grips = [vec(), vec()];

  function glideStep(
    p: { x: number; z: number },
    g: Glide,
    t: number,
    dt: number,
  ) {
    const near = (rate: number) => 1 - Math.exp(-rate * dt);
    if (flying !== g) {
      flying = g;
      lift = 0;
      nod = 0.25;
    }
    // The bundle springs open and settles.
    const age = clamp(g.age / 0.75),
      spring = 1 + 0.12 * Math.sin(age * Math.PI) * age,
      open = ease(age) * spring,
      loose = 1 - ease(g.age / 1.1);
    // Upright to run or jump off, prone in flight, upright again to land.
    const flare = g.clear < 9 && g.rise < 1 ? ease((9 - g.clear) / 6.5) : 0,
      stand = Math.max(1 - ease((g.age - 0.35) / 1.1), flare);
    const pace = Math.max(8, g.speed),
      attitude =
        Math.atan2(g.rise, pace) * 0.85 - g.dive * 0.1 + flare * 0.42 + 0.05;
    nod += (attitude - nod) * near(4.5);
    // Turning and pulling up load the wing.
    const force =
      1 / Math.cos(g.bank) - 1 + clamp((g.rise + 2) * 0.05, -0.3, 0.5);
    lift += (clamp(0.35 + force * 1.3, 0, 1.3) * ease(age) - lift) * near(6);
    craft.position.set(p.x, g.y + keel, p.z);
    craft.rotation.set(0, g.heading, g.bank, "YXZ");
    wing.rotation.set(nod, 0, -g.turn * 0.05);
    const half = 0.07 + 1.02 * open;
    shape(half, lift, g.speed, g.turn, t, loose);
    build(half, lift, ease(age));
    craft.updateMatrixWorld(true);
    // Weight shift: hips go towards the turn, bar in to dive and out to flare.
    const side = g.turn * 0.34,
      ahead = -g.dive * 0.3 - 0.06 + flare * 0.16,
      sway = Math.sin(t * 1.7) * 0.012,
      drop = 0.98 + 0.2 * stand;
    a.set(side + sway, -drop, ahead).applyQuaternion(craft.quaternion);
    const tilt = T.MathUtils.lerp(1.46 + nod * 0.35, 0.16, stand);
    hang.turn
      .copy(craft.quaternion)
      .multiply(q.setFromEuler(new T.Euler(0, g.turn * 0.22, 0)))
      .multiply(about)
      .multiply(q.setFromEuler(new T.Euler(tilt, 0, 0)));
    // The strap meets the harness between the shoulder blades.
    b.set(0, 1.2, -0.1).applyQuaternion(hang.turn);
    hang.at.copy(craft.position).add(a).sub(b);
    for (const i of [0, 1])
      hang.hands[i] = grips[i]
        .set(i ? 0.27 : -0.27, corner[i].y, corner[i].z)
        .applyMatrix4(wing.matrixWorld);
    // The explorer faces the nose, so the left hand is the first grip.
    // The pod closes around the legs from the waist down.
    const zip = ease((0.62 - stand) / 0.5);
    pod.visible = zip > 0.02;
    pod.position.copy(hang.at);
    pod.quaternion.copy(hang.turn);
    pod.translateZ(-0.02);
    pod.scale.set(0.72 + 0.28 * zip, zip, 0.62 + 0.24 * zip);
    pod.translateY(1.2 * (1 - zip));
    c.copy(hang.at).add(b);
    a.set(0, -0.04, 0).applyMatrix4(wing.matrixWorld);
    run.subVectors(c, a);
    strap.position.lerpVectors(a, c, 0.5);
    strap.scale.set(0.018, run.length(), 0.018);
    strap.quaternion.setFromUnitVectors(up, run.normalize());
    // Legs run at take-off and reach for the ground when landing.
    const pump = Math.sin(t * 11) * (g.age < 1.3 ? 1 - ease(g.age / 1.3) : 0);
    hang.limbs = (set) => {
      const arch = 1 - stand;
      set("Torso", -0.13 * arch + 0.05 * stand, 0, 0);
      set("Neck", -0.45 * arch, -g.turn * 0.25, 0);
      set("Head", -0.45 * arch + 0.12 * flare, -g.turn * 0.3, 0);
      for (const [name, s] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const bend = stand * (0.45 + 0.25 * s * (1 - flare) - 0.2 * flare);
        set(
          "UpperLeg" + name,
          -bend * 0.8 - s * pump * 0.6 - 0.25 * flare,
          0,
          0.02 * s,
        );
        set("LowerLeg" + name, bend + Math.max(0, s * pump) * 0.8, 0, 0);
        set("Foot" + name, arch * 0.9 - 0.2 * flare, 0, 0);
      }
    };
  }

  function ropeStep(
    p: { x: number; z: number; yaw: number },
    y: number,
    l: Line,
    t: number,
    dt: number,
    reduced: boolean,
  ) {
    const near = (rate: number) => 1 - Math.exp(-rate * dt);
    fresh = held !== l;
    if (fresh) {
      held = l;
      face = p.yaw;
      stride = plant = 0;
      kick.set(0, 0, 0);
      speedWas.set(l.v.x, l.v.y, l.v.z);
      slack = 1;
    }
    const mass = a.set(p.x, y + chest, p.z),
      hook = b.set(l.edge.x, l.edge.y, l.edge.z),
      dir = c.subVectors(hook, mass);
    const far = dir.length() || 1;
    dir.divideScalar(far);
    const thrown = l.phase === "throw",
      vault = l.phase === "vault";
    const taut = thrown || vault ? 0 : clamp(l.pull * 1.4);
    slack += ((thrown ? 1 : 0.16 * (1 - taut)) - slack) * near(thrown ? 30 : 9);
    // Face along the swing, or the wall once the feet are on it.
    const pace = Math.hypot(l.v.x, l.v.z);
    let want = face;
    if (l.wall) want = Math.atan2(l.wall.x, l.wall.z);
    else if (vault || thrown || l.grounded || pace < 3)
      want = Math.atan2(p.x - l.land.x, p.z - l.land.z);
    else want = Math.atan2(-l.v.x, -l.v.z);
    const spin = want - face;
    face += Math.atan2(Math.sin(spin), Math.cos(spin)) * near(5);
    // The body hangs in line with the rope. On a wall the feet push outwards.
    const spine = vec(0, 1, 0);
    if (!thrown && !vault) {
      if (l.wall)
        spine.set(l.wall.x * 0.85 + dir.x, dir.y, l.wall.z * 0.85 + dir.z);
      else if (l.grounded) spine.set(dir.x * 0.55, 1, dir.z * 0.55);
      else spine.lerp(dir, (0.35 + 0.65 * taut) * clamp(dir.y * 2.5));
      spine.normalize();
    }
    const back = vec(Math.sin(face), 0, Math.cos(face)),
      right = vec().crossVectors(spine, back);
    if (right.lengthSq() < 0.01) right.set(Math.cos(face), 0, -Math.sin(face));
    right.normalize();
    back.crossVectors(right, spine);
    goal
      .setFromRotationMatrix(basis.makeBasis(right, spine, back))
      .multiply(about);
    if (fresh) lean.copy(goal);
    else lean.slerp(goal, near(vault ? 9 : 7));
    hang.turn.copy(lean);
    const lift = vault ? 0 : chest;
    hang.at
      .copy(vault ? a.set(p.x, y, p.z) : mass)
      .sub(vec(0, lift, 0).applyQuaternion(lean));
    // Stand off so that the soles, not the chest, meet the wall.
    plant += (Number(!!l.wall && !vault) - plant) * near(8);
    if (l.wall) out.set(l.wall.x, 0, l.wall.z);
    hang.at.addScaledVector(out, plant * 0.68);
    // Legs lag behind changes of speed, like any loose weight.
    const v = vec(l.v.x, l.v.y, l.v.z);
    if (dt > 0)
      kick.lerp(
        speedWas
          .sub(v)
          .multiplyScalar(0.05 / Math.max(dt, 0.008))
          .clampLength(0, 1),
        near(5),
      );
    speedWas.copy(v);
    const local = kick.clone().applyQuaternion(q.copy(lean).invert()),
      ground = l.grounded || !!l.wall,
      rush = v.length();
    if (ground) stride += Math.min(15, rush * 1.7) * dt;
    // The rope runs in front of the chest through both hands.
    const palm = vec(0, 1.5, 0.19).applyQuaternion(lean).add(hang.at);
    const aim = vec().subVectors(hook, palm).normalize();
    const start = palm.clone();
    if (vault) {
      // Hands plant on the lip, press, and let go at the top.
      const u = l.at / 0.85,
        side = vec(Math.cos(face), 0, -Math.sin(face));
      for (const i of [0, 1])
        hang.hands[i] =
          u < 0.8
            ? grips[i]
                .copy(hook)
                .addScaledVector(side, i ? 0.27 : -0.27)
                .add(vec(0, 0.02, 0))
            : undefined;
    } else if (thrown) {
      hang.hands[0] = undefined;
      hang.hands[1] = grips[1].copy(palm).addScaledVector(aim, 0.42);
      start.copy(grips[1]);
    } else {
      hang.hands[0] = grips[0].copy(palm).addScaledVector(aim, 0.2);
      hang.hands[1] = grips[1].copy(palm).addScaledVector(aim, 0.4);
      start.copy(palm).addScaledVector(aim, -0.55);
    }
    const tuck = vault ? Math.sin(Math.PI * clamp(l.at / 0.85)) : 0,
      moving = ground && rush > 0.8;
    hang.limbs = (set) => {
      const step = moving ? Math.sin(stride) : 0;
      set("Torso", thrown ? -0.08 : 0.06 + 0.45 * tuck, step * 0.1, 0);
      set("Neck", 0, 0, 0);
      set("Head", vault ? -0.2 : -0.28, -step * 0.08, 0);
      if (!hang.hands[0]) set("UpperArmL", 0.15, 0, -1.25);
      if (!hang.hands[0]) set("LowerArmL", 0, -0.35, 0);
      if (!hang.hands[1]) set("UpperArmR", 0.15, 0, 1.25);
      if (!hang.hands[1]) set("LowerArmR", 0, 0.35, 0);
      for (const [name, s] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const raise = Math.max(0, s * Math.cos(stride)),
          idle = reduced ? 0 : Math.sin(t * 2.1 + s) * 0.05;
        // Free: legs together, knees soft, one ahead of the other.
        const thigh = moving
            ? -0.45 - s * step * 0.6
            : thrown
              ? -0.12 * s
              : -0.32 - 0.2 * s - local.z * 0.75 + idle,
          knee = moving
            ? 0.35 + raise * 0.95
            : thrown
              ? 0.12
              : 0.62 + 0.18 * s + Math.max(0, local.z) * 0.4;
        set(
          "UpperLeg" + name,
          thigh - tuck * (s > 0 ? 1.5 : 0.7),
          0,
          0.05 * s - local.x * 0.45,
        );
        set("LowerLeg" + name, knee + tuck * 1.1, 0, 0);
        set("Foot" + name, moving ? -0.1 : 0.35 * (1 - tuck), 0, 0);
      }
    };
    // Draw the rope: rings of slack as it flies out, a shallow sag when loose
    // and a quick shiver just after it snaps tight.
    const reach = thrown ? ease(l.at / l.flight) ** 0.8 : 1,
      end = vec().lerpVectors(start, hook, reach);
    if (thrown) end.y += Math.sin(Math.PI * reach) * far * 0.05;
    const across = vec().crossVectors(aim, up).normalize(),
      over = vec().crossVectors(across, aim),
      size = start.distanceTo(end),
      shake =
        reduced || thrown || vault ? 0 : 0.14 * Math.exp(-l.at * 3.2) * taut;
    let from = start.clone();
    for (let i = 1; i <= links; i++) {
      const u = i / links,
        belly = Math.sin(Math.PI * u),
        to = vec().lerpVectors(start, end, u);
      to.y -= belly * slack * Math.min(5, size * 0.09);
      if (thrown) {
        const coil = belly * Math.min(0.5, size * 0.03) * (1 - reach * 0.5);
        to.addScaledVector(across, Math.sin(u * 19 - t * 30) * coil);
        to.addScaledVector(over, Math.cos(u * 19 - t * 30) * coil);
      } else
        to.addScaledVector(across, belly * shake * Math.sin(l.at * 46 + u * 9));
      link(rope, i - 1, from, to, 0.017 + Math.min(0.02, far * 0.0003));
      from = to;
    }
    rope.instanceMatrix.needsUpdate = true;
    claw.position.copy(end);
    claw.quaternion.setFromUnitVectors(up, aim);
    if (thrown && !reduced) claw.rotateY(t * 14);
  }
  const all = [craft, pod, strap, rope, claw];
  return {
    // Undefined while the explorer stands on their own feet.
    get hang() {
      return craft.visible || rope.visible ? hang : undefined;
    },
    update(
      scene: T.Scene,
      p: { x: number; z: number; yaw: number },
      y: number,
      time: number,
      g?: Glide,
      line?: Line,
      reduced = false,
    ) {
      if (craft.parent !== scene) scene.add(...all);
      const dt = clamp(time - last, 0, 0.1);
      last = time;
      craft.visible = pod.visible = strap.visible = !!g;
      rope.visible = claw.visible = !!line;
      if (g) glideStep(p, g, reduced ? 0 : time, dt);
      else flying = undefined;
      if (line) ropeStep(p, y, line, time, dt, reduced);
      else held = undefined;
    },
    dispose() {
      for (const o of all) o.removeFromParent();
      for (const o of [geo, tube, wires, shell, band, prong]) o.dispose();
      for (const o of [
        cloth,
        metal,
        steel,
        fabric,
        stripe,
        iron,
        strap.material as T.Material,
        rope.material as T.Material,
      ])
        o.dispose();
      frame.dispose();
      rope.dispose();
    },
  };
}
