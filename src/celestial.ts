// Work in sky directions, before cloud compositing. No geometry follows the camera.
export const celestial = `
#ifdef CITY
void planet(inout vec3 sky, vec3 d, vec3 center, float radius, float tilt, int kind){
 vec3 n=normalize(center);
 if(dot(n,d)<1.-3.*radius*radius)return;
 vec3 right=normalize(cross(n,vec3(0.,1.,0.)));
 vec2 p=vec2(dot(right,d),dot(cross(right,n),d))/radius;
 p=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p;
 float r=length(p);
 float veil=.2+.41*day;
 vec3 air=kind==0?vec3(1.,.67,.29):kind==1?vec3(.23,.69,1.):vec3(1.,.31,.11);
 if(r<1.){
  vec3 normal=vec3(p,sqrt(max(0.,1.-r*r)));
  float lit=smoothstep(-.16,.94,dot(normal,normalize(vec3(-.76,.56,.36))));
  vec2 uv=normal.xy/(.6+normal.z)+vec2(time*.003,0.);
  float m=texture2D(field,uv*.5).r;
  float grit=texture2D(field,uv*2.4).r;
  vec3 color;
  if(kind==0){
   float y=normal.y+.04*m+.009*grit;
   float band=sin(y*28.)*.15+sin(y*82.)*.074+sin(y*163.)*.035;
   color=mix(vec3(.38,.13,.055),vec3(1.65,1.23,.74),clamp(.46+band+.41*m,0.,1.));
  }else if(kind==1){
   color=mix(vec3(.018,.14,.48),vec3(.37,1.,1.25),smoothstep(.32,.67,m));
   color+=vec3(.9)*smoothstep(.69,.92,abs(p.y)+grit*.18);
  }else color=mix(vec3(.32,.042,.018),vec3(1.55,.44,.13),m*.8+grit*.4);
  color=color*(.14+lit)+air*pow(1.-normal.z,3.)*.38;
  sky=mix(color,sky,veil);
 }
 if(kind==0){
  float ring=length(vec2(p.x,p.y*3.8));
  if(ring>1.24&&ring<2.12&&(r>=1.||p.y<0.)){
   float opacity=(.56+.21*sin(ring*81.)+.12*sin(ring*231.))*smoothstep(.015,.055,abs(ring-1.83));
   sky=mix(sky,vec3(1.23,1.,.68),opacity*(1.-.45*day));
  }
 }
}
#else
float cluster(vec3 q,float scale){
 vec3 tile=q*scale;
 vec3 cell=floor(tile);
 float s=fract(sin(dot(cell,vec3(17.4,83.7,41.2)))*2378.18);
 vec3 local=fract(tile)-.5;
 return smoothstep(.83,1.,s)*(1.-smoothstep(.025,.31,length(local)));
}
#endif
`;
export const skyObjects = `
#ifdef CITY
 planet(c,d,vec3(-.03,.57,-1.),.102,.32,0);
 planet(c,d,vec3(.36,.88,-1.),.068,-.38,1);
 planet(c,d,vec3(-.38,.91,-1.),.047,.16,2);
#else
 if(day<.99 && d.y>0.){
  vec3 q=vec3(d.x*cos(.00032*time)-d.z*sin(.00032*time),d.y,d.z*cos(.00032*time)+d.x*sin(.00032*time));
  float latitude=dot(q,normalize(vec3(.65,1.,.57)));
  vec2 st=vec2(q.x-.68*q.y,q.z+.9*q.y);
  float gas=texture2D(field,st*.64).r;
  float dust=texture2D(field,st*2.6).r;
  float fine=texture2D(field,st*12.).r;
  float lane=abs(latitude+.19*(gas-.5)+.054*(dust-.5));
  float core=exp(-lane*9.);
  float glow=exp(-abs(latitude)*5.);
  float dustMask=1.-.91*(1.-smoothstep(.0,.041,lane))*smoothstep(.28,.59,dust+.2*fine);
  float stars=cluster(q,136.)+.65*cluster(q,284.);
  vec3 band=mix(vec3(.21,.28,.63),vec3(.86,.49,.31),smoothstep(.38,.68,gas));
  c+=(1.-day)*smoothstep(.01,.22,d.y)*dustMask*(band*core*(gas*.46+dust*.24+fine*.19)+vec3(.063,.069,.135)*glow+vec3(.87,.92,1.)*stars*(.13+1.72*glow));
 }
#endif
`;
