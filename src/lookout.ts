import type { Pose } from "./navigation";
import type { Put, Block } from "./architecture";

export const towerX = 133,
  towerZ = 133,
  carZ = 121,
  roof = 260;
const duration = 11;
export type Express = { progress: number; direction: -1 | 0 | 1 };
export function altitude(lift?: Express) {
  const t = lift?.progress ?? 0;
  return roof * t * t * (3 - 2 * t);
}
export function validExpress(p: Pose) {
  const l = p.express;
  if (l === undefined) return true;
  if (
    !l ||
    p.vehicle !== undefined ||
    p.deck !== undefined ||
    p.elevation !== undefined ||
    p.streetY !== undefined ||
    !Number.isFinite(l.progress) ||
    l.progress < 0 ||
    l.progress > 1
  )
    return false;
  if (l.direction === 0)
    return (
      l.progress === 1 &&
      Math.max(Math.abs(p.x - towerX), Math.abs(p.z - towerZ)) <= 13.46
    );
  return (
    (l.direction === 1 || l.direction === -1) && p.x === towerX && p.z === carZ
  );
}
export function lookoutAction(p: Pose) {
  const distance = Math.hypot(p.x - towerX, p.z - carZ);
  if (
    p.vehicle !== undefined ||
    p.deck !== undefined ||
    p.elevation !== undefined ||
    p.streetY !== undefined
  )
    return;
  if (!p.express && distance < 4.4 && p.z <= carZ + 1.5)
    return {
      label: "Skyline Tower · 260 m lookout",
      run() {
        Object.assign(p, {
          x: towerX,
          z: carZ,
          yaw: 0,
          pitch: 0,
          express: { progress: 0, direction: 1 },
        });
      },
    };
  if (p.express?.direction === 0 && distance < 3)
    return {
      label: "Express lift · Street",
      run() {
        Object.assign(p, {
          x: towerX,
          z: carZ,
          yaw: 0,
          pitch: -0.24,
          express: { progress: 1, direction: -1 },
        });
      },
    };
}
export function moveLookout(
  p: Pose,
  dt: number,
  dx: number,
  dz: number,
  reduced: boolean,
) {
  const car = p.express!;
  if (car.direction === 0) {
    const clamp = (a: number) => Math.min(13.45, Math.max(-13.45, a));
    p.x = towerX + clamp(p.x + dx - towerX);
    p.z = towerZ + clamp(p.z + dz - towerZ);
    return;
  }
  car.progress += (car.direction * dt) / (reduced ? 2.4 : duration);
  if (car.progress >= 1) {
    car.progress = 1;
    car.direction = 0;
    p.z = towerZ - 13.4;
    p.pitch = -0.39;
    p.yaw = 0.35;
  } else if (car.progress <= 0) {
    delete p.express;
    p.z = carZ - 3;
    p.pitch = 0;
  }
}
export function spire(put: Put, block: Block) {
  const x = towerX,
    z = towerZ,
    ivory = 0xede9da,
    bronze = 0xd29e61,
    steel = 0x253b48;
  put("wall", 0x2b7079, x, roof / 2, z, 18, roof - 1, 18);
  put("box", steel, x, 0.5, z, 18.6, 1, 18.6);
  block(x, z, 18.8, 18.8, roof);
  block(x, z, 28, 28, 1.2, roof - 1.2);
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      put("box", ivory, x + s * 9.1, 130, z + i * 4.4, 0.46, 259, 0.43);
      put("box", bronze, x + i * 4.4, 130, z + s * 9.1, 0.36, 259, 0.41);
    }
    put("box", steel, x + s * 2.24, 129.9, carZ + 0.8, 0.34, 259.8, 0.45);
    put("light", 0x93ffed, x + s * 2.24, 130, carZ + 0.54, 0.14, 260, 0.062);
    block(x + s * 2.24, carZ + 0.8, 0.42, 0.55, 260);
  }
  for (let y = 8; y < 259; y += 20) {
    put("box", bronze, x, y, z, 19.1, 0.57, 19.1);
    put("light", 0xffdc9c, x, y + 0.37, z, 19.11, 0.1, 19.11);
  }
  // Diagonal trusses follow the structural bays, clear of the glass elevator.
  for (const side of [-1, 1]) {
    for (let bay = 0; bay < 12; bay++) {
      const tilt = (bay % 2 ? 1 : -1) * Math.atan2(17, 20);
      put(
        "box",
        ivory,
        x,
        18 + 20 * bay,
        z + side * 9.28,
        0.43,
        Math.hypot(17, 20),
        0.23,
        0,
        tilt,
      );
    }
  }
  put("skylineSign", 0xffffff, x, 4.7, carZ + 2.22, 7.8, 1.12, 1, Math.PI);
  put("box", steel, x, roof - 2.2, z, 19.6, 3, 19.6);
  put("box", ivory, x, roof - 0.6, z + 2, 28, 1.2, 24);
  for (const s of [-1, 1])
    put("box", ivory, x + 8.04 * s, roof - 0.6, carZ, 11.92, 1.2, 4);
  for (const s of [-1, 1])
    put("light", 0xffe2ab, x + s * 13.99, roof - 0.89, z, 0.1, 0.13, 28);
  // Narrow brass joints, glass rail and a flush lift landing.
  for (let j = -6; j <= 6; j++) {
    put("box", bronze, x + j * 2, roof + 0.006, z, 0.023, 0.012, 28);
    put("box", bronze, x, roof + 0.006, z + j * 2, 28, 0.012, 0.023);
  }
  for (const s of [-1, 1]) {
    for (const [h, color] of [
      [0.13, steel],
      [1.09, bronze],
    ]) {
      put("box", color, x, roof + h, z + s * 13.93, 28, 0.072, 0.072);
      put("box", color, x + s * 13.93, roof + h, z, 0.072, 0.072, 28);
    }
    put("glass", 0xb2e1eb, x, roof + 0.56, z + s * 13.93, 28, 1.02, 0.028);
    put("glass", 0xb2e1eb, x + s * 13.93, roof + 0.56, z, 0.028, 1.02, 28);
    for (let i = -7; i <= 7; i++) {
      put(
        "box",
        steel,
        x + i * 2,
        roof + 0.55,
        z + s * 13.93,
        0.048,
        1.1,
        0.048,
      );
      put(
        "box",
        steel,
        x + s * 13.93,
        roof + 0.55,
        z + i * 2,
        0.048,
        1.1,
        0.048,
      );
    }
  }
  put("box", steel, x, roof + 0.021, carZ, 4.1, 0.031, 3.8);
  for (const side of [-1, 1]) {
    put(
      "light",
      0x98ffda,
      x + side * 1.91,
      roof + 0.04,
      carZ,
      0.05,
      0.025,
      3.7,
    );
    put(
      "light",
      0x98ffda,
      x + side * 0.29,
      roof + 0.04,
      carZ + 0.5,
      0.08,
      0.025,
      0.9,
      side * 0.75,
    );
  }
}
