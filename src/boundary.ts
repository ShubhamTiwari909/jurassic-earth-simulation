import * as T from "three";
// The end of a map. Somebody who walks right up to it must still see where
// they are, so the wall carries joints, stains and signs at every distance.
const long = 32,
  tall = 1024;
function face(rock: boolean, height: number) {
  const c = document.createElement("canvas");
  c.width = tall * 2;
  c.height = 512;
  const g = c.getContext("2d")!,
    m = c.width / long,
    up = (y: number) => c.height * (1 - y / height),
    rnd = (n: number) => Math.random() * n;
  g.fillStyle = rock ? "#646955" : "#6f6c62";
  g.fillRect(0, 0, c.width, c.height);
  // Grain, from fine sand to wide blotches.
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i % 2 ? "#ffffff14" : "#0000001f";
    g.fillRect(rnd(c.width), rnd(c.height), 1 + rnd(5), 1 + rnd(3));
  }
  for (let i = 0; i < 130; i++) {
    const x = rnd(c.width),
      y = rnd(c.height),
      r = 14 + rnd(rock ? 90 : 55),
      blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, i % 3 ? "#1d1b1740" : "#b9b29a30");
    blot.addColorStop(1, "#0000");
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Water has run down from the top.
  for (let i = 0; i < 90; i++) {
    const x = rnd(c.width),
      w = 3 + rnd(18),
      h = 60 + rnd(c.height * 0.8),
      run = g.createLinearGradient(0, 0, 0, h);
    run.addColorStop(0, rock && i % 2 ? "#3c5a2a70" : "#15131060");
    run.addColorStop(1, "#0000");
    g.fillStyle = run;
    g.fillRect(x, 0, w, h);
  }
  g.lineWidth = 2;
  for (let i = 0; i < (rock ? 70 : 26); i++) {
    g.strokeStyle = "#12110fb0";
    g.beginPath();
    let x = rnd(c.width),
      y = rnd(c.height);
    g.moveTo(x, y);
    for (let k = 0; k < 7; k++)
      g.lineTo((x += rnd(44) - 22), (y += 8 + rnd(rock ? 40 : 22)));
    g.stroke();
  }
  if (!rock) {
    // Concrete panels, four metres wide, with the holes of the lifting eyes.
    for (let x = 0; x < long; x += 4) {
      g.fillStyle = "#0e0d0ce0";
      g.fillRect(x * m, 0, 7, c.height);
      g.fillStyle = "#ffffff30";
      g.fillRect(x * m + 7, 0, 3, c.height);
      g.fillStyle = "#171614";
      for (const a of [0.8, 3.2])
        for (const y of [1, 4.6]) {
          g.beginPath();
          g.arc((x + a) * m, up(y), 6, 0, 7);
          g.fill();
        }
    }
    g.fillStyle = "#0e0d0cc0";
    g.fillRect(0, up(3.1), c.width, 5);
    // A striped band at the height of the eyes.
    g.save();
    g.beginPath();
    g.rect(0, up(2.15), c.width, up(1.7) - up(2.15));
    g.clip();
    g.fillStyle = "#c79a2c";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#1b1a18";
    for (let x = -60; x < c.width + 60; x += 64) {
      g.beginPath();
      g.moveTo(x, up(1.7));
      g.lineTo(x + 32, up(1.7));
      g.lineTo(x + 70, up(2.15));
      g.lineTo(x + 38, up(2.15));
      g.fill();
    }
    g.restore();
    for (let i = 0; i < 500; i++) {
      g.fillStyle = "#6f6c62b0";
      g.fillRect(rnd(c.width), up(1.7 + rnd(0.45)), 2 + rnd(9), 1 + rnd(4));
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    const word = (
      s: string,
      x: number,
      y: number,
      size: number,
      ink: string,
    ) => {
      g.font = "900 " + size * m + "px Arial";
      g.fillStyle = ink;
      g.fillText(s, x * m, up(y));
    };
    word("END OF DISTRICT 07", 8, 2.65, 0.62, "#e8e0cbd0");
    word("NO WAY OUT · TURN BACK", 24, 2.65, 0.5, "#e8e0cbd0");
    word("QUARANTINE", 8, 4.1, 1.1, "#a8331fd0");
    word("07", 24, 4.1, 1.4, "#1c1b19b0");
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}
type Side = { x: number; z: number; long: number; yaw: number };
export function boundary(
  scene: T.Object3D,
  sides: Side[],
  height: number,
  rock = false,
) {
  const material = new T.MeshStandardMaterial({
      map: face(rock, height),
      roughness: 0.95,
    }),
    top: T.Matrix4[] = [],
    pose = new T.Object3D();
  for (const s of sides) {
    const g = new T.PlaneGeometry(s.long, height),
      uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (s.long / long));
    const wall = new T.Mesh(g, material);
    wall.position.set(s.x, height / 2, s.z);
    wall.rotation.y = s.yaw;
    wall.receiveShadow = true;
    scene.add(wall);
    if (rock) continue;
    // Buttresses and leaning posts with wire.
    const step = 8,
      c = Math.cos(s.yaw),
      n = Math.sin(s.yaw);
    for (let u = -s.long / 2 + 4; u < s.long / 2; u += step) {
      const put = (
        out: number,
        y: number,
        w: number,
        h: number,
        d: number,
        tilt = 0,
        by = 0,
      ) => {
        pose.position.set(
          s.x + (u + by) * c + out * n,
          y,
          s.z - (u + by) * n + out * c,
        );
        pose.rotation.set(tilt, s.yaw, 0, "YXZ");
        pose.scale.set(w, h, d);
        pose.updateMatrix();
        top.push(pose.matrix.clone());
      };
      put(0.12, height / 2, 0.5, height, 0.24);
      put(0.3, height + 0.45, 0.09, 1.1, 0.09, 0.6);
      for (const k of [0.25, 0.55, 0.85])
        put(0.02 + k * 0.62, height + k * 0.92, step, 0.03, 0.03);
    }
  }
  if (top.length) {
    const posts = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ color: 0x4c4a44, roughness: 0.9 }),
      top.length,
    );
    top.forEach((m, i) => posts.setMatrixAt(i, m));
    scene.add(posts);
  }
}
