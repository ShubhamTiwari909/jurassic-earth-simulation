import * as T from "three";
import { model } from "./assets";
import { rig } from "./avatar";

// The explorer model for modes that place and pose the player themselves.
export function person(scene: T.Scene) {
  const body = new T.Group();
  scene.add(body);
  let pose: ReturnType<typeof rig> | undefined,
    gone = false;
  model("explorer")
    .then(({ root }) => {
      if (gone) return;
      pose = rig(root);
      body.add(root);
    })
    .catch(() => {});
  return {
    body,
    get ready() {
      return !!pose;
    },
    pose: (...a: Parameters<ReturnType<typeof rig>>) => pose?.(...a),
    dispose() {
      gone = true;
      body.removeFromParent();
      body.traverse((b) => {
        if (b instanceof T.SkinnedMesh) b.skeleton.dispose();
      });
    },
  };
}
