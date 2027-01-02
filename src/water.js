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
  uniforms:{uSunDir:{value:new THREE.Vector3(-.52,.34,-.78)},uSunColor:{value:new THREE.Color(1,.82,.58)},uHorizon:{value:new THREE.Color(.96,.78,.58)},uZenith:{value:new THREE.Color(.16,.36,.58)},uMist:{value:1},uOrigin:{value:new THREE.Vector2()},uHeading:{value:0},uQuality:{value:3},uReflection:{value:0},uMirrorMatrix:{value:new THREE.Matrix4()},uMirror:{value:null},uTime:{value:0},uNight:{value:0},uRain:{value:0},uDusk:{value:0},uSnow:{value:0},uDust:{value:0},fogColor:{value:new THREE.Color(0xb3d6c6)},...Object.fromEntries(Object.entries(textureFiles).map(([key,name])=>[key,{value:tex(assetPath(name,false),key==='normalTex')}]))},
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
   uniform float uMist,uTime,uNight,uRain,uDusk,uSnow,uDust;uniform vec3 fogColor,uSunDir,uSunColor,uHorizon,uZenith;
   uniform vec2 uOrigin;uniform float uHeading,uReflection,uQuality;uniform mat4 uMirrorMatrix;uniform sampler2D uMirror;
   uniform sampler2D normalTex,dayTex,nightTex,rainTex,clouds,duskTex,snowTex,dustTex;
   varying vec3 vBase;varying vec2 vWater;varying vec3 vPosition;varying float vEdge,vSea;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
   void main(){
    float t=uTime;
    vec2 p=vWater;vec2 uv=p/46.+vec2(t*.008,t*.013);
    float distanceToEye=length(cameraPosition-vPosition);
    float detailFade=1.-smoothstep(100.,310.,distanceToEye);
    float windBand=0.5+0.5*sin(p.x*.045+p.y*.038+t*.29);
    vec2 uv2=mat2(.8,-.6,.6,.8)*p/23.+vec2(-t*.009,t*.006);
    vec3 n1=texture2D(normalTex,uv).rgb*2.-1.;
    vec3 n2=uQuality>0.5?texture2D(normalTex,uv2).rgb*2.-1.:n1;
    // Cross-direction swells with finer ripples fading at distance.
    vec2 dominant=n1.xy*.68+n2.xy*.32;
    vec2 swell=vec2(sin(p.x*.19+p.y*.095+t*.72),sin(p.y*.135-p.x*.06+t*.49));
    vec2 slope=(dominant*(.58+.42*detailFade)+swell*.12)*mix(.23,.45,vSea)*(1.+uRain*.40);
    if(uQuality>2.5)slope+=(texture2D(normalTex,uv2*2.9+vec2(.02*t,-.04*t)).xy-.5)*.12*detailFade;
    float cs=cos(uHeading),sn=sin(uHeading);
    mat2 toLocal=mat2(cs,-sn,sn,cs);
    vec2 tilt=toLocal*slope;
    vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
    vec3 v=normalize(cameraPosition-vPosition);
    float facing=clamp(dot(n,v),0.,1.);
    float fresnel=.025+.65*pow(1.-facing,4.0);
    vec3 r=reflect(-v,n);
    float ry=clamp(r.y,0.,1.);
    vec3 sunAz=vec3(uSunDir.x,0.,uSunDir.z)/max(length(uSunDir.xz),.001);
    float towardSun=pow(max(0.,dot(vec3(r.x,0.,r.z)/max(length(r.xz),.001),sunAz)),2.5);
    vec3 sky=mix(uZenith*.52,uHorizon*.85,pow(1.-ry,3.)*(.18+.82*towardSun));
    vec2 refUV=(r.xz*toLocal)/max(.20,r.y+.15)*.37+vec2(t*.0013,0.)+uOrigin*.00068;
    vec4 cl=texture2D(clouds,refUV);
    vec3 cloudColor=mix(uHorizon*1.02,uZenith*1.25,clamp(1.-cl.r,0.,1.));
    sky=mix(sky,cloudColor,cl.a*.45*smoothstep(-.1,.12,r.y));
    vec3 base=texture2D(dayTex,uv).rgb;
    if(uNight>.002)base=mix(base,texture2D(nightTex,uv).rgb,uNight);
    if(uRain>.002)base=mix(base,texture2D(rainTex,uv).rgb,uRain);
    if(uDusk>.002)base=mix(base,texture2D(duskTex,uv).rgb,uDusk*.35); // keep sea blue under sunset sky
    if(uSnow>.002)base=mix(base,texture2D(snowTex,uv).rgb,uSnow);if(uDust>.002)base=mix(base,texture2D(dustTex,uv).rgb,uDust);
    base=mix(base,base*.57+vec3(.012,.04,.07),vSea*.22);
    base=mix(base,mix(vec3(.008,.075,.105),vec3(.003,.025,.06),uNight),.82); // deep water, texture only breaks it up
    // Turquoise shallow water and darker shadows under the valley banks.
    float edge=abs(vEdge);
    base=mix(base,mix(vec3(.075,.27,.20),vec3(.015,.085,.12),uNight),pow(edge,6.)*.73*(1.-uRain*.45));
    float hillReflection=pow(edge,3.2)*smoothstep(.0,.30,facing)*(1.-vSea*.9);
    sky=mix(sky,mix(vec3(.055,.20,.14),vec3(.014,.045,.055),uNight),hillReflection*.53);
    if(uReflection>.5){
     vec4 coord=uMirrorMatrix*vec4(vPosition,1.);
     if(coord.w>.0001){
      vec2 st=coord.xy/coord.w*.5+.5+tilt*.025;
      vec2 rim=min(st,1.-st);
      float valid=smoothstep(.002,.055,min(rim.x,rim.y));
      vec3 mirrored=texture2D(uMirror,clamp(st,.002,.998)).rgb;
      sky=mix(sky,mirrored,valid*(.63-.15*windBand));
      fresnel=max(fresnel,valid*(.17+edge*.13));
     }
    }
    float shade=smoothstep(.33,.75,noise((p-vec2(t*1.04,t*.26))*.014));
    vec3 water=mix(base*(1.-shade*.17),sky,fresnel);
    // Specular highlights follow the real wave normals, with point-like sun glitter.
    vec3 light=normalize(uSunDir);light.xz=toLocal*light.xz;light=normalize(light);
    vec3 halfVector=light+v;vec3 h=halfVector/max(length(halfVector),.001);
    float ndh=max(0.,dot(n,h));
    // Vary micro-roughness across wind bands/near the banks.
    float rough=mix(.11,.31,clamp(.24+.45*windBand+.25*uRain+.16*edge,0.,1.));
    float spec=pow(ndh,mix(230.,52.,rough/.32));
    float sparkle=pow(ndh,mix(430.,140.,rough/.32))*(.48+.85*noise(p*3.1+vec2(t*.7,-t*.5)))*detailFade;
    float path=pow(max(0.,dot(v.xz/max(length(v.xz),.001),-light.xz/max(length(light.xz),.001))),3.);
    vec3 lum=uSunColor;
    water+=lum*(spec*(.30+.68*path)+sparkle*(1.15+1.85*path))*(1.-uRain*.88)*(1.-uNight*.55);
    // Subsurface turquoise scatter through backlit sunlit wave crests.
    float sss=pow(clamp(dot(v,-light),0.,1.),3.5)*clamp(.35+length(slope)*1.4,0.,1.)*(1.-uNight*.9)*(1.-uRain*.75);
    vec3 sssCol=mix(vec3(.04,.46,.42),vec3(.32,.56,.34),uDusk*.6);
    water+=sssCol*sss*(.22+.16*vSea);
    // Breakable white water at rock edges and individual ocean crests.
    float micro=noise(p*vec2(2.4,4.)+vec2(t*.22,t*.35));
    float shore=smoothstep(.944,.999,edge+.009*sin(p.y*1.9+t*1.65))*smoothstep(.23,.72,micro);
    if(uQuality>1.5){float strand=sin((edge-.946)*190.+t*1.2+noise(p*.23)*5.);shore+=smoothstep(.86,.95,edge)*(1.-smoothstep(.96,.995,edge))*smoothstep(.7,.97,strand)*.28;}
    float crest=smoothstep(.62,.95,length(slope))*smoothstep(.5,.85,micro)*(.04+vSea*.16);
    vec3 foam=mix(vec3(.80,.95,.89),vec3(.20,.35,.52),uNight);
    water=mix(water,foam,clamp(shore*.85+crest,0.,.85));
    // Short, dispersed rain impact rings on the water.
    vec2 cell=floor(p*1.5),local=fract(p*1.5)-.5;float age=fract(t*.9+hash(cell));
    float ring=(1.-smoothstep(.018,.04,abs(length(local)-age*.45)))*(1.-age)*uRain;
    water+=ring*.09;
    float depth=distanceToEye;
    float fog=1.-exp(-pow(depth*uMist*(.0032+uRain*.004),2.));
    gl_FragColor=vec4(mix(water,fogColor,clamp(fog,0.,.97)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 material.userData.textureHigh=false;return material;
}
