// Advertising columns with the news of the day, and the frames in the villa.
import * as T from "three";
import { wire } from "./mains";
import { type Album, sketch } from "./album";
import { columns } from "./columns";
import { paper, type gossip, type Story } from "./gossip";
import { mesher, satin } from "./bodywork";
import { firms } from "./firms";

const { PI, hypot, sin, cos } = Math;
const serif = "Georgia, 'Times New Roman', serif";
// Breaks a text into lines that fit.
function wrap(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  step: number,
  most = 9,
) {
  let line = "",
    n = 0;
  for (const word of text.split(" ")) {
    const next = line ? line + " " + word : word;
    if (g.measureText(next).width > w && line) {
      g.fillText(line, x, y + step * n++);
      line = word;
      if (n >= most) return n;
    } else line = next;
  }
  g.fillText(line, x, y + step * n++);
  return n;
}
type Talk = ReturnType<typeof gossip>;
type Shown = {
  talk: Talk;
  jacket: number;
  owned: Set<string>;
};
const quiet: Story = {
  head: "Nothing happened",
  line: "Our reporters went out and came back.",
  tone: "odd",
};
export function gossipView(scene: T.Scene, low: boolean, photos: Album) {
  const root = new T.Group();
  scene.add(root);
  const body = satin(),
    k = low ? 0.5 : 1,
    sheet = document.createElement("canvas");
  sheet.width = 2048 * k;
  sheet.height = 1024 * k;
  const g = sheet.getContext("2d")!,
    map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 8;
  const pasted = wire(
      new T.MeshStandardMaterial({
        map,
        roughness: 0.92,
        emissive: 0xffffff,
        emissiveMap: map,
        emissiveIntensity: 0,
      }),
      "emissive",
    ),
    drum = new T.CylinderGeometry(0.72, 0.72, 2.3, low ? 18 : 32, 1, true),
    drums = new T.InstancedMesh(drum, pasted, columns.length),
    frame = mesher(),
    place = new T.Matrix4();
  columns.forEach(({ x, y: soil, z }, i) => {
    drums.setMatrixAt(
      i,
      place.makeRotationY(i * 1.9).setPosition(x, soil + 1.55, z),
    );
    const add = (
      top: number,
      foot: number,
      h: number,
      y: number,
      tone: number,
    ) =>
      frame.add(new T.CylinderGeometry(top, foot, h, low ? 14 : 24), tone, [
        x,
        soil + y,
        z,
      ]);
    add(0.78, 0.84, 0.4, 0.2, 0x35443c);
    add(0.8, 0.8, 0.14, 2.77, 0x2c4a3d);
    add(0.5, 0.92, 0.26, 2.96, 0x2f5445);
    add(0.12, 0.42, 0.26, 3.2, 0x2f5445);
    frame.add(new T.SphereGeometry(0.11, 10, 8), 0xc9a44a, [x, soil + 3.4, z]);
  });
  const stands = frame.finish(body);
  stands.castShadow = drums.castShadow = !low;
  drums.receiveShadow = stands.receiveShadow = true;
  root.add(drums, stands);
  drums.computeBoundingSphere();

  // --- four sheets around the column ---
  function paste(q: Shown) {
    const story = q.talk.press[0] ?? quiet;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = "#6d6a5c";
    g.fillRect(0, 0, 2048, 1024);
    // Rests of older posters.
    for (let i = 0; i < 60; i++) {
      g.fillStyle = ["#8a8370", "#5d6a68", "#9a7d5c", "#77705f"][i % 4];
      g.fillRect((i * 397) % 2048, (i * 211) % 1024, 60 + (i % 5) * 34, 40);
    }
    const page = (i: number, tone: string, lean: number) => {
      g.setTransform(k, 0, 0, k, (i * 512 + 256) * k, 512 * k);
      g.rotate(lean);
      g.fillStyle = "#0004";
      g.fillRect(-226, -462, 460, 936);
      g.fillStyle = tone;
      g.fillRect(-230, -468, 460, 936);
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
    };
    // The paper.
    page(0, "#ece6d4", 0.012);
    g.fillStyle = "#1d1c1a";
    g.font = "700 45px " + serif;
    g.fillText(paper, 0, -404);
    g.fillRect(-206, -386, 412, 3);
    g.font = "700 62px " + serif;
    const n = wrap(g, story.head, 0, -318, 410, 64, 3);
    const top = -318 + n * 64 - 34;
    sketch(g, -206, top, 412, 280, story);
    g.fillStyle = "#1d1c1a";
    g.font = "27px " + serif;
    wrap(g, story.line, 0, top + 326, 410, 34, 10);
    // Somebody is looked for, or found.
    const { wanted } = q.talk;
    if (wanted) {
      page(1, "#e9d9a8", -0.02);
      g.fillStyle = "#7c1717";
      g.font = "900 92px " + serif;
      g.fillText("WANTED", 0, -360);
      g.fillStyle = "#cbb980";
      g.fillRect(-170, -320, 340, 400);
      if (wanted.car) {
        g.fillStyle =
          "#" +
          ((wanted.paint ?? 0x9a2f22) & 0xffffff).toString(16).padStart(6, "0");
        g.beginPath();
        g.moveTo(-140, 10);
        g.lineTo(-140, -50);
        g.lineTo(-70, -64);
        g.lineTo(-20, -122);
        g.lineTo(62, -122);
        g.lineTo(100, -60);
        g.lineTo(142, -42);
        g.lineTo(142, 10);
        g.fill();
        g.fillStyle = "#1c1b19";
        for (const x of [-86, 88]) {
          g.beginPath();
          g.arc(x, 10, 30, 0, 7);
          g.fill();
        }
      } else {
        g.fillStyle = "#4a3b2a";
        g.beginPath();
        g.arc(0, -190, 62, 0, 7);
        g.fill();
        g.fillStyle = "#" + q.jacket.toString(16).padStart(6, "0");
        g.beginPath();
        g.ellipse(0, 80, 140, 180, 0, PI, 0);
        g.fill();
      }
      g.fillStyle = "#2a2118";
      g.font = "700 40px " + serif;
      const m = wrap(
        g,
        wanted.car ? "Driver of a " + wanted.car : wanted.outfit,
        0,
        144,
        410,
        46,
        2,
      );
      g.font = "28px " + serif;
      wrap(
        g,
        "Drives badly, but well. Do not follow. Call the station.",
        0,
        164 + m * 46,
        390,
        36,
      );
    } else {
      page(1, "#f2c94c", -0.02);
      g.fillStyle = "#1f3d38";
      g.font = "900 78px " + serif;
      wrap(
        g,
        [
          "Have you seen this parrot?",
          "You know who we mean.",
          "Thank you, whoever you are.",
          "The city remembers.",
        ][q.talk.rank],
        0,
        -360,
        420,
        80,
        4,
      );
      // A parrot, or a star for somebody known.
      g.save();
      g.translate(0, 130);
      if (!q.talk.rank) {
        g.fillStyle = "#2f8f4e";
        g.beginPath();
        g.ellipse(0, 40, 72, 130, 0.2, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(-24, -110, 56, 0, 7);
        g.fill();
        g.fillStyle = "#c8452f";
        g.beginPath();
        g.moveTo(-70, -128);
        g.quadraticCurveTo(-130, -110, -90, -64);
        g.lineTo(-62, -92);
        g.fill();
        g.fillStyle = "#111";
        g.beginPath();
        g.arc(-36, -122, 9, 0, 7);
        g.fill();
      } else {
        g.fillStyle = "#c8452f";
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 62 : 150;
          g.lineTo(r * sin((i * PI) / 5), -r * cos((i * PI) / 5));
        }
        g.fill();
      }
      g.restore();
      g.fillStyle = "#1f3d38";
      g.font = "30px " + serif;
      wrap(
        g,
        q.talk.rank
          ? "Paid for by people who would rather not say."
          : "Answers to Admiral. Reward: a long story. Ask for Quill.",
        0,
        360,
        400,
        38,
      );
    }
    // The own firm, or a place in town.
    const own = (["club", "cabs", "yard"] as const).find((id) =>
      q.owned.has(id),
    );
    page(2, own ? "#1d2f4a" : "#123b3a", 0.016);
    const glow = g.createRadialGradient(0, 40, 20, 0, 40, 320);
    glow.addColorStop(0, own ? "#4b7dc0" : "#2f8f86");
    glow.addColorStop(1, "#0000");
    g.fillStyle = glow;
    g.fillRect(-230, -468, 460, 936);
    g.fillStyle = "#ffe2a0";
    g.font = "900 74px " + serif;
    const lines = wrap(
      g,
      own ? firms[own].name : "The Slow Spoon",
      0,
      -330,
      420,
      78,
      3,
    );
    g.font = "italic 38px " + serif;
    g.fillStyle = "#fff6e0";
    wrap(
      g,
      own
        ? "Ask for the owner. The owner is never here."
        : "Stew of the day, every day. In Ember, by the lake.",
      0,
      -330 + lines * 78 + 40,
      380,
      48,
    );
    g.strokeStyle = "#ffe2a0";
    g.lineWidth = 7;
    g.beginPath();
    if (own === "club") {
      g.arc(0, 190, 96, 0, 7);
      g.moveTo(26, 190);
      g.arc(0, 190, 26, 0, 7);
    } else if (own) {
      g.roundRect(-140, 150, 280, 80, 22);
      g.moveTo(-80, 150);
      g.lineTo(-44, 92);
      g.lineTo(52, 92);
      g.lineTo(92, 150);
    } else {
      g.arc(0, 160, 110, 0, PI);
      g.closePath();
      for (const x of [-50, 0, 50]) {
        g.moveTo(x, 130);
        g.quadraticCurveTo(x + 22, 100, x, 74);
      }
    }
    g.stroke();
    // An old story.
    const old = q.talk.press[1] ?? {
      ...quiet,
      head: "Come and see the sea",
      line: "It is free, it is wet, and it is at the end of every street in the west.",
      tone: "good" as const,
    };
    page(3, "#d9d2bd", -0.01);
    sketch(g, -206, -440, 412, 330, old);
    g.fillStyle = "#26241f";
    g.font = "700 50px " + serif;
    const m = wrap(g, old.head, 0, -46, 410, 54, 3);
    g.font = "28px " + serif;
    wrap(g, old.line, 0, -30 + m * 54, 400, 36, 9);
    g.setTransform(1, 0, 0, 1, 0, 0);
    map.needsUpdate = true;
  }

  // --- six frames in the villa ---
  const wall = new T.Group(),
    plate = new T.PlaneGeometry(1.36, 0.816),
    prints: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>[] = [],
    border = mesher();
  [42, 44, 46, 52.6, 54.5, 56.4].forEach((z) => {
    border.box(-461.2, 1.75, z, 0.05, 0.95, 1.5, 0x3a2a1d);
    const m = new T.Mesh(
      plate,
      new T.MeshStandardMaterial({ color: 0x8d8778, roughness: 0.6 }),
    );
    m.position.set(-461.235, 1.75, z);
    m.rotation.y = -PI / 2;
    prints.push(m);
    wall.add(m);
  });
  wall.add(border.finish(body));
  root.add(wall);
  let hung = -1;
  function hang() {
    hung = photos.version;
    prints.forEach((m, i) => {
      const q = photos.list[i];
      m.material.map?.dispose();
      m.material.map = null;
      m.material.color.set(q ? 0xffffff : 0x8d8778);
      if (q) {
        const image = new Image();
        image.onload = () => {
          if (hung !== photos.version || gone) return;
          const t = new T.Texture(image);
          t.colorSpace = T.SRGBColorSpace;
          t.needsUpdate = true;
          m.material.map = t;
          m.material.needsUpdate = true;
        };
        image.src = q.src;
      }
      m.material.needsUpdate = true;
    });
  }
  let was = "",
    gone = false;
  return {
    update(p: { x: number; z: number }, q: Shown, dim: number) {
      // Lamps shine on the posters at night.
      pasted.emissiveIntensity = dim * 0.35;
      const now =
        q.talk.edition +
        "/" +
        q.talk.rank +
        "/" +
        (q.talk.wanted ? q.jacket + (q.talk.wanted.car ?? "") : "") +
        "/" +
        q.owned.size;
      if (
        now !== was &&
        columns.some((c) => hypot(c.x - p.x, c.z - p.z) < 90)
      ) {
        was = now;
        paste(q);
      }
      wall.visible = hypot(p.x + 466, p.z - 49) < 45;
      if (wall.visible && hung !== photos.version) hang();
    },
    dispose() {
      gone = true;
      root.removeFromParent();
      map.dispose();
      pasted.dispose();
      body.dispose();
      drum.dispose();
      drums.dispose();
      plate.dispose();
      stands.geometry.dispose();
      wall.children.at(-1) instanceof T.Mesh &&
        (wall.children.at(-1) as T.Mesh).geometry.dispose();
      for (const m of prints) {
        m.material.map?.dispose();
        m.material.dispose();
      }
    },
  };
}
