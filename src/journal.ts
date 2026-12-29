import { river } from "./geo";
import type { Id } from "./types";
type Point = { x: number; z: number };
type Pin = Point & {
  color: string;
  car?: boolean;
  dino?: boolean;
  // Radius in pixels, for other than the usual five.
  dot?: number;
};
export type Zone = {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  fill: string;
  line: string;
};

function mapIcon(
  ctx: CanvasRenderingContext2D,
  q: Pin,
  p: Point,
  scale: number,
) {
  const dx = (q.x - p.x) * scale,
    dz = (q.z - p.z) * scale,
    d = Math.hypot(dx, dz);
  if (d > 100 || !d) return;
  // Keep the silhouette clear of both the player arrow and the circular crop.
  const r = Math.max(31, Math.min(80, d));
  ctx.save();
  ctx.translate(100 + (dx * r) / d, 100 + (dz * r) / d);
  ctx.fillStyle = "#071721";
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = q.color;
  ctx.beginPath();
  if (q.dino) {
    ctx.moveTo(-16, -3);
    ctx.quadraticCurveTo(-10, 2, 0, -3);
    ctx.lineTo(3, -12);
    ctx.lineTo(13, -12);
    ctx.lineTo(16, -6);
    ctx.lineTo(14, -3);
    ctx.lineTo(8, -3);
    ctx.lineTo(8, 5);
    ctx.lineTo(5, 6);
    ctx.lineTo(5, 13);
    ctx.lineTo(1, 13);
    ctx.lineTo(0, 7);
    ctx.lineTo(-5, 7);
    ctx.lineTo(-6, 12);
    ctx.lineTo(-10, 12);
    ctx.lineTo(-9, 4);
    ctx.quadraticCurveTo(-15, 2, -16, -3);
    ctx.fill();
    ctx.fillStyle = "#071721";
    ctx.fillRect(7, -10, 3, 3);
    ctx.restore();
    return;
  }
  ctx.moveTo(-14, 7);
  ctx.lineTo(-14, -2);
  ctx.lineTo(-10, -5);
  ctx.lineTo(-7, -12);
  ctx.lineTo(7, -12);
  ctx.lineTo(10, -5);
  ctx.lineTo(14, -2);
  ctx.lineTo(14, 7);
  ctx.fill();
  for (const x of [-12, 6]) ctx.fillRect(x, 6, 6, 5);
  ctx.fillStyle = "#092031";
  ctx.beginPath();
  ctx.moveTo(-7, -4);
  ctx.lineTo(-5, -9);
  ctx.lineTo(5, -9);
  ctx.lineTo(7, -4);
  ctx.fill();
  for (const x of [-11, 6]) ctx.fillRect(x, 0, 5, 4);
  ctx.restore();
}
// Saved by position. Leave a gap where an achievement was retired.
const achievements = [
  "Ten down",
  "Fortified",
  "Wave breaker",
  "Red dawn",
  "Fern's friend",
  "Dinosaur rider",
  "Above the canopy",
  "River diver",
  "Motorist",
  "Rail traveller",
  "Leap of faith",
  "Track runner",
  "Base jumper",
  "Field naturalist",
  "Gorge ace",
  "Stampede witness",
  "Street racer",
  "",
  "Eruption survivor",
  "Apex predator",
  "Evacuated",
  "Shepherd",
  "Good dog",
  "Extinct again",
  "Raptor rider",
  "Last car standing",
  "Sideways",
  "Fighting fit",
  "King of the floor",
  "New look",
  "Bullseye",
  "Five star driver",
  "Low and slow",
  "Upside down",
  "On the spot",
  "Rocket commute",
  "Open for business",
  "Clean getaway",
  "Heavy parking",
  "Case closed",
  "Crosstown legend",
  "Friend of the family",
  "First turf",
  "The whole coast",
  "Three of a kind",
  "Nobody heard a thing",
  "Chain reaction",
  "Through the wall",
  "Never caught",
  "Wheels up",
  "Through every ring",
  "Ace of the bay",
  "The big score",
  "Never there",
  "A week like no other",
  "A door of your own",
  "The whole keyring",
  "Everybody’s boss",
  "Keep the change",
  "First to answer",
  "King of the lights",
  "Ten times airborne",
  "Good neighbour",
  "Crosstown is yours",
  "Practice pays",
  "Master of everything",
  "Built, not bought",
  "Ten seconds flat",
  "Sideways",
  "Out with the tide",
  "All that glitters",
  "A good listener",
  "Ambrose was right",
  "I have proof",
  "Case closed",
  "Captain of Crosstown",
  "Top of the world",
  "Country driver",
  "Patient angler",
  "Front page",
  "Somebody else",
  "The city knows you",
  "Faster than yourself",
  "Five out of five",
  "The director",
  "Better together",
  "Road builder",
  "Beat the link",
  "Over the wall",
  "Four ways out",
  "All hands",
  "Let there be light",
];
export function journal(host: HTMLElement) {
  const radar = host.querySelector<HTMLElement>(".radar")!,
    notice = host.querySelector<HTMLElement>(".unlock")!,
    record = host.querySelector<HTMLElement>(".awards")!;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 200;
  const ctx = canvas.getContext("2d")!;
  const earned = new Set<number>();
  try {
    const raw = JSON.parse(localStorage.getItem("wb-medals") || "[]");
    achievements.forEach((name, i) => {
      if (name && raw.includes(i)) earned.add(i);
    });
  } catch {}
  function list() {
    record.textContent =
      "Achievements " +
      earned.size +
      " / " +
      achievements.filter(Boolean).length +
      "　" +
      Array.from(earned, (i) => achievements[i]).join(" · ");
  }
  list();
  // Messages that wait for their turn.
  const line: string[] = [];
  let until = 0,
    next = 0,
    held = false;
  return {
    unlock(i: number) {
      if (earned.has(i)) return;
      earned.add(i);
      list();
      line.push("★ " + achievements[i]);
      try {
        localStorage.setItem("wb-medals", JSON.stringify([...earned]));
      } catch {}
    },
    // Messages wait while a big title is on the screen.
    hold(on: boolean) {
      held = on;
    },
    // A short line in the same place as a new achievement.
    say(text: string) {
      line.push("★ " + text);
    },
    draw(
      id: Id | "zombie",
      p: Point,
      yaw: number,
      playing: boolean,
      pins: () => Pin[],
      // A river running north and south, between these two banks.
      water?: [number, number],
      // Passages below ground, drawn in place of the streets.
      halls?: { x0: number; x1: number; z0: number; z1: number }[],
      // Areas on top of the streets, in their colours.
      zones?: Zone[],
      // Land without streets, painted over them.
      land?: (c: CanvasRenderingContext2D) => void,
    ) {
      const now = performance.now();
      radar.hidden = !playing;
      // One after the other, so that none replaces another unread.
      if (playing && !held && now > until && line.length) {
        notice.textContent = line.shift()!;
        until = now + (line.length ? 2200 : 3500);
      }
      notice.hidden = !playing || now > until;
      if (!playing || now < next) return;
      next = now + 160;
      ctx.fillStyle = "#102425";
      ctx.fillRect(0, 0, 200, 200);
      const scale = id === "city" ? 0.76 : id === "earth" ? 1.15 : 1.75;
      ctx.save();
      ctx.translate(100, 100);
      ctx.scale(scale, scale);
      ctx.translate(-p.x, -p.z);
      if (id === "earth") {
        ctx.strokeStyle = "#448caa";
        ctx.lineWidth = 13;
        ctx.beginPath();
        for (let z = p.z - 96; z <= p.z + 96; z += 3) ctx.lineTo(river(z), z);
        ctx.stroke();
      } else if (halls) {
        ctx.fillStyle = "#56706c";
        for (const r of halls)
          ctx.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
      } else {
        const step = id === "city" ? 100 : 56;
        ctx.strokeStyle = "#435454";
        ctx.lineWidth = 15;
        ctx.beginPath();
        for (let i = -2; i <= 2; i++) {
          const x = step * (Math.round(p.x / step) + i),
            z = step * (Math.round(p.z / step) + i);
          ctx.moveTo(x, p.z - 150);
          ctx.lineTo(x, p.z + 150);
          ctx.moveTo(p.x - 150, z);
          ctx.lineTo(p.x + 150, z);
        }
        ctx.stroke();
        if (water && p.x + 120 > water[0]) {
          const [a, b] = water;
          ctx.fillStyle = "#2f6377";
          ctx.fillRect(a, p.z - 150, b - a, 300);
          ctx.fillStyle = "#24382a";
          ctx.fillRect(b, p.z - 150, 500, 300);
          ctx.fillStyle = "#5d6666";
          ctx.fillRect(a - 60, -7.5, b - a + 114, 15);
        }
      }
      land?.(ctx);
      for (const zone of zones ?? []) {
        ctx.fillStyle = zone.fill;
        ctx.strokeStyle = zone.line;
        ctx.lineWidth = 3;
        for (const paint of ["fillRect", "strokeRect"] as const)
          ctx[paint](zone.x0, zone.z0, zone.x1 - zone.x0, zone.z1 - zone.z0);
      }
      const marks = pins();
      for (const q of marks) {
        if (q.car || q.dino) continue;
        if (Math.hypot(q.x - p.x, q.z - p.z) * scale > 96) continue;
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.arc(
          q.x,
          q.z,
          (q.dot ?? (q.color === "#ff6154" ? 2 : 5)) / scale,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.restore();
      for (const q of marks) if (q.car || q.dino) mapIcon(ctx, q, p, scale);
      ctx.fillStyle = "#ffdf9c";
      ctx.font = "bold 21px Arial";
      ctx.fillText("N", 92, 23);
      ctx.save();
      ctx.translate(100, 100);
      ctx.rotate(-yaw);
      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(-9, 10);
      ctx.lineTo(0, 6);
      ctx.lineTo(9, 10);
      ctx.fill();
      ctx.restore();
      radar.style.backgroundImage = "url(" + canvas.toDataURL() + ")";
    },
  };
}
