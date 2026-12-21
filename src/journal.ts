import { river } from "./geo";
import type { Id } from "./types";
type Point = { x: number; z: number };
type Pin = Point & { color: string };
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
    achievements.forEach((_, i) => {
      if (raw.includes(i)) earned.add(i);
    });
  } catch {}
  function list() {
    record.textContent =
      "Achievements " +
      earned.size +
      " / " +
      achievements.length +
      "　" +
      Array.from(earned, (i) => achievements[i]).join(" · ");
  }
  list();
  let until = 0,
    next = 0;
  return {
    unlock(i: number) {
      if (earned.has(i)) return;
      earned.add(i);
      list();
      notice.textContent = "★ " + achievements[i];
      until = performance.now() + 3500;
      try {
        localStorage.setItem("wb-medals", JSON.stringify([...earned]));
      } catch {}
    },
    draw(
      id: Id | "zombie",
      p: Point,
      yaw: number,
      playing: boolean,
      pins: () => Pin[],
    ) {
      const now = performance.now();
      radar.hidden = !playing;
      notice.hidden = !playing || now > until;
      if (!playing || now < next) return;
      next = now + 160;
      ctx.fillStyle = "#102425";
      ctx.fillRect(0, 0, 200, 200);
      const scale = id === "city" ? 0.76 : id === "earth" ? 1.15 : 2;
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
      }
      for (const q of pins()) {
        if (Math.hypot(q.x - p.x, q.z - p.z) * scale > 96) continue;
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.arc(
          q.x,
          q.z,
          (q.color === "#ff6154" ? 2 : 5) / scale,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.restore();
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
