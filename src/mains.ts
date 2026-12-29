// The power grid as a shader sees it: one number for each quarter of the city,
// 1 with light and 0 without. Every wired material shares it.
import * as T from "three";

export const mains = { value: new T.Vector4(1, 1, 1, 1) };
// Makes the light of a material depend on where in the city it is.
export function wire<M extends T.Material>(m: M, what: "color" | "emissive") {
  const before = m.onBeforeCompile,
    key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.mains = mains;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 plug;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
{vec4 at=vec4(transformed,1.);
#ifdef USE_INSTANCING
at=instanceMatrix*at;
#endif
plug=(modelMatrix*at).xz;}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 plug;uniform vec4 mains;
float power(){return plug.y<0.?(plug.x<0.?mains.x:mains.y):(plug.x<0.?mains.z:mains.w);}`,
      )
      .replace(
        what === "color"
          ? "#include <opaque_fragment>"
          : "#include <emissivemap_fragment>",
        what === "color"
          ? "outgoingLight*=.05+.95*power();\n#include <opaque_fragment>"
          : "#include <emissivemap_fragment>\ntotalEmissiveRadiance*=power();",
      );
  };
  m.customProgramCacheKey = () => key() + "mains" + what;
  return m;
}
