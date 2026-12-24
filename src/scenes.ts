// Short scenes between the parts of a story: a camera, somebody who talks and
// a line below the picture. They run in the world itself and can be skipped.
export type Aim = [x: number, y: number, z: number];
export type Shot = {
  from: Aim;
  // Where the camera ends up. It stays where it is without this.
  to?: Aim;
  look: Aim;
  who: string;
  text: string;
  secs?: number;
};
export type Actor = { who: string; x: number; z: number; yaw: number };
export type Scene = { shots: Shot[]; cast?: Actor[] };
// Long enough to read twelve letters a second, and never a blink.
export const length = (s: Shot) => s.secs ?? Math.max(2.6, s.text.length / 13);
export function projector() {
  let scene: Scene | undefined,
    i = 0,
    t = 0;
  return {
    play(next: Scene) {
      scene = next.shots.length ? next : undefined;
      i = t = 0;
    },
    // The picture now: the shot, how far into it, and who stands around.
    get now() {
      return (
        scene && {
          shot: scene.shots[i],
          part: Math.min(1, t / length(scene.shots[i])),
          cast: scene.cast ?? [],
        }
      );
    },
    // One line further, or everything at once.
    next(all = false) {
      if (!scene) return;
      t = 0;
      if (all || ++i >= scene.shots.length) scene = undefined;
    },
    step(dt: number) {
      if (scene && (t += dt) >= length(scene.shots[i])) this.next();
    },
  };
}
