import * as T from "three";
import type { Block } from "./types";

// Linear, over-range sky radiance. Three prefilters this once for different roughness levels.
export function radiance(city: boolean) {
  const w = 256,
    h = 128,
    buffer = new Uint16Array(w * h * 4),
    c = new T.Color();
  const high = new T.Color(0.16, 0.36, 0.8),
    haze = new T.Color(1.65, 1.73, 1.86),
    floor = new T.Color(city ? 0.33 : 0.19, 0.31, 0.24);
  for (let i = 0; i < w * h; i++) {
    const angle = ((i % w) / w) * 2 * Math.PI,
      y = Math.sin(((Math.floor(i / w) + 0.5) / h - 0.5) * Math.PI);
    const skyline = city
      ? 0.08 + 0.18 * Math.sin(Math.floor(angle * 8) * 47) ** 4
      : 0.06 + 0.06 * Math.sin(angle * 32) ** 2;
    c.copy(haze).lerp(high, Math.pow(Math.max(0, y), 0.52));
    if (y < skyline)
      c.copy(floor).multiplyScalar(
        y < 0 ? 0.64 : 1.25 + 0.6 * Math.sin(angle * 36) ** 2,
      );
    if (y > 0.32 && y < 0.41 && Math.cos(angle - 1.24) > 0.999)
      c.setRGB(36, 31, 22);
    for (const [j, v] of [c.r, c.g, c.b, 1].entries())
      buffer[4 * i + j] = T.DataUtils.toHalfFloat(v);
  }
  const texture = new T.DataTexture(
    buffer,
    w,
    h,
    T.RGBAFormat,
    T.HalfFloatType,
  );
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

// Approximate ground occlusion from the same footprints used by physics.
// A single instanced pass keeps the cost independent of screen resolution.
export function contacts(scene: T.Scene) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    vertexShader: `varying vec2 p; varying vec2 span;
 void main(){
 span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
 p=(uv-.5)*span;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
    fragmentShader: `varying vec2 p; varying vec2 span;
 void main(){
 float d=length(max(abs(p)-span*.5+1.25,0.));
 gl_FragColor=vec4(.03,.045,.065,.38*pow(1.-smoothstep(.0,1.25,d),2.));
 }`,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), mat, 480),
    pose = new T.Object3D();
  mesh.frustumCulled = false;
  pose.rotation.x = -Math.PI / 2;
  scene.add(mesh);
  let previous: Block[] | undefined;
  return {
    update(blocks: Block[]) {
      if (blocks === previous) return;
      previous = blocks;
      mesh.count = 0;
      for (const b of blocks) {
        if ((b.base ?? 0) > 0.1 || (b.h ?? 5) < 0.38 || b.w + b.d < 0.8)
          continue;
        pose.position.set(b.x, 0.013, b.z);
        pose.scale.set(b.w + 2.5, b.d + 2.5, 1);
        pose.updateMatrix();
        mesh.setMatrixAt(mesh.count++, pose.matrix);
        if (mesh.count === 480) break;
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}
