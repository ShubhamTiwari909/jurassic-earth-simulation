import type {Group,Scene} from 'three'
export type Id='earth'|'city'
export type Block={x:number,z:number,w:number,d:number} // center and FULL width/depth
export type Tile={group:Group,blocks:Block[],dispose:()=>void}
export type World={tile:(x:number,z:number,near:boolean)=>Tile,update:(seconds:number,x:number,z:number)=>void,dispose:()=>void}
// tile centers are multiples of 100 PLUS 50. seconds absolute world time.
// src/geo.ts exports height(id:Id,x:number,z:number):number, river(z:number):number (center X), water level 0
// src/earth.ts and city.ts each export create(scene:Scene):World. Own all scenery & animals incl water except ground, sky, lights, particles and passage arch. 
// spawn (0,0) looks -Z, passage center (0,-32) both worlds, keep corridor |x|<4 from z=10 to -42 open.
// src/ground.ts exports ground(id:Id):World including distant terrain.
