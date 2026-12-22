import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

// Keep a shared, immutable prototype per asset. Instances own only their poses.
// The standalone exporter provides data URLs instead of making network requests.
declare const embeddedModels: Record<string, string>;
const models = new Map<string, Promise<GLTF>>();
export async function model(name: string) {
  let pending = models.get(name);
  if (!pending) {
    const url =
      typeof embeddedModels === "undefined"
        ? "/models/" + name + ".glb"
        : embeddedModels[name];
    pending = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    models.set(name, pending);
    pending.catch(() => models.delete(name));
  }
  const source = await pending;
  return { root: clone(source.scene), clips: source.animations };
}
