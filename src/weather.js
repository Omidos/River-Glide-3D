import * as THREE from "@@vendor/three.module.min.js@@";
import {weatherAt} from "@@engine.js@@";
// One light rig for the whole film: a single sun (position + colour) drives
// sky gradient, fog, cloud lighting, water reflection and scene lights at
// the same time, so every region reads as the same photographed moment.
// Reference class (Sky Whale / Storm Passage): restrained palette, cold
// shadow against warm highlight, horizon dissolved in colour-matched fog.
export function weatherForGame(g){
 // Weather/world locked to the level's stage for the whole level:
 // no sudden weather or world change mid-flight (Omid's spec).
 const start=g.startDistance||0;
 const w=weatherAt(start,true);
 // Per-mission time of day on top of the stage: the Alps hero scene is
 // golden hour (mission 4), the Alpine rescue is the storm (mission 10).
 const level=g.missionLevel||0;
 if(level===4)return {...w,day:1,night:0,rain:0,dusk:.42,name:'Gyllene timme'};
 if(level===10)return {...w,day:0,night:.18,rain:.82,dusk:0,name:'Storm'};
 if(level===7)return {...w,day:1,night:0,rain:0,dusk:.5,name:'Gryning'};
 if(level===2||level===12)return {...w,dusk:Math.max(w.dusk,.85),name:'Solnedgång'};
 if(level===1)return {...w,dusk:Math.max(w.dusk,.30),name:'Morgonljus'};
 // Desert = clear sky (Omid 2026-12-29: full of clouds in the desert is
 // unrealistic). Sand haze stays, cloud cover goes.
 if(w.dust>.5||level===6)return {...w,day:1,night:0,rain:0,dust:Math.min(w.dust,.35),name:'Klar ökenhimmel'};
 return w;
}
export function mixRGB(a,b,c,w){
 return a.map((v,i)=>Math.round(v*w.day+b[i]*w.night+c[i]*w.rain));
}
export function cssColor(a,b,c,w){return 'rgb('+mixRGB(a,b,c,w).join(',')+')';}
// Palette per light state. sun: direction TOWARD the sun (x left, y up,
// z toward viewer; the game flies toward -z, so a sun ahead-left has
// negative x and negative z). Colours are 0..1 triples.
const RIGS={
 golden:{sun:[-.52,.30,-.78],sunColor:[1,.78,.50],sunI:3.9,hemiSky:[.55,.68,.88],hemiGround:[.38,.42,.32],hemiI:1.30,
  horizon:[1.0,.66,.38],zenith:[.04,.22,.50],fog:[.68,.70,.72],cloudLit:[1,.92,.82],cloudShade:[.46,.56,.70],exposure:1.14},
 dusk:{sun:[-.58,.13,-.80],sunColor:[1,.55,.30],sunI:3.1,hemiSky:[.42,.48,.68],hemiGround:[.36,.32,.30],hemiI:1.18,
  horizon:[.96,.48,.26],zenith:[.10,.16,.36],fog:[.76,.60,.52],cloudLit:[1,.72,.52],cloudShade:[.38,.40,.56],exposure:1.10},
 night:{sun:[-.30,.42,-.86],sunColor:[.62,.76,1],sunI:.85,hemiSky:[.20,.28,.44],hemiGround:[.10,.12,.14],hemiI:.62,
  horizon:[.16,.24,.36],zenith:[.02,.05,.12],fog:[.13,.19,.28],cloudLit:[.34,.42,.56],cloudShade:[.10,.14,.22],exposure:1.06},
 storm:{sun:[-.35,.55,-.76],sunColor:[.78,.85,.92],sunI:1.15,hemiSky:[.52,.60,.66],hemiGround:[.24,.28,.28],hemiI:1.0,
  horizon:[.52,.60,.64],zenith:[.22,.30,.38],fog:[.50,.58,.62],cloudLit:[.72,.78,.82],cloudShade:[.30,.36,.42],exposure:1.04},
 snow:{sun:[-.48,.30,-.83],sunColor:[1,.86,.70],sunI:3.2,hemiSky:[.68,.78,.90],hemiGround:[.55,.60,.62],hemiI:1.12,
  horizon:[.88,.80,.72],zenith:[.28,.46,.66],fog:[.74,.80,.84],cloudLit:[1,.94,.88],cloudShade:[.56,.64,.76],exposure:1.10},
 dust:{sun:[-.55,.26,-.79],sunColor:[1,.68,.42],sunI:3.3,hemiSky:[.72,.62,.50],hemiGround:[.48,.36,.24],hemiI:1.0,
  horizon:[.92,.68,.44],zenith:[.42,.44,.52],fog:[.80,.64,.46],cloudLit:[1,.82,.60],cloudShade:[.58,.48,.42],exposure:1.08},
};
const lerp=(a,b,t)=>a+(b-a)*t;
const lerp3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
function blendRig(a,b,t){
 const out={};
 for(const k of ['sun','sunColor','hemiSky','hemiGround','horizon','zenith','fog','cloudLit','cloudShade'])out[k]=lerp3(a[k],b[k],t);
 for(const k of ['sunI','hemiI','exposure'])out[k]=lerp(a[k],b[k],t);
 return out;
}
export function lightRig(w){
 const total=Math.max(.0001,w.day+w.night+w.rain);
 let rig=blendRig(RIGS.golden,RIGS.night,w.night/total);
 rig=blendRig(rig,RIGS.storm,w.rain/total);
 if(w.dusk>0)rig=blendRig(rig,RIGS.dusk,Math.min(1,w.dusk)*.88);
 if(w.snow>0)rig=blendRig(rig,RIGS.snow,Math.min(1,w.snow)*.8);
 if(w.dust>0)rig=blendRig(rig,RIGS.dust,Math.min(1,w.dust)*.85);
 const len=Math.hypot(...rig.sun)||1;
 rig.sun=rig.sun.map(v=>v/len);
 return rig;
}
export const DAY_FOG=[184,194,199],NIGHT_FOG=[33,48,71],RAIN_FOG=[128,148,158];
export function fogColor(w){const f=lightRig(w).fog;return new THREE.Color().setRGB(f[0],f[1],f[2],THREE.SRGBColorSpace);}
export function createSkyMaterial(){
 const loader=new THREE.TextureLoader(),cloud=loader.load(globalThis.rgAssets['./textures/clouds.webp']);cloud.wrapS=cloud.wrapT=THREE.RepeatWrapping;cloud.colorSpace=THREE.SRGBColorSpace;
 const v3=a=>({value:new THREE.Vector3(...a)});
 return new THREE.ShaderMaterial({
  uniforms:{uOrigin:{value:new THREE.Vector2()},uTime:{value:0},uNight:{value:0},uRain:{value:0},uDusk:{value:0},uSnow:{value:0},uDust:{value:0},clouds:{value:cloud},
   uSunDir:v3(RIGS.golden.sun),uSunColor:v3(RIGS.golden.sunColor),uHorizon:v3(RIGS.golden.horizon),uZenith:v3(RIGS.golden.zenith),
   uCloudLit:v3(RIGS.golden.cloudLit),uCloudShade:v3(RIGS.golden.cloudShade),uSunI:{value:1},uCloudAmount:{value:1}},
  side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec3 vDir;uniform vec2 uOrigin;uniform float uTime,uNight,uRain,uDusk,uSnow,uDust,uSunI,uCloudAmount;uniform sampler2D clouds;
   uniform vec3 uSunDir,uSunColor,uHorizon,uZenith,uCloudLit,uCloudShade;
   float h(vec2 p){return fract(sin(dot(p,vec2(17.31,97.7)))*43758.5453);}
   void main(){
    vec3 n=normalize(vDir);float y=n.y;
    vec3 sky=mix(uHorizon,uZenith,pow(clamp(y,0.,1.),.42));
    sky=mix(uHorizon*.92,sky,smoothstep(-.06,.10,y));
    vec3 s=normalize(uSunDir);float sun=max(0.,dot(n,s));
    float mie=pow(sun,6.)*.16*(1.-smoothstep(.0,.55,y))+pow(sun,24.)*.22;
    sky+=uSunColor*(pow(sun,420.)*1.9+pow(sun,110.)*.42+mie)*uSunI;
    vec2 uv=n.xz/max(.20,n.y+.15)*.37+vec2(uTime*.0013,0.)+uOrigin*.00068;
    vec4 cl=texture2D(clouds,uv);
    float amount=cl.a*.55*uCloudAmount*smoothstep(-.02,.16,n.y);
    float lit=clamp(cl.r*.85+sun*.45,0.,1.);
    vec3 cloudColor=mix(uCloudShade,uCloudLit,lit);
    sky=mix(sky,cloudColor,clamp(amount+uRain*.30*uCloudAmount*smoothstep(0.,.20,y),0.,.94));
    vec3 moon=normalize(vec3(-.18,.37,-.92));float md=dot(n,moon);
    sky+=vec3(.65,.82,1.)*(smoothstep(.9988,.9992,md)*1.6+pow(max(0.,md),100.)*.11)*uNight;
    vec2 stars=floor(vec2(atan(n.z,n.x),asin(clamp(n.y,-1.,1.)))*170.);
    sky+=vec3(.6,.75,1.)*step(.996,h(stars))*uNight*smoothstep(.03,.24,y)*(1.-amount);
    float auroraNight=smoothstep(.18,.6,uNight);
    float a1=exp(-pow(abs(n.y-.26-.08*sin(n.x*7.+uTime*.12))*15.,2.))*(.5+.5*sin(n.x*36.+sin(n.x*14.)*3.+uTime*.20));
    float a2=exp(-pow(abs(n.y-.35-.06*cos(n.x*5.-uTime*.09))*17.,2.))*(.5+.5*sin(n.x*24.-uTime*.16+cos(n.x*11.)*2.));
    sky+=(vec3(.04,.38,.26)*a1+vec3(.08,.22,.44)*a2*.65)*uSnow*auroraNight*smoothstep(.06,.24,y);
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}
export function applyRigToSky(skyMat,rig,w){
 const u=skyMat.uniforms;
 u.uSunDir.value.set(...rig.sun);u.uSunColor.value.set(...rig.sunColor);
 u.uHorizon.value.set(...rig.horizon);u.uZenith.value.set(...rig.zenith);
 u.uCloudLit.value.set(...rig.cloudLit);u.uCloudShade.value.set(...rig.cloudShade);
 u.uSunI.value=(1-w.night)*(1-w.rain*.82);
 u.uCloudAmount.value=cloudCover(w);
}

// Per-region cloud cover: desert nearly cloud-free, night thin, storm full.
export function cloudCover(w){
 if(w.dust>.2)return .05;
 if(w.rain>.4)return 1;
 if(w.night>.5)return .35;
 if(w.snow>.4)return .55;
 return .7;
}
