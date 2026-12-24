import * as THREE from "@@vendor/three.module.min.js@@";
function tex(path,normal=false){const t=new THREE.TextureLoader().load(path);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.colorSpace=normal?THREE.NoColorSpace:THREE.SRGBColorSpace;return t;}
export function createWaterMaterial(){
 return new THREE.ShaderMaterial({
  uniforms:{uMist:{value:1},uOrigin:{value:new THREE.Vector2()},uHeading:{value:0},uQuality:{value:3},uReflection:{value:0},uMirrorMatrix:{value:new THREE.Matrix4()},uMirror:{value:null},uTime:{value:0},uNight:{value:0},uRain:{value:0},uDusk:{value:0},uSnow:{value:0},uDust:{value:0},fogColor:{value:new THREE.Color(0xb3d6c6)},normalTex:{value:tex(globalThis.rgAssets['./textures/water-normal.png'],true)},dayTex:{value:tex(globalThis.rgAssets['./textures/water-day.webp'])},nightTex:{value:tex(globalThis.rgAssets['./textures/water-night.webp'])},rainTex:{value:tex(globalThis.rgAssets['./textures/water-rain.webp'])},clouds:{value:tex(globalThis.rgAssets['./textures/clouds.webp'])},duskTex:{value:tex(globalThis.rgAssets['./textures/water-dusk.webp'])},snowTex:{value:tex(globalThis.rgAssets['./textures/water-snow.webp'])},dustTex:{value:tex(globalThis.rgAssets['./textures/water-dust.webp'])}},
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
    vec3 n2=texture2D(normalTex,uv2).rgb*2.-1.;
    vec2 slope=(n1.xy*.72+n2.xy*.28)*mix(.53,1.05,vSea)*(1.+uRain*.40);
    if(uQuality>2.5)slope+=(texture2D(normalTex,uv2*2.9+vec2(.02*t,-.04*t)).xy-.5)*.11;
    float cs=cos(uHeading),sn=sin(uHeading);
    mat2 toLocal=mat2(cs,-sn,sn,cs);
    vec2 tilt=toLocal*slope;
    vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
    vec3 v=normalize(cameraPosition-vPosition);
    float facing=clamp(dot(n,v),0.,1.);
    float fresnel=.035+.90*pow(1.-facing,3.8);
    vec3 r=reflect(-v,n);
    float ry=clamp(r.y,0.,1.);
    vec3 sky=mix(vec3(.66,.83,.85),vec3(.11,.47,.68),pow(ry,.5));
    sky=mix(sky,mix(vec3(.096,.17,.28),vec3(.012,.029,.08),pow(ry,.5)),uNight);
    sky=mix(sky,mix(vec3(.47,.56,.58),vec3(.18,.24,.31),ry),uRain);
    sky=mix(sky,mix(vec3(.86,.36,.15),vec3(.20,.20,.43),ry),uDusk);sky=mix(sky,vec3(.47,.68,.76),uSnow*.7);sky=mix(sky,vec3(.68,.46,.28),uDust);
    vec2 refUV=(r.xz*toLocal)/max(.20,r.y+.15)*.37+vec2(t*.0013,0.)+uOrigin*.00068;
    vec4 cl=texture2D(clouds,refUV);
    vec3 cloudColor=mix(cl.rgb*1.12,vec3(.12,.17,.25),uNight);
    cloudColor=mix(cloudColor,vec3(.40,.47,.49),uRain);
    sky=mix(sky,cloudColor,cl.a*.77*smoothstep(-.1,.12,r.y));
    vec3 base=texture2D(dayTex,uv).rgb;
    base=mix(base,texture2D(nightTex,uv).rgb,uNight);
    base=mix(base,texture2D(rainTex,uv).rgb,uRain);
    base=mix(base,texture2D(duskTex,uv).rgb,uDusk);base=mix(base,texture2D(snowTex,uv).rgb,uSnow);base=mix(base,texture2D(dustTex,uv).rgb,uDust);
    base=mix(base,base*.57+vec3(.012,.04,.07),vSea*.22);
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
    float spec=pow(max(0.,dot(n,h)),52.);
    float flash=pow(max(0.,dot(n,h)),240.);
    vec3 lum=mix(vec3(1.,.96,.79),vec3(.55,.75,1.),uNight);
    lum=mix(lum,vec3(1.,.51,.19),uDusk);water+=lum*(spec*.53+flash*3.35)*(1.-uRain*.88);
    // Breakable white water at rock edges and individual ocean crests.
    float micro=noise(p*vec2(2.4,4.)+vec2(t*.22,t*.35));
    float shore=smoothstep(.963,.998,edge+.004*sin(p.y*2.+t*1.8))*smoothstep(.29,.64,micro);
    float crest=smoothstep(.56,.82,length(slope))*smoothstep(.42,.78,micro)*(.2+vSea*.30);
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
}
