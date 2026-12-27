// Fixed airfields: one per region, same place for the whole level and the
// whole campaign. The field exists from takeoff — it never spawns in front
// of the aircraft when the objective completes. Terrain is flattened to the
// field elevation inside the ellipse and props are cleared there, so no
// grass, trees, rocks or mountains sit on the runway. Approach corridor
// from the south (-z, the direction the player flies in) is height-capped
// on a gentle glide slope.
export const REGION_SPACING_AIR=21600;
// x/z are region-local; yaw 0 = runway along z, approach from -z.
export const AIRFIELDS=[
 {stage:0,name:'Flodbasen',x:80,z:520,elev:3.0,carrier:false},
 {stage:1,name:'Hangarfartyget',x:30,z:640,elev:-6,carrier:true},
 {stage:2,name:'Stadsflygplatsen',x:60,z:520,elev:2.2,carrier:false},
 {stage:3,name:'Zermatt dalbana',x:-20,z:580,elev:4.2,carrier:false},
 {stage:4,name:'Nordhamnen',x:60,z:500,elev:3.0,carrier:false},
 {stage:5,name:'Ökenflygfältet',x:-20,z:580,elev:2.0,carrier:false},
];
export const FIELD_RX=58,FIELD_RZ=118; // flatten ellipse half-axes
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function airfieldForStage(stage){
 const f=AIRFIELDS[((stage%6)+6)%6];
 return {...f,x:f.x+stage*REGION_SPACING_AIR,yaw:0};
}
// Normalized ellipse distance in region-local coords (1 = field edge).
function fieldDist(f,u,z){return Math.hypot((u-f.x)/FIELD_RX,(z-f.z)/FIELD_RZ)}
export function inAirfieldClear(x,z,pad=0){
 const band=Math.round(x/REGION_SPACING_AIR),stage=((band%6)+6)%6;
 const f=AIRFIELDS[stage],u=x-band*REGION_SPACING_AIR;
 return Math.hypot((u-f.x)/(FIELD_RX+pad),(z-f.z)/(FIELD_RZ+pad))<1;
}
// Flatten terrain height h at world (x,z) toward the field elevation.
export function flattenAirfield(x,z,h){
 const band=Math.round(x/REGION_SPACING_AIR),stage=((band%6)+6)%6;
 const f=AIRFIELDS[stage],u=x-band*REGION_SPACING_AIR;
 const d=fieldDist(f,u,z);
 let out=h;
 if(d<2.1)out=f.elev+(h-f.elev)*smooth(1,2.1,d);
 // Glide-slope corridor: approach from -z and a shorter departure climb.
 const lateral=Math.abs(u-f.x),dz=z-f.z;
 if(!f.carrier&&lateral<34&&dz<-FIELD_RZ*.55&&dz>-300){
  const cap=f.elev+3+(-dz-FIELD_RZ*.55)*.085;
  const w=1-smooth(20,34,lateral);
  out=Math.min(out,out+(Math.min(out,cap)-out)*w);
 }
 if(!f.carrier&&lateral<34&&dz>FIELD_RZ*.55&&dz<210){
  const cap=f.elev+3+(dz-FIELD_RZ*.55)*.11;
  const w=1-smooth(20,34,lateral);
  out=Math.min(out,out+(Math.min(out,cap)-out)*w);
 }
 return out;
}
