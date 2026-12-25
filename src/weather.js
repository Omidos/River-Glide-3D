import * as THREE from "@@vendor/three.module.min.js@@";
import {weatherAt} from "@@engine.js@@";
export function weatherForGame(g){
 // Weather/world locked to the level's stage for the whole level:
 // no sudden weather or world change mid-flight (Omid's spec).
 const start=g.startDistance||0;
 return weatherAt(start,true);
}
export function mixRGB(a,b,c,w){
 return a.map((v,i)=>Math.round(v*w.day+b[i]*w.night+c[i]*w.rain));
}
export function cssColor(a,b,c,w){return 'rgb('+mixRGB(a,b,c,w).join(',')+')';}
export const DAY_FOG=[124,186,200],NIGHT_FOG=[42,62,92],RAIN_FOG=[121,153,159];
export function fogColor(w){let m=mixRGB(DAY_FOG,NIGHT_FOG,RAIN_FOG,w);for(const [weight,shade] of [[w.dusk,[218,155,132]],[w.snow,[160,200,215]],[w.dust,[202,159,108]]])m=m.map((v,i)=>v*(1-weight)+shade[i]*weight);return new THREE.Color().setRGB(m[0]/255,m[1]/255,m[2]/255,THREE.SRGBColorSpace);}
export function createSkyMaterial(){
 const loader=new THREE.TextureLoader(),cloud=loader.load(globalThis.rgAssets['./textures/clouds.webp']);cloud.wrapS=cloud.wrapT=THREE.RepeatWrapping;cloud.colorSpace=THREE.SRGBColorSpace;
 return new THREE.ShaderMaterial({
  uniforms:{uOrigin:{value:new THREE.Vector2()},uTime:{value:0},uNight:{value:0},uRain:{value:0},uDusk:{value:0},uSnow:{value:0},uDust:{value:0},clouds:{value:cloud}},
  side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec3 vDir;uniform vec2 uOrigin;uniform float uTime,uNight,uRain,uDusk,uSnow,uDust;uniform sampler2D clouds;
   float h(vec2 p){return fract(sin(dot(p,vec2(17.31,97.7)))*43758.5453);}
   void main(){
    vec3 n=normalize(vDir);float y=max(n.y,0.);
    vec3 day=mix(vec3(.86,.90,.84),vec3(.05,.38,.72),pow(y,.38));day=mix(vec3(.98,.88,.70),day,smoothstep(0.,.14,y));
    vec3 night=mix(vec3(.12,.20,.31),vec3(.009,.025,.075),pow(y,.42));
    vec3 rain=mix(vec3(.44,.55,.57),vec3(.16,.23,.30),pow(y,.45));
    vec3 sky=mix(mix(day,night,uNight),rain,uRain);
    sky=mix(sky,mix(vec3(.94,.49,.28),vec3(.18,.18,.40),pow(y,.45)),uDusk);
    sky=mix(sky,mix(vec3(.36,.58,.67),vec3(.04,.11,.25),pow(y,.35)),uSnow);
    sky=mix(sky,mix(vec3(.86,.61,.38),vec3(.55,.36,.25),pow(y,.45)),uDust);
    vec2 uv=n.xz/max(.20,n.y+.15)*.37+vec2(uTime*.0013,0.)+uOrigin*.00068;
    vec4 cl=texture2D(clouds,uv);
    float amount=cl.a* smoothstep(-.02,.16,n.y);
    vec3 cloudColor=mix(cl.rgb*1.1,vec3(.075,.12,.20),uNight);
    cloudColor=mix(cloudColor,vec3(.34,.40,.44)*(.7+cl.r*.45),uRain);
    cloudColor=mix(cloudColor,vec3(.82,.37,.20)*(.6+cl.r*.55),uDusk);cloudColor=mix(cloudColor,vec3(.75,.49,.26),uDust*.8);
    sky=mix(sky,cloudColor,clamp(amount+uRain*.26*smoothstep(0.,.20,y),0.,.93));
    vec3 s=normalize(vec3(-.25,mix(.39,.085,uDusk),-.9));float sun=max(0.,dot(n,s));
    float mie=(pow(sun,18.)*.14+pow(sun,5.)*.06*(1.-smoothstep(.05,.45,y)));
    sky+=vec3(1.,.84,.58)*(pow(sun,360.)*1.45+pow(sun,90.)*.34+mie)*(1.-uNight)*(1.-uRain*.88);
    vec3 moon=normalize(vec3(-.18,.37,-.92));float md=dot(n,moon);
    sky+=vec3(.65,.82,1.)*(smoothstep(.9988,.9992,md)*1.6+pow(max(0.,md),100.)*.11)*uNight;
    vec2 stars=floor(vec2(atan(n.z,n.x),asin(n.y))*170.);
    sky+=vec3(.6,.75,1.)*step(.996,h(stars))*uNight*smoothstep(.03,.24,y)*(1.-amount);
    float a1=exp(-pow(abs(n.y-.25-.09*sin(n.x*8.+uTime*.12))*14.,2.))*(.5+.5*sin(n.x*43.+sin(n.x*17.)*4.+uTime*.22));
    float a2=exp(-pow(abs(n.y-.34-.07*cos(n.x*6.-uTime*.09))*16.,2.))*(.5+.5*sin(n.x*29.-uTime*.18+cos(n.x*13.)*3.));
    sky+=(vec3(.05,.52,.34)*a1+vec3(.12,.28,.58)*a2*.75)*uSnow*smoothstep(.03,.20,y);
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}
