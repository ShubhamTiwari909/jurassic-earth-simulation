import * as T from "three";

// Two shadow maps share the sun: a sharp one around the visitor and a coarse
// one that reaches the end of the detailed tiles. Three adds up its lights, so
// the second belongs to a black light and the first light reads both maps.
// Unlit lamps leave the loop early, which keeps a pool of them cheap by day.
const chunk = T.ShaderChunk;
const single = `directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;`;
const reach = `#if NUM_DIR_LIGHT_SHADOWS > 1
		if ( receiveShadow && UNROLLED_LOOP_INDEX == 0 ) {
			DirectionalLightShadow wide = directionalLightShadows[ 1 ];
			vec2 closeTo = abs( vDirectionalShadowCoord[ 0 ].xy - .5 ) * 2., farTo = abs( vDirectionalShadowCoord[ 1 ].xy - .5 ) * 2.;
			float outer = smoothstep( .84, .98, max( closeTo.x, closeTo.y ) );
			float lit = 1.;
			if ( outer < 1. ) lit = getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] );
			if ( outer > 0. ) lit = mix( lit, mix( getShadow( directionalShadowMap[ 1 ], wide.shadowMapSize, wide.shadowIntensity, wide.shadowBias, wide.shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1., smoothstep( .88, 1., max( farTo.x, farTo.y ) ) ), outer );
			directLight.color *= lit;
		}
		#else
		${single}
		#endif`;
const apply =
  "RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );";
export const patched =
  chunk.lights_fragment_begin.includes(single) &&
  chunk.lights_fragment_begin.includes(apply);
if (patched)
  chunk.lights_fragment_begin = chunk.lights_fragment_begin
    .replace(single, reach)
    .replaceAll(apply, `if ( directLight.color != vec3( 0. ) ) ${apply}`);

// Half-width in metres of the coarse map. Detailed tiles end near 150 m.
const span = 150;
export function distantShadow(scene: T.Scene) {
  const light = new T.DirectionalLight(0x000000, 1),
    { shadow } = light;
  light.castShadow = true;
  shadow.mapSize.set(2048, 2048);
  Object.assign(shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 1,
    far: 620,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.0006;
  shadow.normalBias = 0.16;
  shadow.radius = 1.4;
  shadow.autoUpdate = false;
  shadow.needsUpdate = true;
  scene.add(light, light.target);
  let age = 0;
  const unit = (2 * span) / 2048;
  return {
    light,
    // Redraw a few times a second. Static scenery hides the lower rate.
    update(target: T.Vector3, dir: T.Vector3, low: boolean) {
      light.visible = !low;
      const moved = light.target.position.distanceToSquared(target);
      if (low || (++age < 12 && moved < 64)) return;
      age = 0;
      snapShadow(light.target.position.copy(target), dir, unit);
      light.position
        .copy(light.target.position)
        .addScaledVector(dir, dir.y < 0 ? -300 : 300);
      shadow.needsUpdate = true;
    },
    dispose() {
      light.removeFromParent();
      light.target.removeFromParent();
      light.dispose();
    },
  };
}

// Round the projection onto both axes of the light's image plane.
// Moving parallel to the beam must not move a shadow across the texel grid.
export function snapShadow(target: T.Vector3, dir: T.Vector3, unit: number) {
  const right = new T.Vector3(dir.z, 0, -dir.x);
  if (right.lengthSq() < 1e-10) right.set(1, 0, 0);
  right.normalize();
  const up = new T.Vector3().crossVectors(dir, right).normalize();
  for (const axis of [right, up]) {
    const metres = target.dot(axis);
    target.addScaledVector(axis, Math.round(metres / unit) * unit - metres);
  }
  return target;
}
