// Draws the safe house, its people, the radio parts and the helicopter.
import * as T from "three";
import { model } from "./assets";
import { rig } from "./avatar";
import { bench, chest, door, pad, radio, yard, type Refuge } from "./haven";
import { parts } from "./parts";

function painted(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function chopper() {
  const root = new T.Group(),
    { box, finish } = parts(root),
    olive = 0x39442f,
    dark = 0x1a1e1c;
  // Nose towards -z.
  box(0, 1.55, -0.4, 2, 1.7, 3.6, olive);
  box(0, 1.35, -2.6, 1.7, 1.15, 1.2, olive);
  box(0, 1.85, -2.45, 1.55, 0.75, 1.1, 0x26383d, 0.5);
  box(0, 2.55, -0.1, 1.2, 0.5, 2.6, olive);
  box(0, 1.95, 1.9, 1.3, 1, 1.3, olive);
  box(0, 2.1, 4.4, 0.5, 0.55, 4.6, olive);
  box(0, 2.95, 6.5, 0.14, 1.9, 0.9, olive, -0.35);
  box(0, 2.2, 6.1, 2.2, 0.1, 0.6, olive);
  // Open doors on both sides.
  for (const s of [-1, 1]) {
    box(s * 1.01, 1.5, 0.1, 0.05, 1.35, 1.6, 0x0b0d0c);
    box(s * 1.04, 1.5, 1.35, 0.06, 1.35, 1, 0x4a5640);
    box(s * 1.1, 0.12, -0.4, 0.12, 0.12, 4, dark);
    for (const z of [-1.4, 0.8]) box(s * 1.02, 0.45, z, 0.08, 0.75, 0.08, dark);
  }
  box(0, 2.95, 0, 0.22, 0.5, 0.22, dark);
  finish().castShadow = true;
  const rotor = new T.Group(),
    blades = parts(rotor);
  for (const a of [0, Math.PI / 2])
    blades.box(0, 0, 0, 10.4, 0.05, 0.32, dark, 0, 0, a);
  blades.finish().castShadow = true;
  rotor.position.y = 3.24;
  const tail = new T.Group(),
    fan = parts(tail);
  for (const a of [0, Math.PI / 2]) fan.box(0, 0, 0, 0.04, 1.7, 0.16, dark, a);
  fan.finish();
  tail.position.set(0.2, 3.3, 6.75);
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.12, 8, 6),
    new T.MeshBasicMaterial({ color: 0xff3a2a }),
  );
  lamp.position.set(0, 4, 6.8);
  root.add(rotor, tail, lamp);
  return { root, rotor, tail, lamp };
}
export function havenView(scene: T.Scene, home: Refuge) {
  const root = new T.Group();
  scene.add(root);
  const { box, finish } = parts(root),
    glow = parts(root, true);
  // Tools, a radio with a mast, blankets and a line of lamps.
  const bx = bench.x,
    bz = bench.z - 2.4;
  for (const [x, w, h, d, c] of [
    [-1.5, 0.5, 0.3, 0.35, 0x8c2f22],
    [-0.7, 0.7, 0.08, 0.1, 0x9aa0a0],
    [0.1, 0.25, 0.28, 0.25, 0x5a6064],
    [0.7, 0.9, 0.07, 0.12, 0x23282a],
    [1.5, 0.4, 0.22, 0.5, 0x39503f],
  ])
    box(bx + x, 0.95 + h / 2, bz, w, h, d, c);
  box(bx, 1.9, bz - 0.5, 3.8, 1.2, 0.06, 0x4a3b2a);
  for (let i = 0; i < 9; i++)
    box(
      bx - 1.6 + i * 0.4,
      1.95 + (i % 3) * 0.12,
      bz - 0.44,
      0.07,
      0.35 + (i % 2) * 0.2,
      0.05,
      i % 2 ? 0x8b9090 : 0x7a3a26,
    );
  box(chest.x, 0.8, chest.z - 1.5, 1.6, 0.12, 0.9, 0x2a3a2e);
  box(radio.x + 1.3, 6, radio.z + 2.6, 0.12, 12, 0.12, 0x6c7274);
  for (const y of [8, 9.5, 11])
    box(
      radio.x + 1.3,
      y,
      radio.z + 2.6,
      1.8 - (y - 8) * 0.3,
      0.05,
      0.05,
      0x6c7274,
    );
  for (let i = 0; i < 5; i++)
    glow.box(35.4 + i * 2, 3.16, -35.6, 0.16, 0.16, 0.16, 0xffdf9c);
  for (const s of [-1, 1])
    glow.box(door.x, 3.84, door.z + s * 2.8, 0.26, 0.22, 0.26, 0xffcf7a);
  finish().castShadow = true;
  glow.finish();
  const sign = new T.Mesh(
    new T.PlaneGeometry(4.6, 0.72),
    new T.MeshStandardMaterial({
      map: painted(640, 100, (c) => {
        c.fillStyle = "#27332a";
        c.fillRect(0, 0, 640, 100);
        c.fillStyle = "#e9dfc0";
        c.font = "bold 66px Arial";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("SAFE HOUSE", 320, 54);
      }),
    }),
  );
  sign.position.set(door.x - 0.24, 2.7, door.z - 5.2);
  sign.rotation.y = -Math.PI / 2;
  root.add(sign);
  // The gate slides along the wall.
  const gate = new T.Group(),
    g = parts(gate);
  for (let i = 0; i < 11; i++)
    g.box(0, 1.5, (i / 10 - 0.5) * 5, 0.08, 2.9, 0.08, 0x59605c);
  for (const y of [0.12, 1.1, 1.9, 2.9])
    g.box(0, y, 0, 0.12, 0.12, 5.2, 0x434a47);
  g.box(0.06, 0.7, 0, 0.05, 0.9, 5, 0x70442c);
  g.finish().castShadow = true;
  root.add(gate);
  // People wear their own colours.
  const coats = [0xb4572f, 0x3c6a86, 0x6e7a3a],
    crew = home.folk.map((f, i) => {
      const body = new T.Group();
      body.visible = false;
      scene.add(body);
      const item = {
        body,
        pose: undefined as ReturnType<typeof rig> | undefined,
      };
      model(["local", "commuter", "local"][i])
        .then(({ root: r }) => {
          item.pose = rig(r);
          r.traverse((o) => {
            if (!(o instanceof T.Mesh)) return;
            const m = (o.material = (
              o.material as T.MeshStandardMaterial
            ).clone());
            if (/Orange|Purple/.test(m.name)) m.color.setHex(coats[i]);
          });
          body.add(r);
        })
        .catch(() => {
          // A plain figure stands in when the model cannot load.
          const { box, finish } = parts(body);
          box(0, 1.1, 0, 0.42, 0.62, 0.24, coats[i]);
          box(0, 1.6, 0, 0.2, 0.24, 0.2, 0xb57550);
          for (const s of [-1, 1])
            box(s * 0.11, 0.4, 0, 0.15, 0.8, 0.17, 0x2a3036);
          finish();
        });
      return item;
    });
  const flare = new T.Mesh(
    new T.SphereGeometry(0.16, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffd27a }),
  );
  scene.add(flare);
  // Radio parts turn slowly under a pale column of light.
  const beam = new T.MeshBasicMaterial({
    color: 0xffc864,
    transparent: true,
    opacity: 0.55,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    map: painted(4, 64, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, "#000");
      g.addColorStop(1, "#8a7444");
      c.fillStyle = g;
      c.fillRect(0, 0, 4, 64);
    }),
  });
  const pieces = home.pieces.map((p, i) => {
    const group = new T.Group(),
      b = parts(group);
    if (i === 0) {
      b.box(0, 0.5, 0, 0.05, 1, 0.05, 0xb9b3a2);
      for (const y of [0.5, 0.7, 0.9])
        b.box(0, y, 0, 0.6 - y * 0.3, 0.03, 0.03, 0xb9b3a2);
    } else if (i === 1) {
      b.box(0, 0.4, 0, 0.5, 0.34, 0.28, 0x23282a);
      b.box(-0.14, 0.6, 0, 0.07, 0.07, 0.07, 0xc0392b);
      b.box(0.14, 0.6, 0, 0.07, 0.07, 0.07, 0x9aa0a0);
    } else if (i === 2) {
      b.box(0, 0.45, 0, 0.55, 0.4, 0.3, 0x4c5a41);
      b.box(0.1, 0.5, 0.16, 0.2, 0.16, 0.02, 0xd9c98a);
      b.box(-0.2, 0.75, 0, 0.03, 0.35, 0.03, 0x1a1e1c);
    } else
      for (let k = 0; k < 5; k++)
        b.box(0, 0.28 + k * 0.08, 0, 0.4, 0.05, 0.4, 0xb8642c);
    b.finish();
    const light = new T.Mesh(
      new T.CylinderGeometry(0.34, 0.34, 2.2, 14, 1, true),
      beam,
    );
    light.position.y = 1.1;
    const holder = new T.Group();
    holder.position.set(p.x, p.y, p.z);
    holder.add(group, light);
    scene.add(holder);
    return { group, holder };
  });
  // The landing site.
  const mark = new T.Mesh(
    new T.CircleGeometry(pad.r, 48).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({
      transparent: true,
      map: painted(512, 512, (c) => {
        c.strokeStyle = "#e8d9a4";
        c.lineWidth = 9;
        c.beginPath();
        c.arc(256, 256, 246, 0, 7);
        c.stroke();
        c.lineWidth = 14;
        c.beginPath();
        c.arc(256, 256, 116, 0, 7);
        c.stroke();
        c.fillStyle = "#e8d9a4";
        c.fillRect(204, 192, 24, 128);
        c.fillRect(284, 192, 24, 128);
        c.fillRect(204, 244, 104, 24);
      }),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  mark.position.set(pad.x, 0.03, pad.z);
  mark.receiveShadow = true;
  scene.add(mark);
  const heli = chopper();
  heli.root.visible = false;
  scene.add(heli.root);
  let gone = home.state.stage === "away" ? 99 : 0,
    slide = 0;
  return {
    // How close the helicopter is, for its sound.
    noise: 0,
    update(
      dt: number,
      p: { x: number; y: number; z: number },
      clock: number,
      closed: boolean,
      layer: { high: boolean; low: boolean },
      still: boolean,
    ) {
      const near = (a: { x: number; z: number }) =>
        Math.hypot(a.x - p.x, a.z - p.z);
      root.visible = layer.high && near(yard) < 170;
      slide += ((closed ? 0 : 1) - slide) * Math.min(1, dt * 5);
      gate.position.set(door.x + 0.32 * slide, 0, door.z + slide * 5.4);
      gate.visible = !home.state.broken;
      mark.visible = layer.high && near(pad) < 170;
      pieces.forEach(({ group, holder }, i) => {
        const a = home.pieces[i];
        holder.visible =
          !a.found && near(a) < 70 && (a.y < -1.5 ? layer.low : layer.high);
        group.rotation.y = clock * 0.9;
        group.position.y = still ? 0 : 0.06 * Math.sin(clock * 2);
      });
      flare.visible = home.shot && root.visible;
      home.folk.forEach((f, i) => {
        const { body, pose } = crew[i],
          at = f.safe ? f.home : f,
          d = near(at);
        body.visible = d < 60 && (at.y < -1.5 ? layer.low : layer.high);
        if (!body.visible) return;
        body.position.set(at.x, at.y, at.z);
        // They turn to the player, and the guard looks out over the wall.
        const yaw =
          f.safe && f.role === "guard" && d > 6
            ? Math.PI / 2 + 0.5 * Math.sin(clock * 0.4)
            : Math.atan2(at.x - p.x, at.z - p.z);
        body.rotation.y = yaw + Math.PI;
        const wave = !f.safe && d < 14 ? 1.9 + 0.35 * Math.sin(clock * 7) : 0;
        pose?.(
          0,
          0,
          0,
          false,
          clock,
          f.safe && f.role === "guard" ? 1.15 : 0,
          0,
          0,
          still ? (wave ? 1.9 : 0) : wave,
        );
        if (f.role === "guard")
          flare.position.set(
            at.x - Math.sin(yaw) * 0.9,
            at.y + 1.4,
            at.z - Math.cos(yaw) * 0.9,
          );
      });
      // In over the roofs, down to the site, and away again.
      const { stage, eta } = home.state,
        lead = 22;
      let u = -1,
        y = 0;
      if (stage === "flight" && eta < lead) {
        u = eta / lead;
        y = 12 + 46 * u;
      } else if (stage === "hold") {
        u = 0;
        y = 12;
      } else if (stage === "board") {
        u = 0;
        y = heli.root.visible ? Math.max(0, heli.root.position.y - 3 * dt) : 0;
      } else if (stage === "away" && gone < 24) {
        gone += dt;
        u = -((gone / 24) ** 2);
        y = Math.min(60, gone * 5);
      }
      const here =
        stage !== "search" && (stage !== "flight" || eta < lead) && gone < 24;
      heli.root.visible = here && layer.high;
      this.noise = 0;
      if (!here) return;
      heli.root.position.set(pad.x + 190 * u, y, pad.z - 60 * u);
      heli.root.rotation.set(
        still ? 0 : -0.12 * Math.min(1, Math.abs(u) * 3) * (u < 0 ? -1 : 1),
        u < 0 ? -Math.PI / 2 : Math.PI / 2,
        still ? 0 : 0.03 * Math.sin(clock * 1.3),
        "YXZ",
      );
      heli.rotor.rotation.y = clock * (still ? 4 : 27);
      heli.tail.rotation.x = clock * 31;
      heli.lamp.visible = still || Math.sin(clock * 7) > 0;
      const d = Math.hypot(near(heli.root.position), y);
      this.noise = Math.max(0, 1 - d / 210) ** 1.5;
    },
  };
}
