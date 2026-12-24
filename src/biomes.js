// Six geographically distinct regions of the persistent open world. All coordinates
// are deterministic, so game physics, Canvas and streamed meshes sample one map.
import {alpsHeight} from "@@dem-alps.js@@";
const {sin,cos,abs,min,max,hypot,floor,round,pow}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const REGION_SPACING=21600;
export const REGIONS=[
 {name:'Floddalen',start:[0,0,0],horizon:'mountain',vegetation:'pine',water:0x176b89,sites:[]},
 {name:'Stilla havet',start:[70,240,.12],horizon:'ocean',vegetation:'palm',water:0x158eac,sites:[[106,322,'resort','Palmlagunen'],[16,364,'port','Korallhamnen'],[112,465,'light','Stillahavsfyren'],[45,550,'airport','Öflygplatsen']]},
 {name:'Nattattack',start:[0,5,0],horizon:'city',vegetation:'urban',water:0x102e52,sites:[[-34,74,'city','Neonhamnen'],[36,102,'city','Centrum'],[-35,162,'port','Containerkajen'],[57,213,'airport','Stadsflygplatsen']]},
 {name:'Alperna',start:[-36,44,0],horizon:'storm',vegetation:'pine',water:0x315662,sites:[[16,248,'secret','Matterhorn'],[-36,90,'city','Zermatt'],[120,300,'glacier','Monte Rosa'],[-90,420,'light','Alpfyren']]},
 {name:'Arktis',start:[28,245,-.10],horizon:'ice',vegetation:'ice',water:0x39798f,sites:[[66,330,'research','Polarforskningsstationen'],[-18,370,'glacier','Isfjorden'],[44,492,'light','Isfyren'],[-58,535,'port','Nordhamnen']]},
 {name:'Öknen',start:[0,250,0],horizon:'desert',vegetation:'desert',water:0x327375,sites:[[-27,335,'oasis','Oasen'],[47,382,'ruins','Sandstensruinerna'],[-36,470,'airport','Ökenflygfältet'],[40,550,'secret','Kanjongrottan']]},
];
export const regionIndex=x=>((round(x/REGION_SPACING)%6)+6)%6;
export function regionOf(x){const band=round(x/REGION_SPACING),stage=((band%6)+6)%6,origin=band*REGION_SPACING;return {band,stage,origin,x:x-origin,...REGIONS[stage]};}
export function spawnRegion(level){const stage=clamp(floor(Number(level)||1)-1,0,5),[x,z,yaw]=REGIONS[stage].start;return {x:x+stage*REGION_SPACING,z,yaw,stage};}
const wave=(x,z)=>sin(x*.078+sin(z*.033)*2)*.55+cos(z*.057-x*.027)*.32+sin(x*.19+z*.14)*.13;
const ridge=(x,z)=>pow(max(0,sin(x*.046+z*.015)+cos(z*.039-x*.013)-.39),1.6);
function original(x,z){const river=abs(x-26*sin(z*.014)-12*sin(z*.029))-20-7*cos(z*.043),archipelago=sin(x*.036+sin(z*.011))*5+cos(z*.026)*6+sin((x+z)*.055)*2.8+cos(x*.007-z*.009)*5,mountain=max(0,sin(x*.019+z*.007)+cos(z*.016-x*.008)-.68);return min(river*.39,archipelago+mountain*mountain*15+1.6*sin(x*.13)*cos(z*.086));}
function tropical(x,z){
 // Elliptical island clusters, beaches and volcanic cones separated by broad ocean.
 const row=floor(z/150),col=floor(x/125);let h=-7.8;
 for(let j=row-1;j<=row+1;j++)for(let i=col-1;i<=col+1;i++){
  const cx=i*125+38+24*sin(i*2.85+j*3.71),cz=j*150+55+23*cos(i*4.3-j*2.07),r=24+14*(.5+.5*sin(i*9.1+j*7.5)),d=hypot((x-cx)/1.20,(z-cz)*1.12)/r;
  const cap=12+24*pow(.5+.5*sin(i*5.2+j*4.4),3);h=max(h,cap*pow(max(0,1-d),1.25)-3.4+1.0*wave(x,z));
 }
 return h;
}
function urban(x,z){const c=16*sin(z*.008),dist=abs(x-c)-20-2*cos(z*.04);return clamp(dist*.58,-8,3.8)+.5*wave(x,z)*smooth(0,12,dist);}
function fjord(x,z){const c=-20+20*sin((z-260)*.012),d=abs(x-c)-17-5*sin(z*.032),s=smooth(0,28,d);return d<0?max(-13,d*.70):1.6+s*(18+22*ridge(x,z))+2.7*wave(x,z);}
function polar(x,z){const c=20+17*sin((z-245)*.010),d=abs(x-c)-28-9*cos(z*.019),ice=sin(x*.063-z*.036)+cos(z*.071+x*.017);return d<0?max(-8,d*.39+max(0,ice-1.42)*12):1+smooth(0,35,d)*(12+22*ridge(x,z))+2*wave(x,z);}
function desert(x,z){const c=17*sin((z-250)*.018)+8*sin(z*.033),d=abs(x-c)-10-3*cos(z*.055);if(d<0)return max(-5,d*.48);const terrace=smooth(1,14,d);return 1.2+terrace*(8+9*ridge(x,z))+smooth(22,50,d)*18*pow(max(0,sin(x*.067+z*.023)*cos(z*.045)),.8)+wave(x,z)*1.9;}
const terrain=[original,tropical,urban,alpsHeight,polar,desert]; // stage 3 = real DEM (Matterhorn)
export function regionHeight(x,z){const band=round(x/REGION_SPACING),stage=((band%6)+6)%6,u=x-band*REGION_SPACING;let h=terrain[stage](u,z);const edge=abs(u)-REGION_SPACING/2+450;if(edge>0){const sign=u<0?-1:1,other=terrain[(stage+sign+6)%6](u-sign*REGION_SPACING,z);h=h+(other-h)*.5*smooth(0,450,edge)}return h;}
export function regionSites(x,z,radius,base=[]){
 const near=[];for(let band=round((x-radius)/REGION_SPACING);band<=round((x+radius)/REGION_SPACING);band++){
  const r=regionOf(band*REGION_SPACING),sites=r.stage===0?base.map(s=>({...s,x:s.x+r.origin})):r.sites.map(([a,b,type,name])=>({x:r.origin+a,z:b,type,name}));
  for(const s of sites)if(hypot(s.x-x,s.z-z)<radius)near.push(s);
 }
 return near;
}
export function biomeProp(x,z,h,key){
 const r=regionOf(x),u=r.x;
 if(r.stage===1)return h>0.5&&h<13?'palm':h>14?'rock':null;
 if(r.stage===2)return h>.5&&h<6?'house':null;
 if(r.stage===3)return h>26?'rock':h>1?'tree':null;
 if(r.stage===4)return h<-.5&&sin(u*.09+z*.05)+cos(z*.11-u*.03)>1.35?'ice':h>4&&key%3===0?'ice':null;
 if(r.stage===5)return h>6&&key%3===0?'mesa':null;
 return h>0.5?'default':null;
}
