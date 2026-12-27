import * as THREE from "@@vendor/three.module.min.js@@";
const textureFiles={normalTex:'water-normal.png',dayTex:'water-day.webp',nightTex:'water-night.webp',rainTex:'water-rain.webp',clouds:'clouds.webp',duskTex:'water-dusk.webp',snowTex:'water-snow.webp',dustTex:'water-dust.webp'};
function tex(path,normal=false,onLoad,onError){const t=new THREE.TextureLoader().load(path,onLoad,undefined,onError);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.colorSpace=normal?THREE.NoColorSpace:THREE.SRGBColorSpace;return t;}
const assetPath=(name,high)=>globalThis.rgAssets['./textures/'+(high?'':'low/')+name]||globalThis.rgAssets['./textures/'+name];
export function setWaterQuality(material,q){
 const high=q>=3;
 if(material.userData.texturePending===high)return;
 if(material.userData.textureHigh===high){if(material.userData.texturePending!==null&&material.userData.texturePending!==undefined){material.userData.textureGeneration++;material.userData.texturePending=null;}return;}
 const generation=(material.userData.textureGeneration||0)+1;material.userData.textureGeneration=generation;material.userData.texturePending=high;
 let textures={};
 const loads=Object.entries(textureFiles).map(([key,name])=>new Promise((resolve,reject)=>{textures[key]=tex(assetPath(name,high),key==='normalTex',resolve,reject);}));
 Promise.all(loads).then(()=>{
  if(material.userData.textureGeneration!==generation){Object.values(textures).forEach(t=>t.dispose());return}
  Object.entries(textures).forEach(([key,t])=>{material.uniforms[key].value.dispose();material.uniforms[key].value=t;});
  material.userData.textureHigh=high;material.userData.texturePending=null;
 }).catch(()=>{Object.values(textures).forEach(t=>t.dispose());if(material.userData.textureGeneration===generation)material.userData.texturePending=null;});
}
export function createWaterMaterial(){
 const material=new THREE.ShaderMaterial({
  uniforms:{uMist:{value:1},uOrigin:{value:new THREE.Vector2()},uHeading:{value:0},uQuality:{value:3},uReflection:{value:0},uMirrorMatrix:{value:new THREE.Matrix4()},uMirror:{value:null},uTime:{value:0},uNight:{value:0},uRain:{value:0},uDusk:{value:0},uSnow:{value:0},uDust:{value:0},fogColor:{value:new THREE.Color(0xb3d6c6)},...Object.fromEntries(Object.entries(textureFiles).map(([key,name])=>[key,{value:tex(assetPath(name,false),key==='normalTex')}]))},
  side:THREE.DoubleSide,
  vertexShader:`
   uniform float uMist,uTime,uRain;attribute vec3 color;attribute float aEdge;attribute float aSea;
   varying vec3 vBase;varying vec2 vWater;varying vec3 vPosition;varying float vEdge,vSea;
   void main(){vBase=color;vWater=position.xz;vEdge=aEdge;vSea=aSea;
    vec3 pos=position;
    pos.y=(1.-pow(abs(aEdge),4.))*(.04+aSea*.11+uRain*.10)*(sin(pos.x*.8+pos.z*.53+uTime*1.6)+.46*sin(pos.z*1.2-pos.x*.3+uTime*2.1));
    vec4 world=modelMatrix*vec4(pos,1.);vPosition=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}
  `,
  fragmentShader:`
   uniform float uMist,uTime,uNight,uRain,uDusk,uSnow,uDust;uniform vec3 fogColor;
   uniform vec2 uOrigin;uniform float uHeading,uReflection,uQuality;uniform mat4 uMirrorMatrix;uniform sampler2D uMirror;
   uniform sampler2D normalTex,dayTex,nightTex,rainTex,clouds,duskTex,snowTex,dustTex;
   varying vec3 vBase;varying vec2 vWater;varying vec3 vPosition;varying float vEdge,vSea;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
   void main(){
    float t=uTime;
    vec2 p=vWater;vec2 uv=p/30.+vec2(t*.012,t*.019);
    vec2 uv2=mat2(.8,-.6,.6,.8)*p/15.+vec2(-t*.012,t*.008);
    vec3 n1=texture2D(normalTex,uv).rgb*2.-1.;
    vec3 n2=uQuality>0.5?texture2D(normalTex,uv2).rgb*2.-1.:n1;
    vec2 slope=(n1.xy*.72+n2.xy*.28)*mix(.53,1.05,vSea)*(1.+uRain*.40);
    if(uQuality>2.5)slope+=(texture2D(normalTex,uv2*2.9+vec2(.02*t,-.04*t)).xy-.5)*.11;
    float cs=cos(uHeading),sn=sin(uHeading);
    mat2 toLocal=mat2(cs,-sn,sn,cs);
    vec2 tilt=toLocal*slope;
    vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
    vec3 v=normalize(cameraPosition-vPosition);
    float facing=clamp(dot(n,v),0.,1.);
    float fresnel=.045+.95*pow(1.-facing,3.4);
    vec3 r=reflect(-v,n);
    float ry=clamp(r.y,0.,1.);
    vec3 sky=mix(vec3(.78,.88,.86),vec3(.04,.36,.70),pow(ry,.45));
    sky=mix(sky,mix(vec3(.096,.17,.28),vec3(.012,.029,.08),pow(ry,.5)),uNight);
    sky=mix(sky,mix(vec3(.47,.56,.58),vec3(.18,.24,.31),ry),uRain);
    sky=mix(sky,mix(vec3(.72,.34,.18),vec3(.20,.20,.43),ry),uDusk*.8);sky=mix(sky,vec3(.47,.68,.76),uSnow*.7);sky=mix(sky,vec3(.68,.46,.28),uDust);
    vec2 refUV=(r.xz*toLocal)/max(.20,r.y+.15)*.37+vec2(t*.0013,0.)+uOrigin*.00068;
    vec4 cl=texture2D(clouds,refUV);
    vec3 cloudColor=mix(cl.rgb*1.12,vec3(.12,.17,.25),uNight);
    cloudColor=mix(cloudColor,vec3(.40,.47,.49),uRain);
    sky=mix(sky,cloudColor,cl.a*.77*smoothstep(-.1,.12,r.y));
    vec3 base=texture2D(dayTex,uv).rgb;
    if(uNight>.002)base=mix(base,texture2D(nightTex,uv).rgb,uNight);
    if(uRain>.002)base=mix(base,texture2D(rainTex,uv).rgb,uRain);
    if(uDusk>.002)base=mix(base,texture2D(duskTex,uv).rgb,uDusk*.35); // keep sea blue under sunset sky
    if(uSnow>.002)base=mix(base,texture2D(snowTex,uv).rgb,uSnow);if(uDust>.002)base=mix(base,texture2D(dustTex,uv).rgb,uDust);
    base=mix(base,base*.57+vec3(.012,.04,.07),vSea*.22);
    base=mix(base,vec3(.015,.20,.33),.42*(1.-uNight)); // deep blue stays at dusk
    // Turquoise shallow water and darker shadows under the valley banks.
    float edge=abs(vEdge);
    base=mix(base,mix(vec3(.08,.38,.32),vec3(.015,.085,.12),uNight),pow(edge,9.)*.60*(1.-uRain*.45));
    float hillReflection=pow(edge,3.2)*smoothstep(.0,.30,facing)*(1.-vSea*.9);
    sky=mix(sky,mix(vec3(.055,.20,.14),vec3(.014,.045,.055),uNight),hillReflection*.53);
    if(uReflection>.5){
     vec4 coord=uMirrorMatrix*vec4(vPosition,1.);
     vec2 st=coord.xy/coord.w*.5+.5+tilt*.035;
     vec3 mirrored=texture2D(uMirror,clamp(st,.002,.998)).rgb;
     sky=mix(sky,mirrored,.83);fresnel=max(fresnel,.20+edge*.13);
    }
    float shade=smoothstep(.33,.75,noise((p-vec2(t*1.04,t*.26))*.014));
    vec3 water=mix(base*(1.-shade*.17),sky,fresnel);
    // Specular highlights follow the real wave normals, with point-like sun glitter.
    vec3 light=normalize(vec3(-.25,mix(.39,.11,uDusk),-.9));
    light.xz=toLocal*light.xz;
    vec3 h=normalize(light+v);
    float spec=pow(max(0.,dot(n,h)),64.);
    float flash=pow(max(0.,dot(n,h)),280.);
    vec3 lum=mix(vec3(1.,.96,.80),vec3(.55,.76,1.),uNight);
    lum=mix(lum,vec3(1.,.54,.22),uDusk);water+=lum*(spec*.56+flash*(2.1-1.55*uDusk))*(1.-uRain*.88); // less dusk flash: no neon checker water
    // Subsurface turquoise scatter through backlit sunlit wave crests.
    float sss=pow(clamp(dot(v,-light),0.,1.),3.5)*clamp(.35+length(slope)*1.4,0.,1.)*(1.-uNight*.9)*(1.-uRain*.75);
    vec3 sssCol=mix(vec3(.04,.46,.42),vec3(.32,.56,.34),uDusk*.6);
    water+=sssCol*sss*(.22+.16*vSea);
    // Iridescent fresnel rim at grazing angles, strongest at dusk (Feather).
    vec3 irid=.5+.5*cos(6.2831*(fresnel*1.8+vec3(0.,.33,.67)));
    water+=irid*pow(1.-facing,3.)*(.05+.16*uDusk)*(1.-uRain*.6)*(1.-uNight*.5);
    // Breakable white water at rock edges and individual ocean crests.
    float micro=noise(p*vec2(2.4,4.)+vec2(t*.22,t*.35));
    float shore=smoothstep(.944,.999,edge+.009*sin(p.y*1.9+t*1.65))*smoothstep(.23,.72,micro);
    if(uQuality>1.5){float strand=sin((edge-.946)*190.+t*1.2+noise(p*.23)*5.);shore+=smoothstep(.86,.95,edge)*(1.-smoothstep(.96,.995,edge))*smoothstep(.7,.97,strand)*.28;}
    float crest=smoothstep(.55,.88,length(slope))*smoothstep(.42,.78,micro)*(.08+vSea*.30);
    vec3 foam=mix(vec3(.80,.95,.89),vec3(.20,.35,.52),uNight);
    water=mix(water,foam,clamp(shore*.85+crest,0.,.85));
    // Short, dispersed rain impact rings on the water.
    vec2 cell=floor(p*1.5),local=fract(p*1.5)-.5;float age=fract(t*.9+hash(cell));
    float ring=(1.-smoothstep(.018,.04,abs(length(local)-age*.45)))*(1.-age)*uRain;
    water+=ring*.09;
    float depth=length(cameraPosition-vPosition);
    float fog=1.-exp(-pow(depth*uMist*(.006+uRain*.005),2.));
    gl_FragColor=vec4(mix(water,fogColor,clamp(fog,0.,.97)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 material.userData.textureHigh=false;return material;
}
