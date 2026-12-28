import * as THREE from "@@vendor/three.module.min.js@@";
// Film layer learned from HexGL / Afterlight / Spite / three.js examples:
// one fullscreen grade pass (vignette, split-toning, grain, edge chromatic
// aberration, cheap bright-pass bloom) + dust motes + fake volumetric sun
// glow. Built on Three core only (render target + quad), so it works with
// the vendored build and falls back to direct rendering on any failure.
// WebGPU/TSL note: ShaderMaterial/onBeforeCompile do not run on
// WebGPURenderer, so the whole game stays WebGL2 until materials are ported
// to TSL; this pass is the EffectComposer-style chain in miniature.
// Floor above zero on every tier: the grade must be visible even on Bas;
// the Governor's DRS absorbs the cost before effects switch off.
export const filmStrength=[.5,.72,.92,1.06,1.22];
export function createFilm(renderer){
 let target=null,failed=false;
 const scene=new THREE.Scene();
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={
  tDiffuse:{value:null},uTime:{value:0},uStrength:{value:0},
  uDusk:{value:0},uNight:{value:0},uCheap:{value:0},uTexel:{value:new THREE.Vector2(1/1280,1/720)}
 };
 const material=new THREE.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   uniform sampler2D tDiffuse;uniform float uTime,uStrength,uDusk,uNight,uCheap;uniform vec2 uTexel;
   varying vec2 vUv;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   vec3 bright(vec3 c){c=max(c,vec3(0.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(.72,1.15,l);}
   void main(){
    vec2 uv=vUv;vec2 d=uv-.5;float r2=dot(d,d);
    // Lens chromatic aberration grows toward the edges (HexGL/Afterlight).
    vec2 ca=d*r2*.008*uStrength;
    vec3 col=vec3(texture2D(tDiffuse,uv+ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-ca).b);
    // Cheap bloom: 8-tap bright blur, no extra render targets.
    vec3 bloom=vec3(0.);float wsum=0.;
    for(int i=0;i<8;i++){
     float a=float(i)*.785398;
     vec2 off=vec2(cos(a),sin(a))*uTexel*vec2(6.,6.);
     bloom+=bright(clamp(texture2D(tDiffuse,uv+off).rgb,0.,2.));wsum+=1.;
     if(uCheap<.5){bloom+=bright(clamp(texture2D(tDiffuse,uv+off*2.6).rgb,0.,2.))*.6;wsum+=.6;}
    }
    col+=bloom/wsum*(.38+.26*uDusk+.20*uNight)*uStrength;
    // Soft highlight rolloff prevents HDR sun/dusk values from overflowing into
    // negative red/green (which caused the neon green/blue sky blob on mobile).
    col=col/(1.+col*.42);
    col=clamp(col,0.,1.);
    // Split-toning: cool shadows, warm highlights; stronger at dusk.
    float lum=dot(col,vec3(.2126,.7152,.0722));
    vec3 shadowTint=mix(vec3(.92,1.02,1.08),vec3(.88,.96,1.12),uDusk);
    vec3 highTint=mix(vec3(1.06,1.0,.92),vec3(1.12,.94,.80),uDusk);
    col*=mix(vec3(1.),mix(shadowTint,highTint,smoothstep(.08,.85,lum)),uStrength);
    // Safe clamped S-curve for filmic contrast (never evaluates above 1.0!).
    vec3 sc=clamp(col,0.,1.);
    col=mix(col,sc*sc*(3.-2.*sc),.30*uStrength);
    // Saturation lift (clamped to keep sky & sun highlights clean).
    float lum2=dot(col,vec3(.2126,.7152,.0722));
    col=clamp(mix(vec3(lum2),col,1.+.10*uStrength),0.,1.);
    // Vignette.
    col*=1.-smoothstep(.24,1.02,r2*2.2)*.34*uStrength;
    // Animated grain, mostly in shadows (Afterlight bodycam feel, subtle).
    float grain=hash(uv*vec2(1920.,1080.)+fract(uTime)*371.)-.5;
    col+=grain*.015*uStrength*(1.-smoothstep(0.,.7,lum2));
    gl_FragColor=vec4(clamp(col,0.,1.),1.);
    #include <colorspace_fragment>
   }`
 });
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
 quad.frustumCulled=false;scene.add(quad);
 function ensure(quality){
  const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
  const samples=quality>=3?4:quality>=1?2:0;
  if(!target||target.width!==size.x||target.height!==size.y||target.samples!==samples){
   target?.dispose();
   target=new THREE.WebGLRenderTarget(size.x,size.y,{samples,type:quality>=3?THREE.HalfFloatType:THREE.UnsignedByteType});
   uniforms.uTexel.value.set(1/size.x,1/size.y);
  }
  uniforms.tDiffuse.value=target.texture;
 }
 return {
  uniforms,
  render(scene3d,camera3d,strength,time,dusk,night,quality=3){
   if(failed||strength<=0){renderer.render(scene3d,camera3d);return;}
   try{
    ensure(quality);uniforms.uCheap.value=quality<=1?1:0;
    uniforms.uStrength.value=strength;uniforms.uTime.value=time;
    uniforms.uDusk.value=dusk;uniforms.uNight.value=night;
    renderer.setRenderTarget(target);renderer.render(scene3d,camera3d);
    renderer.setRenderTarget(null);renderer.render(scene,camera);
   }catch(e){failed=true;renderer.setRenderTarget(null);renderer.render(scene3d,camera3d);}
  }
 };
}
// Dust motes drifting in a box around the camera (Afterlight). One Points
// draw call; positions wrap in the vertex shader, zero CPU cost per frame.
export function createDust(count=420){
 const pos=new Float32Array(count*3),seed=new Float32Array(count);
 for(let i=0;i<count;i++){pos[i*3]=Math.random()*90;pos[i*3+1]=Math.random()*36;pos[i*3+2]=Math.random()*170;seed[i]=Math.random();}
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 geo.setAttribute('aSeed',new THREE.BufferAttribute(seed,1));
 const uniforms={uTime:{value:0},uAlpha:{value:0},uPixelRatio:{value:1}};
 const mat=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`
   attribute float aSeed;uniform float uTime,uPixelRatio;varying float vA;
   void main(){
    vec3 box=vec3(90.,36.,170.);
    vec3 p=position;
    p.x=mod(p.x+uTime*(.6+aSeed),box.x)-box.x*.5;
    p.y=mod(p.y+sin(uTime*.4+aSeed*40.)*1.4,box.y)-6.;
    p.z=mod(p.z+uTime*(2.+aSeed*3.),box.z)-box.z+18.;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float dist=-mv.z;
    vA=smoothstep(2.,14.,dist)*(1.-smoothstep(70.,150.,dist));
    gl_PointSize=(1.1+aSeed*2.2)*uPixelRatio*18./max(1.,dist);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform float uAlpha;varying float vA;
   void main(){
    float d=length(gl_PointCoord-.5);
    float a=smoothstep(.5,.05,d)*vA*uAlpha;
    gl_FragColor=vec4(vec3(1.,.93,.80),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const points=new THREE.Points(geo,mat);
 points.frustumCulled=false;points.renderOrder=5;
 return {points,uniforms};
}
// Fake volumetric sun glow: two additive sprites (halo + horizontal streak)
// placed far along the sun direction. Cheap, reads as light shafts at dusk.
export function createSunGlow(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');
 const grad=ctx.createRadialGradient(128,128,0,128,128,128);
 grad.addColorStop(0,'rgba(255,244,214,1)');
 grad.addColorStop(.18,'rgba(255,214,150,.55)');
 grad.addColorStop(.5,'rgba(255,170,90,.16)');
 grad.addColorStop(1,'rgba(255,150,70,0)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false}));
 halo.scale.set(190,190,1);halo.renderOrder=4;
 const streak=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false}));
 streak.scale.set(420,26,1);streak.renderOrder=4;
 const group=new THREE.Group();group.add(halo,streak);
 return {group,halo,streak};
}
// Iridescent fresnel rim (Feather) injected into a standard material.
export function addIridescence(material,uniforms,strength=.5){
 material.onBeforeCompile=shader=>{
  shader.uniforms.uIridTime=uniforms.uTime;
  shader.uniforms.uIridDusk=uniforms.uDusk;
  shader.fragmentShader='uniform float uIridTime,uIridDusk;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {
    vec3 viewDir=normalize(vViewPosition);
    float fres=pow(1.-abs(dot(normal,viewDir)),3.);
    vec3 irid=.5+.5*cos(6.2831*(fres*1.6+uIridTime*.02+vec3(0.,.33,.67)));
    totalEmissiveRadiance+=irid*fres*${strength.toFixed(2)}*(.35+.85*uIridDusk);
   }`);
 };
 material.customProgramCacheKey=()=>'iridescent-canopy-v1';
 return material;
}
// Speed streaks (Ski the Alps lesson): near-camera particles rushing past
// sell velocity more than FOV alone. One LineSegments draw call; positions
// wrap in the vertex shader, length/alpha scale with airspeed + boost.
// Direction (Omid 2026-12-28): the wind must come TOWARD the plane. The
// camera looks down -z with the plane ahead, so streaks spawn far ahead
// (z=-102) and stream toward/past the camera (+z). The old shader did the
// opposite, sending the wind away from the viewer in the
// same direction the plane flies, which killed the speed sensation.
export function createSpeedStreaks(count=150){
 const pos=new Float32Array(count*2*3),seed=new Float32Array(count*2),end=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  const a=Math.random()*Math.PI*2,r=3.5+Math.random()*16;
  const x=Math.cos(a)*r,y=Math.sin(a)*r*.55,z=Math.random()*120;
  for(let k=0;k<2;k++){const j=i*2+k;pos[j*3]=x;pos[j*3+1]=y;pos[j*3+2]=z;seed[j]=Math.random();end[j]=k;}
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 geo.setAttribute('aSeed',new THREE.BufferAttribute(seed,1));
 geo.setAttribute('aEnd',new THREE.BufferAttribute(end,1));
 const uniforms={uTime:{value:0},uSpeed:{value:0},uAlpha:{value:0}};
 const mat=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`
   attribute float aSeed,aEnd;uniform float uTime,uSpeed;varying float vA;
   void main(){
    vec3 p=position;
    float travel=mod(p.z+uTime*(26.+uSpeed*3.2)*(0.7+aSeed*0.6),120.);
    p.z=-102.+travel;
    p.z-=aEnd*(1.2+uSpeed*.16)*(0.6+aSeed);
    vA=(1.-aEnd*.85)*smoothstep(0.,14.,travel)*(1.-smoothstep(88.,120.,travel));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform float uAlpha;varying float vA;
   void main(){
    gl_FragColor=vec4(vec3(.88,.95,1.),vA*uAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const lines=new THREE.LineSegments(geo,mat);
 lines.frustumCulled=false;lines.renderOrder=6;
 return {lines,uniforms};
}
// Bird flock: one Points draw call, dark silhouettes with flapping wings
// drawn in the point sprite. Density/life for almost no cost; the draw
// range scales with the Governor tier.
export function createBirds(count=90){
 const pos=new Float32Array(count*3),seed=new Float32Array(count);
 for(let i=0;i<count;i++){pos[i*3]=(Math.random()-.5)*190;pos[i*3+1]=6+Math.random()*30;pos[i*3+2]=-Math.random()*230;seed[i]=Math.random();}
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 geo.setAttribute('aSeed',new THREE.BufferAttribute(seed,1));
 const uniforms={uTime:{value:0},uAlpha:{value:.8},uPixelRatio:{value:1}};
 const mat=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   attribute float aSeed;uniform float uTime,uPixelRatio;varying float vFlap,vFade;
   void main(){
    vec3 p=position;
    float speed=2.2+aSeed*2.4;
    p.x=mod(p.x+uTime*speed+95.,190.)-95.;
    p.y+=sin(uTime*(.7+aSeed)+aSeed*40.)*1.6;
    p.z+=sin(uTime*.23+aSeed*17.)*6.;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float dist=-mv.z;
    vFade=smoothstep(6.,26.,dist)*(1.-smoothstep(150.,230.,dist));
    vFlap=sin(uTime*(7.+aSeed*5.)+aSeed*60.);
    gl_PointSize=clamp((5.+aSeed*5.)*uPixelRatio*22./max(1.,dist),1.,17.);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform float uAlpha;varying float vFlap,vFade;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float wing=abs(q.x)*.9;
    float body=exp(-pow(q.x*7.,2.)-pow(q.y*10.,2.));
    float wings=exp(-pow((abs(q.y)+wing*(.35+.45*vFlap)) *9.,2.))*step(.06,abs(q.x));
    float a=clamp(body+wings,0.,1.)*vFade*uAlpha;
    if(a<.02)discard;
    gl_FragColor=vec4(vec3(.05,.07,.10),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const points=new THREE.Points(geo,mat);
 points.frustumCulled=false;points.renderOrder=3;
 return {points,uniforms,count};
}
