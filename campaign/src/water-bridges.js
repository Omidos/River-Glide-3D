import * as THREE from './vendor/three.module.min.js';

// A self-contained, original canyon scenery module. Coordinates in the course
// increase forward (+distance mapped to -world Z). No outside textures/network.
const Z0 = -100, Z1 = 2600;
const DEFAULT_BRIDGES = [140, 470, 840, 1220, 1700, 2160];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const frac = x => x - Math.floor(x);
const seeded = n => frac(Math.sin(n * 127.1 + 31.7) * 43758.5453);
const toVector = value => value?.isVector3 ? value.clone() : Array.isArray(value) ? new THREE.Vector3(...value) : new THREE.Vector3(-0.49, .48, -.73);
const toColor = (value, fallback) => value?.isColor ? value.clone() : new THREE.Color(value ?? fallback);

function riverGeometry(landscape, low) {
  const n = Math.ceil((Z1 - Z0) / (low ? 5 : 3.75));
  const cross = low ? 12 : 20;
  const ncols = cross + 1, total = (n + 1) * ncols;
  const positions = new Float32Array(total * 3);
  const edges = new Float32Array(total);
  const indices = new Uint16Array(n * cross * 6);
  let off = 0;
  for (let j = 0; j <= n; ++j) {
    const z = Z0 + (Z1 - Z0) * j / n;
    const c = landscape.center(z), w = landscape.halfWidth(z);
    for (let i = 0; i <= cross; ++i) {
      const a = i / cross * 2 - 1;
      const k = j * ncols + i;
      positions[3*k] = c + a * (w + 1.8);
      positions[3*k+1] = .045;
      positions[3*k+2] = -z;
      // Signed proximity to the banks, providing soft surfacing without UV seams.
      edges[k] = a * (w + 1.8) / Math.max(1, w);
      if (j < n && i < cross) {
        indices[off++]=k; indices[off++]=k+1; indices[off++]=k+ncols+1;
        indices[off++]=k; indices[off++]=k+ncols+1; indices[off++]=k+ncols;
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edges, 1));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

// Tileable, multi-frequency random height fields made once on the CPU. Sampling
// three independently advected/rotated layers is much cheaper than many
// per-pixel sine/hash evaluations and avoids coherent diagonal wave stripes.
function rippleTexture(){
  const size=256,n=size*size, h=new Float32Array(n);
  const bands=[{g:5,a:.40},{g:13,a:.28},{g:31,a:.19},{g:61,a:.10},{g:103,a:.035}];
  for(const band of bands){
    const {g,a}=band,tiles=new Float32Array(g*g);
    for(let i=0;i<tiles.length;i++)tiles[i]=seeded(i*13.9+g*171.1);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const xx=x*g/size,yy=y*g/size,X=Math.floor(xx),Y=Math.floor(yy);
      let u=xx-X,v=yy-Y;u=u*u*u*(10+u*(-15+6*u));v=v*v*v*(10+v*(-15+6*v));
      const i=Y*g+X, j=Y*g+(X+1)%g, k=((Y+1)%g)*g+X,l=((Y+1)%g)*g+(X+1)%g;
      h[y*size+x]+=a*((tiles[i]*(1-u)+tiles[j]*u)*(1-v)+(tiles[k]*(1-u)+tiles[l]*u)*v);
    }
  }
  const pixels=new Uint8Array(4*n);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x, dx=h[y*size+(x+1)%size]-h[y*size+(x+size-1)%size], dz=h[((y+1)%size)*size+x]-h[((y+size-1)%size)*size+x];
    pixels[4*i]=Math.round(255*clamp(.5+dx*3.5,0,1));
    pixels[4*i+1]=Math.round(255*clamp(.5+dz*3.5,0,1));
    pixels[4*i+2]=Math.round(255*clamp((h[i]-.16)*1.5,0,1));pixels[4*i+3]=255;
  }
  const texture=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.needsUpdate=true;
  return texture;
}

function waterMaterial(scene, opts, low) {
  const sun = toVector(opts.sunDirection).normalize();
  const color = toColor(opts.sunColor, 0xffe6bf);
  const fog = toColor(opts.fogColor ?? scene.fog?.color, 0xb7c7cf);
  const uniforms = {
    uTime: {value: 0}, uSun: {value: sun}, uSunColor: {value: color},
    uFogColor: {value: fog}, uFogDensity: {value: opts.fogDensity ?? scene.fog?.density ?? .00115},
    uDetail: {value: low ? 0 : 1}, uRipple: {value:rippleTexture()}
  };
  return new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute float aEdge;
      uniform float uTime;
      varying vec3 vWorld;
      varying float vEdge;
      void main() {
        vec3 p = position;
        // Tiny geometric movement: the finer ripples are analytic normals.
        float shore=1.0-smoothstep(.70,1.0,abs(aEdge));
        p.y += shore*(.046*sin(p.z*.42+uTime*1.48)+.018*sin(p.x*1.06-p.z*.70+uTime*1.97));
        vec4 wp=modelMatrix*vec4(p,1.0);
        vWorld=wp.xyz; vEdge=aEdge;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }
    `,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime,uFogDensity,uDetail;
      uniform vec3 uSun,uSunColor,uFogColor;
      uniform sampler2D uRipple;
      varying vec3 vWorld;
      varying float vEdge;
      void main(){
        vec2 p=vWorld.xz;
        float t=uTime;
        float e=clamp(abs(vEdge),0.0,1.0);
        // Two larger swells at unrelated angles and unequal time scales.
        // Stretch the fields gently in the direction of the current; a third
        // fine ripple layer breaks up highlights and shifts with the flow.
        vec3 a=texture2D(uRipple,p*vec2(.030,.017)+vec2(.013*t,.021*t)).rgb;
        vec2 warp=(a.xy-.5)*.24;
        vec3 b=texture2D(uRipple,mat2(.91,-.41,.41,.91)*p*vec2(.077,.046)+warp+vec2(-.017*t,.034*t)+vec2(.31,.77)).rgb;
        vec2 slope=(a.xy-.5)*1.18+vec2(b.x-.5,b.y-.5)*.78;
        vec3 c=b;
        if(uDetail>.5){
          c=texture2D(uRipple,mat2(.49,.87,-.87,.49)*p*vec2(.167,.119)-warp*.6+vec2(.032*t,-.041*t)+vec2(.72,.18)).rgb;
          slope+=(c.xy-.5)*.42;
        }
        // A calm deep main channel, and mild disturbance at cliff's edge.
        float basinShade=.73+.27*a.b;
        slope*=basinShade;
        vec3 n=normalize(vec3(-slope.x,1.0,-slope.y));
        vec3 viewDir=normalize(cameraPosition-vWorld);
        float facing=max(0.0,dot(n,viewDir));
        float fres=.023+.43*pow(1.0-facing,4.1);
        vec3 ref=reflect(-viewDir,n);
        float skyY=clamp(ref.y,0.0,1.0);
        // Faint distorted sky in the stream, and dark ochre/forest reflection
        // along either side. Its depth varies with the river bend and ripples.
        vec3 sky=mix(vec3(.32,.43,.48),vec3(.055,.15,.25),pow(skyY,.52));
        float backShadow=.20+.22*a.b;
        float reflectedWall=clamp(pow(e,1.55)*(.54+.29*a.b)+backShadow*max(0.,abs(ref.x)-.25),0.,.9);
        vec3 wall=mix(vec3(.035,.050,.035),vec3(.115,.082,.043),b.b);
        sky=mix(sky,wall,reflectedWall);
        float mottling=mix(a.b,b.b,.22);
        vec3 deep=mix(vec3(.003,.032,.054),vec3(.009,.077,.089),mottling);
        vec3 shallow=mix(vec3(.013,.072,.062),vec3(.042,.109,.083),mottling);
        vec3 base=mix(deep,shallow,smoothstep(.55,.98,e));
        float bankShade=pow(e,2.1)*(.46+.22*a.b);
        base*=1.0-bankShade;
        vec3 water=mix(base,sky,fres);
        // Specular glitter is local rather than an all-over white pattern.
        vec3 sun=normalize(uSun);
        vec3 h=normalize(sun+viewDir);
        float ndh=max(0.0,dot(n,h));
        float shine=pow(ndh,68.0)*.35+pow(ndh,230.0)*1.8;
        float sunPath=pow(max(0.0,dot(normalize(viewDir.xz),normalize(-sun.xz))),3.5);
        float sparkle=smoothstep(.23,.66,c.b)*(.55+.6*b.b);
        water+=uSunColor*shine*(.4+.85*sunPath)*sparkle*(1.0-.65*bankShade);
        // Broken foam fragments taper slowly into the water rather than
        // extending a perfectly uniform white strip along the whole shore.
        float stream=mix(b.b,c.b,.42);
        float edgeWave=.032*(a.b-.5)+.018*(b.b-.5);
        float foam=smoothstep(.89,.995,e+edgeWave)*smoothstep(.40,.73,stream);
        float lacy=smoothstep(.78,.93,e)*(1.0-smoothstep(.925,.99,e))*smoothstep(.54,.78,c.b)*.26;
        float crossFoam=smoothstep(.23,.43,length(slope))*smoothstep(.61,.79,c.b)*.035;
        water=mix(water,vec3(.58,.69,.65),min(.68,.46*foam+lacy+crossFoam));
        // Same exponential-distance colour as the surrounding canyon atmosphere.
        float dist=length(cameraPosition-vWorld);
        float haze=clamp(1.0-exp(-pow(dist*uFogDensity,2.0)),0.0,.95);
        gl_FragColor=vec4(mix(water,uFogColor,haze),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

// Emit one continuous rectangular cross-section arch ribbon. The arch is
// deliberately built rather than textured, giving it a visible silhouette and
// readable shadow when approached from the river.
function addArch(dst, cx, z, radius, springLeft, springRight, crown, depth, width, materialColor, low, seed) {
  const n=low ? 24 : 38, start=dst.p.length/3;
  const c0=new THREE.Color(materialColor);
  for(let i=0;i<=n;++i){
    const t=-1+2*i/n, x=cx+radius*t;
    const spring=springLeft+(springRight-springLeft)*(t+1)/2;
    const arch=crown-(crown-spring)*(t*t);
    // Slightly wider masonry at the springing points.
    const thickness=3.0+.55*Math.pow(Math.abs(t),2);
    for(const dy of [-thickness*.5,thickness*.5]) for(const dz of [-depth*.5,depth*.5]){
      dst.p.push(x,arch+dy,-z+dz);
      const v=.88+.16*seeded(seed+i*.71+dy+dz);
      dst.c.push(c0.r*v,c0.g*v,c0.b*v);
    }
    if(i===n) continue;
    const a=start+i*4,b=a+4;
    // cross section: 0 bottom/front, 1 bottom/back, 2 top/front, 3 top/back.
    dst.i.push(a,a+1,b+1,a,b+1,b);          // underside
    dst.i.push(a+2,b+2,b+3,a+2,b+3,a+3);    // upper surface
    dst.i.push(a,b,b+2,a,b+2,a+2);          // front face
    dst.i.push(a+1,a+3,b+3,a+1,b+3,b+1);    // back face
  }
  const a=start,b=start+n*4;
  dst.i.push(a,a+2,a+3,a,a+3,a+1,b,b+1,b+3,b,b+3,b+2);
}

// World-space masonry detail shared by instanced piers/decks and arch ribs.
// A few analytic cells and value noises provide joints, worn stone grain and
// water/dirt streaks without loading a texture or issuing per-block meshes.
function masonryMaterial(vertexColors){
  const mat=new THREE.MeshStandardMaterial({vertexColors,roughness:.92,metalness:.012,side:vertexColors?THREE.DoubleSide:THREE.FrontSide});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vMasonry;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 masonryPos=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        masonryPos=instanceMatrix*masonryPos;
      #endif
      vMasonry=(modelMatrix*masonryPos).xyz;
      #include <project_vertex>`);
    shader.fragmentShader=`varying vec3 vMasonry;
      float stoneHash(vec2 q){return fract(sin(dot(q,vec2(128.31,311.88)))*43758.55);}
      float stoneNoise(vec2 q){
        vec2 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f);
        return mix(mix(stoneHash(i),stoneHash(i+vec2(1.,0.)),f.x),mix(stoneHash(i+vec2(0.,1.)),stoneHash(i+1.),f.x),f.y);
      }\n`+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 rawN=normalize(cross(dFdx(vMasonry),dFdy(vMasonry))+vec3(1.e-8));
      vec2 mUV=abs(rawN.y)>.68?vMasonry.xz:vec2(abs(rawN.x)>abs(rawN.z)?vMasonry.z:vMasonry.x,vMasonry.y);
      vec2 cellUV=mUV/vec2(2.42,1.35);
      float row=floor(cellUV.y);
      cellUV.x+=mod(row,2.0)*.50+(stoneHash(vec2(row,21.14))-.5)*.17;
      vec2 cell=floor(cellUV), f=fract(cellUV);
      float edge=min(min(f.x,1.0-f.x),min(f.y,1.0-f.y));
      float mottled=stoneNoise(mUV*2.12+vec2(5.3,1.7));
      float grain=stoneNoise(mUV*9.34);
      float jagged=edge+.015*(mottled-.5);
      float aa=max(.009,min(.055,fwidth(edge)*.70));
      float grout=1.0-smoothstep(.011-aa,.024+aa,jagged);
      float bevel=smoothstep(.020,.041,jagged)*(1.0-smoothstep(.05,.095,jagged));
      float block=stoneHash(cell+vec2(9.71,23.54));
      float leach=stoneNoise(mUV*vec2(.72,.15)+vec2(22.7,1.8));
      vec3 tone=vec3(.87+.22*block,.87+.19*block,.84+.19*block);
      tone*=.88+.23*mottled+.065*grain;
      tone*=.87+.16*leach;
      tone*=1.0-.12*bevel;
      diffuseColor.rgb*=mix(tone,vec3(.60,.54,.48),grout*.69);
      `);
  };
  mat.customProgramCacheKey=()=>vertexColors?'canyon-stone-arch-v2':'canyon-stone-instanced-v2';
  return mat;
}

function bridges(scene, landscape, opts, low) {
  const deckParts=[], trimParts=[], archData={p:[],c:[],i:[]};
  const list=opts.bridgePositions ?? DEFAULT_BRIDGES;
  const add=(arr,x,y,z,sx,sy,sz,color)=>{
    if([x,y,z,sx,sy,sz].every(Number.isFinite)&&sx>0&&sy>0&&sz>0) arr.push({x,y,z,sx,sy,sz,color});
  };
  const archAt=[];
  for(let k=0;k<list.length;k++){
    const z=list[k];
    if(z<Z0+20||z>Z1-20)continue;
    const c=landscape.center(z), half=landscape.halfWidth(z);
    if(!Number.isFinite(c+half)||half<5)continue;
    const deckY=32+Math.min(7,half*.12)+((k%3)-1)*1.3;
    const span=half*.96;
    // Extend abutments until the actual canyon side reaches the bridge deck.
    const findSide=sign=>{
      let q=half+4;
      for(;q<half+45;q+=2.2){if(landscape.ground(c+q*sign,z)>deckY-2)break;}
      return q+2.0;
    };
    const left=findSide(-1),right=findSide(1),deckX=c+(right-left)*.5, length=left+right, depth=8.6;
    const springL=clamp(landscape.ground(c-span,z)+1,1.8,deckY-12);
    const springR=clamp(landscape.ground(c+span,z)+1,1.8,deckY-12);
    const crown=deckY-6.5;
    const pale=k%2===0?0xb5a084:0xa99a83;
    const gray=k%2===0?0xa2937c:0x948675;
    // Twin arch ribs with columns carrying the deck, all sharing a small
    // material set. No independent draw call per pier/railing segment.
    for(const side of [-1,1]){
      const ribZ=z+side*2.45;
      addArch(archData,c,ribZ,span,springL,springR,crown,1.65,span,pale,low,71*k+side*14);
      for(let j=0;j<7;j++){
        const t=-.83+j*(1.66/6), x=c+span*t;
        const spring=springL+(springR-springL)*(t+1)/2;
        const yy=crown-(crown-spring)*t*t+1.5;
        const height=deckY-1.6-yy;
        if(height>.15){
          add(deckParts,x,yy+height*.5,ribZ,1.46,height,1.66,pale);
          if(height>2.9){
            add(deckParts,x,yy+.20,ribZ,1.84,.40,1.95,gray);
            add(deckParts,x,deckY-1.78,ribZ,1.90,.34,2.0,pale);
          }
        }
      }
      // Stone springing blocks at each end of the main arch.
      for(const s of [-1,1]){
        const yy=s<0?springL:springR;
        const p=landscape.ground(c+s*span,z);
        add(deckParts,c+s*span,Math.max(-1,p)+(yy-Math.max(-1,p))*.5,ribZ,4.2,Math.max(1.5,yy-Math.max(-1,p)+2),4.4,gray);
      }
      // Deck parapet / long railing, stone ledge and vertical stanchions.
      add(trimParts,deckX,deckY+.54,z+side*(depth/2-.22),length,.44,.40,0x64645b);
      add(trimParts,deckX,deckY+1.42,z+side*(depth/2-.22),length,.16,.17,0x777a72);
      const spacing=low?5.0:3.3;
      for(let x=c-left+.9;x<c+right-.55;x+=spacing)add(trimParts,x,deckY+.94,z+side*(depth/2-.22),.15,1.18,.16,0x6a6d64);
    }
    add(deckParts,deckX,deckY-1.5,z,length,2.2,depth,pale);
    add(deckParts,deckX,deckY-.25,z,length,.36,depth-.8,0x65645f);
    // Bridge deck lip (small ledges give useful scale and shadow).
    for(const s of [-1,1])add(deckParts,deckX,deckY-.71,z+s*(depth/2+.03),length,.52,.52,0xc0ad94);
    add(trimParts,deckX,deckY-.04,z,length,.035,.092,0xcdc0a3);
    for(const s of [-1,1]){
      const q=half+3.1, x=c+s*q;
      const g=landscape.ground(x,z), h=deckY-2-Math.max(-2,g);
      if(h>0){
        const bottom=Math.max(-2,g);
        add(deckParts,x,bottom+h*.5,z,4.35,h,depth-.55,gray);
        add(deckParts,x,bottom+.54,z,5.4,1.08,depth+.2,pale);
        add(deckParts,x,deckY-2.42,z,5.35,.86,depth+.05,pale);
        if(h>10)add(deckParts,x,bottom+1.6,z,4.76,.36,depth-.08,pale);
      }
    }
    archAt.push({z,deckY,clearanceAtCenter: crown-1.8});
  }
  const mat=masonryMaterial(false);
  const trimMat=new THREE.MeshStandardMaterial({roughness:.72,metalness:.06});
  const geom=new THREE.BoxGeometry(1,1,1), color=new THREE.Color(), dummy=new THREE.Object3D();
  const parts=(data,material)=>{
    if(data.length===0) return null;
    const mesh=new THREE.InstancedMesh(geom,material,data.length);
    data.forEach((v,i)=>{
      dummy.position.set(v.x,v.y,-v.z);dummy.scale.set(v.sx,v.sy,v.sz);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.set(v.color));
    });
    mesh.instanceMatrix.needsUpdate=true; mesh.instanceColor.needsUpdate=true;
    mesh.castShadow=!low;mesh.receiveShadow=true;scene.add(mesh);
    mesh.name='Canyon bridge instanced details';
    return mesh;
  };
  parts(deckParts,mat);parts(trimParts,trimMat);
  let archCount=0;
  if(archData.i.length){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(archData.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(archData.c,3));
    g.setIndex(archData.i);g.computeVertexNormals();g.computeBoundingSphere();
    const a=new THREE.Mesh(g,masonryMaterial(true));
    a.name='Canyon masonry arch ribs';a.castShadow=!low;a.receiveShadow=true;scene.add(a);
    archCount=archData.i.length/3;
  }
  return {count:archAt.length,clearance:archAt,instanceCount:deckParts.length+trimParts.length,triangles:(deckParts.length+trimParts.length)*12+archCount,drawCalls:(deckParts.length>0)+(trimParts.length>0)+(archCount>0)};
}

export function makeWaterBridges(scene,landscape,opts={}){
  const low=opts.quality==='low'||opts.quality===0||opts.quality===1||opts.low===true;
  const geo=riverGeometry(landscape,low), material=waterMaterial(scene,opts,low);
  const water=new THREE.Mesh(geo,material);water.name='Canyon animated river';scene.add(water);
  const b=bridges(scene,landscape,opts,low);
  return {update(timeSeconds){material.uniforms.uTime.value=Number.isFinite(timeSeconds)?timeSeconds:0;},
    stats:{waterTriangles:geo.index.count/3,bridgeTriangles:b.triangles,bridgeInstances:b.instanceCount,bridgeCount:b.count,
      bridgeClearance:b.clearance,drawCalls:1+b.drawCalls,totalTriangles:geo.index.count/3+b.triangles}};
}
