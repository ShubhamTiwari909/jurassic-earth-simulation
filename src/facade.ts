import * as T from "three";
import { mains } from "./mains";

// Both tower profiles use the same material. At a side vertex the unit cylinder
// has radius 0.5 and a unit box has radius sqrt(0.5). Round the bay count so
// the glazing closes cleanly at corners and along the cylinder's UV seam.
const varyings = `
varying vec2 bay;
varying vec3 facadePosition;
varying vec3 facadeSun;
// Flat: a rounding error between the corners would mix the styles per pixel.
flat varying vec2 facadeSeed;
`;
const layout = `
#include <begin_vertex>
vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
float perimeter=PI*.5*(sizeM.x+sizeM.z);
float span=length(position.xz)<.6 ? perimeter : mix(sizeM.x,sizeM.z,abs(normal.x));
bay=uv*max(vec2(1.),floor(vec2(span,sizeM.y)/vec2(1.6,3.8)+.5));
mat4 building=modelMatrix*instanceMatrix;
facadePosition=(building*vec4(position,1.)).xyz;
facadeSeed=building[3].xz;
float phase=PI*(facadeClock/600.+1./6.);
facadeSun=vec3(cos(phase)*.6,sin(phase),-cos(phase)*.8);
`;

const functions = `
float facadeHash(vec2 p) {
  vec3 k=fract(p.xyx*vec3(.1031,.1030,.0973));
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}

// Analytical room projection. Follow the view ray inside a recessed bay until
// it hits a side wall, floor, ceiling or the back, whichever comes first.
vec3 roomLight(vec2 st, vec3 ray, float seed, float day) {
  vec3 origin=vec3(st,0.);
  vec3 delta=(step(vec3(0.),ray)-origin)/(sign(ray)*max(abs(ray),vec3(.00001))+vec3(.000001));
  vec3 hit=origin+ray*min(delta.x,min(delta.y,delta.z));
  float back=step(.999,hit.z);
  float ceiling=step(.999,hit.y);
  float floorPanel=step(hit.y,.001);
  float strip=ceiling*smoothstep(.40,.46,hit.x)*(1.-smoothstep(.54,.6,hit.x))*step(.14,hit.z)*step(hit.z,.92);
  float divider=back*step(.35,hit.x)*step(hit.x,.7)*step(hit.y,.72);
  // Interior silhouettes are projected onto the back wall at window depth.
  float cabinet=back*step(hit.x,.26)*step(hit.y,.54);
  float shelves=cabinet*step(.18,fract(hit.y*12.));
  float desk=back*step(.44,hit.x)*step(hit.x,.95)*step(hit.y,.28);
  float brightness=.47+.28*hit.y+.13*back-.21*divider-.28*floorPanel-.27*desk-.23*shelves;
  float blind=step(1.-.63*seed*seed,st.y);
  blind*=.69+.31*smoothstep(.02,.16,fract(st.y*19.));
  float occupied=smoothstep(.49,.57,fract(seed*9.7));
  vec3 lamp=mix(vec3(1.,.60,.30),vec3(.62,.88,1.),step(.74,seed));
  // No light in a quarter without power.
  float power=facadePosition.z<0.?(facadePosition.x<0.?mains.x:mains.y):(facadePosition.x<0.?mains.z:mains.w);
  return lamp*power*(brightness+strip*1.9)*occupied*mix(.81,.19,day)*(1.-.62*blind)
         +vec3(.045,.084,.114)*day*(brightness+blind);
}

// Directional reflection proxy. Shift silhouettes with the height and position
// of each pane so they move as the visitor walks past a building.
vec3 reflectedCity(vec3 dir, float day) {
  float warm=1.-smoothstep(.02,.35,facadeSun.y);
  vec3 horizon=mix(vec3(.55,.73,.93),vec3(.95,.4,.24),warm);
  vec3 sky=mix(horizon,vec3(.043,.21,.46),1.-exp(-max(0.,dir.y)*3.6));
  float shine=max(0.,dot(dir,facadeSun));
  sky+=vec3(1.,.87,.63)*(.45*pow(shine,12.)+4.*pow(shine,350.));
  vec3 probe=facadePosition+dir*88.;
  float street=(probe.x+probe.z*.8)/18.;
  float seed=facadeHash(vec2(floor(street),19.));
  float roof=11.+seed*68.;
  float side=abs(fract(street)-.5);
  float tower=(1.-smoothstep(roof-.3,roof+.3,probe.y))*(1.-smoothstep(.4,.42,side));
  vec3 city=vec3(.08,.175,.23)*(.55+seed+step(.31,side)*.36);
  return mix(vec3(.011,.023,.055),mix(sky,city,tower),day);
}
`;

const glazing = `
#include <color_fragment>
vec3 outward=inverseTransformDirection(normalize(vNormal),viewMatrix);
if(abs(outward.y)<.5){
  vec3 sight=normalize(facadePosition-cameraPosition);
  vec2 st=fract(bay);
  vec2 seedCoords=floor(bay)+floor(facadeSeed*16.+.5);
  float seed=facadeHash(seedCoords);
  float day=smoothstep(-.22,.22,facadeSun.y);
  vec3 along=cross(vec3(0.,1.,0.),outward);
  vec3 localRay=vec3(dot(sight,along),sight.y,-dot(sight,outward))/vec3(1.6,3.8,4.2);
  vec3 room=roomLight(st,localRay,seed,day);
  vec3 reflected=reflect(sight,outward);
  reflected.y+=.012*(seed-.5);
  vec3 skyline=reflectedCity(reflected,day);
  float fresnel=pow(1.-clamp(-dot(sight,outward),0.,1.),4.);
  vec2 edge=min(st,1.-st);
  vec2 aa=max(.5*fwidth(bay),.0001);
  vec2 border=1.-smoothstep(vec2(.03,.02)-aa,vec2(.03,.02)+aa,edge);
  float spandrel=1.-smoothstep(.145-aa.y,.145+aa.y,st.y);
  float frame=max(border.x,border.y);
  float gasket=1.-smoothstep(.044-aa.x,.044+aa.x,edge.x);
  vec3 alloy=mix(vec3(.16,.22,.24),vec3(.74,.76,.72),smoothstep(.01,.021,edge.x));
  vec3 pane=diffuseColor.rgb*(.17+seed*.22);
  // Alternate recessed brick piers, pale limestone and glass curtain walls.
  float style=facadeHash(floor(facadeSeed));
  float pier=1.-smoothstep(.106-aa.x,.106+aa.x,edge.x);
  if(style<.63){
   float masonry=max(pier,spandrel);
   vec2 brick=vec2(bay.x*5.5,bay.y*38.);
   brick.x+=.5*mod(floor(brick.y),2.);
   vec2 mortar=abs(fract(brick)-.5);
   float closeWall=1.-smoothstep(22.,75.,length(vViewPosition));
   float joint=smoothstep(.414,.49,max(mortar.x,mortar.y));
   vec3 finish=style<.33?vec3(.43,.157,.077):vec3(.74,.65,.49);
   finish*=1.+closeWall*(.24*(facadeHash(floor(brick))-.5)+.24*joint);
   finish*=.78+.22*smoothstep(.01,.07,st.y);
   alloy=mix(alloy,finish,masonry);
   frame=max(frame,masonry);
  }
  diffuseColor.rgb=mix(pane*(1.-.7*gasket),alloy,frame);
  vec3 glass=skyline*(.46+.45*fresnel)*(.82+.18*seed)+room*(1.-fresnel);
  totalEmissiveRadiance+=glass*(1.-frame)*(1.-.82*spandrel)*(1.-.65*gasket);
}
`;

export function facade(): T.MeshStandardMaterial {
  const material = new T.MeshStandardMaterial({
    roughness: 0.23,
    metalness: 0.24,
  });
  const clock = { value: 0 };
  material.userData.clock = clock;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.facadeClock = clock;
    shader.uniforms.mains = mains;
    shader.vertexShader =
      varyings +
      "uniform float facadeClock;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", layout);
    shader.fragmentShader =
      varyings +
      "uniform vec4 mains;\n" +
      functions +
      shader.fragmentShader.replace("#include <color_fragment>", glazing);
  };
  return material;
}
