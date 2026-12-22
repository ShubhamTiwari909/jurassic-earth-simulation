import * as T from "three";
import { expect, it } from "vitest";
import { runner } from "./ecology";
import { grazer } from "./grazers";
it("keeps hide coordinates local to the surface across moving dinosaur joints", () => {
  const scene = new T.Scene();
  for (const a of [
    runner(scene, true),
    grazer(scene, false),
    grazer(scene, true),
  ]) {
    a.animate(1, true, false);
    let count = 0;
    a.root.traverse((m) => {
      if (!(m instanceof T.Mesh)) return;
      count++;
      const { uv, position: p } = m.geometry.attributes;
      for (let i = 0; i < uv.count; i += 3) {
        const span = Math.hypot(
          uv.getX(i) - uv.getX(i + 1),
          uv.getY(i) - uv.getY(i + 1),
        );
        const edge = Math.hypot(
          p.getX(i) - p.getX(i + 1),
          p.getY(i) - p.getY(i + 1),
          p.getZ(i) - p.getZ(i + 1),
        );
        if (!(span * 1.6 <= edge + 0.00001)) throw Error("stretched triangle");
      }
    });
    expect(count).toBeGreaterThan(3);
  }
});
