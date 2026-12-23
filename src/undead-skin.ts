import * as T from "three";
import { width } from "./undead-pose";

// Bodies are posed on the graphics card. A texture holds every bone of every
// frame, so one draw covers a whole crowd of the same kind and distance.
const pose = /* glsl */ `
uniform highp sampler2DArray motion;
uniform highp sampler2DArray loose;
attribute vec4 joint;
attribute vec4 place;
attribute vec4 beat;
attribute vec4 trait;
attribute vec4 mood;
mat4 row( highp sampler2DArray from, int b, int y ) {
  int l = y / PAGE;
  y %= PAGE;
  return mat4( texelFetch( from, ivec3( b, y, l ), 0 ), texelFetch( from, ivec3( b + 1, y, l ), 0 ), texelFetch( from, ivec3( b + 2, y, l ), 0 ), vec4( 0., 0., 0., 1. ) );
}
mat4 blended( highp sampler2DArray from, int y ) {
  int b = int( joint.x ) * 3;
#if DETAIL < 2
  if ( joint.z < .995 ) return row( from, b, y ) * joint.z + row( from, int( joint.y ) * 3, y ) * ( 1. - joint.z );
#endif
  return row( from, b, y );
}
mat4 clip( float start, float at ) {
  int s = int( start ), f = int( at );
#if DETAIL < 1
  return blended( motion, s + f ) * ( 1. - fract( at ) ) + blended( motion, s + ( f + 1 ) % FRAMES ) * fract( at );
#else
  return blended( motion, s + f );
#endif
}
mat4 turned;
void pose() {
  if ( beat.x < 0. ) { turned = blended( loose, int( -beat.x - .5 ) ); return; }
  turned = clip( beat.x, beat.y );
#if DETAIL < 2
  if ( trait.x > .01 ) turned = turned * ( 1. - trait.x ) + clip( beat.z, beat.w ) * trait.x;
#endif
}
// The rows are stored flat, so the vector goes on the left.
vec3 facing( vec3 v ) {
  float s = sin( place.w ), c = cos( place.w );
  return vec3( v.x * c + v.z * s, v.y, v.z * c - v.x * s );
}
vec3 bent( vec3 v, bool point ) {
  if ( beat.x < 0. ) return v;
  float k = smoothstep( .75, 1.5, position.y ), a = mood.x * k, b = mood.y * k, s = sin( a ), c = cos( a );
  vec3 o = point ? vec3( 0., .85, 0. ) : vec3( 0. );
  v -= o;
  v.yz = vec2( v.y * c - v.z * s, v.y * s + v.z * c );
  s = sin( b ); c = cos( b );
  v.xy = vec2( v.x * c - v.y * s, v.x * s + v.y * c );
  return v + o;
}
vec3 posed() {
  vec3 v = bent( ( vec4( position, 1. ) * turned ).xyz, true );
  v.xz *= trait.z;
  return place.xyz + facing( v ) * trait.y;
}
`;
const paint = /* glsl */ `
uniform float dark;
uniform float pulse;
uniform float gore;
flat varying float vPart;
flat varying vec4 vMood;
flat varying vec3 vSeed;
varying vec3 vRest;
varying vec4 vFace;
float sheen, glow;
float rnd( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float mist( vec3 x ) {
  vec3 i = floor( x ), f = fract( x );
  f = f * f * ( 3. - 2. * f );
  return mix( mix( mix( rnd( i ), rnd( i + vec3( 1, 0, 0 ) ), f.x ), mix( rnd( i + vec3( 0, 1, 0 ) ), rnd( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( rnd( i + vec3( 0, 0, 1 ) ), rnd( i + vec3( 1, 0, 1 ) ), f.x ), mix( rnd( i + vec3( 0, 1, 1 ) ), rnd( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
vec3 blood() { return gore < .5 ? vec3( .062, .055, .042 ) : gore < 1.5 ? vec3( .08, .025, .019 ) : vec3( .17, .014, .011 ); }
vec3 pick( vec3 a, vec3 b, vec3 c, vec3 d, float k ) { return k < .25 ? a : k < .5 ? b : k < .75 ? c : d; }
vec3 surface() {
  int part = int( vPart + .5 );
  // Members of a called horde wear a red armband. They carry kinds from sixteen up.
  float kind = mod( vMood.z, 16. );
  bool band = mod( floor( vMood.z / 16. ), 2. ) > .5 && abs( vRest.x ) > .25 && abs( vRest.x ) < .32 && vRest.y > 1.3 && vRest.y < 1.6;
  vec3 seed = vSeed, p = vRest;
  sheen = .82; glow = 0.;
  vec3 skin = pick( vec3( .235, .26, .19 ), vec3( .36, .32, .25 ), vec3( .23, .215, .225 ), vec3( .29, .305, .245 ), seed.x );
  vec3 cloth = part == 1
    ? pick( vec3( .075, .1, .14 ), vec3( .15, .055, .045 ), vec3( .25, .235, .2 ), vec3( .08, .11, .07 ), seed.y ) * ( .7 + .6 * seed.z )
    : pick( vec3( .045, .055, .08 ), vec3( .1, .085, .06 ), vec3( .05, .05, .052 ), vec3( .13, .11, .085 ), seed.z ) * ( .75 + .5 * seed.x );
#if DETAIL < 2
  vec3 q = p + seed * 9.;
  float rough = mist( q * 74. );
  float broad = mist( q * 6. ), fine = mist( q * 31. ), drip = mist( q * 4.3 + 5. ), sore = mist( q * 10. + 3. ), vein = abs( mist( q * 15. + 7. ) - .5 );
  float fold = mist( vec3( q.x * 17., q.y * 4.5 + 2. * broad, q.z * 17. ) );
#else
  float broad = .5, fine = .5, drip = .4, sore = 0., vein = 1., fold = .5, rough = .5;
#endif
  // Bruised, mottled skin with a few dark, dried wounds.
  float wound = smoothstep( .78, .9, sore + .16 * fine + .1 * rough );
  skin *= .74 + .28 * fine + .16 * rough;
  skin = mix( skin, skin * vec3( .5, .46, .58 ), smoothstep( .05, .0, vein ) * .7 );
  skin = mix( skin, skin * vec3( .62, .5, .62 ), smoothstep( .42, .2, broad ) );
  skin = mix( skin, blood() * ( .7 + fine ), wound * .8 );
  // Grime climbs up from the ground.
  float mud = clamp( smoothstep( .75, .0, p.y ) * .75 + ( fine - .5 ) * .7, 0., .85 );
  if ( band ) return vec3( .5, .03, .02 ) * ( .7 + .5 * fine );
  if ( part == 0 ) {
    sheen = mix( .62, gore > 1.5 ? .24 : .42, wound );
    float hands = smoothstep( .5, .62, abs( p.x ) ) * step( 1.2, p.y );
    skin = mix( skin, blood(), hands * smoothstep( .35, .7, fine + .25 * broad ) * .8 );
#if DETAIL < 1
    vec3 f = vFace.xyz;
    if ( f.z > -.05 && vFace.w > 0. ) {
      // Sunken eye sockets, a slack open mouth and dark drool.
      float socket = length( vec2( abs( p.x ) - .031, f.y * 1.25 ) );
      skin *= mix( .34, 1., smoothstep( .012, .034, socket ) );
      vec2 m = vec2( p.x / ( .02 * vFace.w ), ( f.y + .068 + .006 * vFace.w ) / ( .0125 * vFace.w * vFace.w ) );
      float r = length( m );
      skin = mix( skin, blood() * .9, smoothstep( 2.4, 1., r ) * .85 );
      if ( p.y < vFace.y && abs( p.x + .004 ) < .017 * vFace.w && f.y < -.06 ) skin = mix( skin, blood() * .8, smoothstep( .35, .65, fine ) );
      if ( r < 1. ) {
        float tooth = step( .22, abs( fract( p.x * 145. ) - .5 ) * 2. - .1 ) * step( .5 + .22 * rnd( floor( vec3( p.x * 145. ) ) + seed ), abs( m.y ) );
        skin = mix( vec3( .012, .003, .003 ), vec3( .36, .3, .18 ), tooth );
        sheen = .3;
      }
    }
#endif
    return skin;
  }
  if ( part == 5 ) {
    sheen = .18; glow = 1.;
    float iris = length( vec2( abs( p.x ) - .031, vFace.y ) );
    return mix( vec3( .05, .045, .03 ), vec3( .62, .6, .47 ), smoothstep( .003, .0055, iris ) ) * ( .45 + .55 * smoothstep( .011, .003, abs( vFace.y ) ) );
  }
  if ( part == 6 || part == 4 ) {
    vec3 h = pick( vec3( .03, .024, .02 ), vec3( .075, .045, .028 ), vec3( .13, .11, .085 ), vec3( .05, .048, .046 ), seed.y );
    if ( kind > 2.5 && kind < 3.5 ) h = vec3( .014, .013, .016 );
    return h * ( .6 + .8 * fine );
  }
  if ( part == 3 ) return mix( vec3( .03, .027, .025 ), vec3( .1, .08, .055 ), mud );
  if ( part == 10 ) { sheen = .55; return vec3( .4, .34, .24 ) * ( .5 + .7 * fine ); }
  if ( part == 7 ) {
    // Swollen sores. Blisters hold gas, the Siren's throat is raw.
    sheen = .24;
    vec3 raw = kind > 2.5 && kind < 3.5 ? vec3( .34, .05, .055 ) : vec3( .42, .4, .1 );
    glow = 1.;
    // A miner's lamp.
    if ( kind > 10.5 ) { glow = 7.; return vec3( .95, .82, .5 ); }
    return mix( raw, raw * vec3( .5, .28, .3 ), smoothstep( .3, .75, fine ) );
  }
  if ( part == 8 ) {
    sheen = .5;
    if ( kind > 10.5 && p.y > 1.3 ) return vec3( .5, .36, .05 ) * ( .55 + .6 * fine );
    vec3 a = mix( vec3( .042, .046, .052 ), vec3( .12, .055, .03 ), smoothstep( .5, .72, broad ) * .8 );
    return mix( a, vec3( .16, .165, .17 ), smoothstep( .74, .86, fine ) ) * ( .8 + .4 * fine );
  }
  if ( kind > 9.5 && kind < 10.5 ) cloth = vec3( .035, .05, .085 ) * ( .7 + .5 * broad );
  if ( part == 9 && kind > 10.5 ) cloth = vec3( .42, .15, .035 ) * ( .7 + .3 * smoothstep( .2, .6, broad ) );
  else if ( part == 9 ) cloth = vec3( .46, .3, .055 ) * ( .72 + .28 * smoothstep( .2, .6, broad ) );
  cloth *= .5 + .52 * fold + .2 * fine + .16 * rough;
  // Rips show the skin below, with frayed dark edges.
  float rip = broad * .66 + .26 * fine + .12 * rough;
  cloth = mix( cloth, cloth * .3, smoothstep( .67, .71, rip ) );
  cloth = mix( cloth, skin, smoothstep( .712, .726, rip ) );
  cloth = mix( cloth, vec3( .085, .068, .045 ), mud );
  // Old stains spread down from the collar.
  float stain = smoothstep( .16, .0, length( vec2( p.x - .05 * ( seed.x - .5 ), ( p.y - 1.4 ) * .5 ) ) ) * step( 0., p.z ) + smoothstep( .6, .7, drip ) * .7;
  if ( part == 1 || part == 9 ) cloth = mix( cloth, blood() * .9, clamp( stain * ( .1 + fine * .9 + rough * .4 ), 0., .75 ) );
  return cloth;
}
// Shelves and threads of fungus on those from the far shore, from 32 up.
vec3 grown() {
  vec3 c = surface();
  if ( vMood.z < 31.5 ) return c;
  vec3 q = vRest + vSeed * 7.;
  float g = mist( q * 8. ), f = mist( q * 38. ), ridge = abs( fract( g * 11. + f * .5 ) - .5 );
  float cap = smoothstep( .62, .68, g + f * .1 );
  c *= vec3( .62, .7, .48 );
  c = mix( c, vec3( .3, .32, .2 ), smoothstep( .06, .0, abs( mist( q * 13. ) - .5 ) ) * .7 );
  c = mix( c, mix( vec3( .46, .19, .05 ), vec3( .7, .56, .3 ), ridge * 1.6 ) * ( .6 + .6 * f ), cap );
  sheen = mix( sheen, .55, cap );
  glow = max( glow, cap * .8 );
  return c;
}
`;
export type Uniforms = ReturnType<typeof uniforms>;
export const uniforms = (motion: T.Texture, loose: T.Texture) => ({
  motion: { value: motion },
  loose: { value: loose },
  dark: { value: 0 },
  pulse: { value: 0 },
  // 0 shows no blood, 1 dark dried blood, 2 fresh blood.
  gore: { value: 1 },
});
export function skins(shared: Uniforms, frames: number) {
  return [0, 1, 2].map((detail) => {
    const defines = { DETAIL: detail, FRAMES: frames, PAGE: page };
    const look = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      shadowSide: T.BackSide,
    });
    Object.assign(look, { defines: { STANDARD: "", ...defines } });
    look.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\n" +
            pose +
            `attribute vec4 face;
flat varying float vPart; flat varying vec4 vMood; flat varying vec3 vSeed; varying vec3 vRest; varying vec4 vFace;`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `pose();
vec3 objectNormal = facing( bent( normal * mat3( turned ), false ) );
vPart = joint.w; vMood = mood; vRest = position; vFace = face;
vSeed = fract( trait.w * vec3( 1., 7.13, 23.7 ) );`,
        )
        .replace("#include <begin_vertex>", "vec3 transformed = posed();");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\n" + paint)
        .replace(
          "#include <color_fragment>",
          "diffuseColor.rgb = grown() * ( 1. + .5 * max( 0., vMood.w ) );",
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor = sheen;",
        )
        .replace(
          "#include <emissivemap_fragment>",
          `totalEmissiveRadiance += diffuseColor.rgb * glow * step( -.5, vMood.w ) * ( .06 + dark * ( vPart > 6.5 ? .55 + .2 * pulse : .34 ) );
totalEmissiveRadiance += vec3( .2, .03, .015 ) * max( 0., vMood.w );`,
        );
    };
    look.customProgramCacheKey = () => "undead" + detail;
    const shade = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
    });
    Object.assign(shade, { defines });
    shade.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\n" + pose)
        .replace(
          "#include <begin_vertex>",
          "pose();\nvec3 transformed = posed();",
        );
    };
    shade.customProgramCacheKey = () => "undead-shade" + detail;
    return { look, shade };
  });
}
// Phones may not allow textures taller than 4096, so long tables are cut into
// pages.
const page = 2048;
export function table(rows: number) {
  const tall = Math.min(rows, page),
    pages = Math.ceil(rows / page),
    data = new Float32Array(width * 4 * tall * pages),
    texture = new T.DataArrayTexture(data, width, tall, pages);
  texture.type = T.FloatType;
  texture.needsUpdate = true;
  return { data, texture };
}
