import * as T from "three";
import type { Water } from "./display";

// One picture of the world mirrored in still water, shared by every surface at
// that level. Materials read it through these uniforms.
export const mirrored = {
  mirrorMap: { value: null as T.Texture | null },
  mirrorView: { value: new T.Matrix4() },
  mirrorPower: { value: 0 },
};
export const mirrorCode = `uniform sampler2D mirrorMap;uniform mat4 mirrorView;uniform float mirrorPower;
vec3 mirrorAt(vec3 world,vec2 slope){
  vec4 q=mirrorView*vec4(world.x,world.y,world.z,1.);
  vec2 uv=q.xy/q.w+slope*vec2(.06,.09);
  return texture2D(mirrorMap,clamp(uv,.002,.998)).rgb;
}
`;
export function mirror() {
  const target = new T.WebGLRenderTarget(512, 320, { type: T.HalfFloatType });
  const eye = new T.PerspectiveCamera(),
    look = new T.Vector3(),
    up = new T.Vector3(),
    plane = new T.Plane(),
    clip = new T.Vector4(),
    corner = new T.Vector4(),
    size = new T.Vector2(),
    normal = new T.Vector3(0, 1, 0);
  let turn = 0;
  return {
    render(
      renderer: T.WebGLRenderer,
      scene: T.Scene,
      camera: T.PerspectiveCamera,
      { level, power, materials }: Water,
    ) {
      camera.updateMatrixWorld();
      const from = camera.position;
      camera.getWorldDirection(look);
      const halfFov = Math.atan(
        (Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)) *
          Math.hypot(1, camera.aspect)) /
          camera.zoom,
      );
      mirrored.mirrorPower.value =
        from.y > level + 0.05 && look.y < Math.sin(halfFov) ? power : 0;
      // Every other frame is enough. The stored matrix keeps it in place.
      if (mirrored.mirrorPower.value <= 0) {
        turn = 0;
        return;
      }
      if (turn++ % 2 && mirrored.mirrorMap.value === target.texture) return;
      renderer.getDrawingBufferSize(size);
      const w = Math.min(960, Math.round(size.x * 0.5)),
        h = Math.max(1, Math.round((w * size.y) / size.x));
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      camera.getWorldDirection(look);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      eye.position.set(from.x, 2 * level - from.y, from.z);
      eye.up.set(-up.x, up.y, -up.z);
      look.set(
        eye.position.x + look.x,
        eye.position.y - look.y,
        eye.position.z + look.z,
      );
      eye.lookAt(look);
      eye.updateMatrixWorld();
      eye.projectionMatrix.copy(camera.projectionMatrix);
      mirrored.mirrorView.value
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(eye.projectionMatrix)
        .multiply(eye.matrixWorldInverse);
      // Tilt the near plane onto the water so nothing below it is drawn.
      plane.setFromNormalAndCoplanarPoint(
        normal,
        look.set(from.x, level - 0.04, from.z),
      );
      plane.applyMatrix4(eye.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = eye.projectionMatrix.elements;
      corner.set(
        (Math.sign(clip.x) + e[8]) / e[0],
        (Math.sign(clip.y) + e[9]) / e[5],
        -1,
        (1 + e[10]) / e[14],
      );
      clip.multiplyScalar(2 / clip.dot(corner));
      e[2] = clip.x;
      e[6] = clip.y;
      e[10] = clip.z + 1;
      e[14] = clip.w;
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const previous = renderer.getRenderTarget();
      const visible = materials.map((m) => m.visible);
      try {
        for (const m of materials) m.visible = false;
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, eye);
      } finally {
        renderer.setRenderTarget(previous);
        materials.forEach((m, i) => (m.visible = visible[i]));
        renderer.shadowMap.autoUpdate = shadows;
      }
      mirrored.mirrorMap.value = target.texture;
    },
    dispose() {
      if (mirrored.mirrorMap.value === target.texture)
        mirrored.mirrorMap.value = null;
      mirrored.mirrorPower.value = 0;
      target.dispose();
    },
  };
}
