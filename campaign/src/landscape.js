// River Glide Canyon: original deterministic landscape; visual-only prototype.
// z is distance travelled along course; Three.js world z is negative.
import * as THREE from './vendor/three.module.min.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const fract=x=>x-Math.floor(x);
const rand=(x,z=0)=>fract(Math.sin(x*127.1+z*311.7+17.39)*43758.5453);
const noise=(x,z)=>{
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  return lerp(lerp(rand(ix,iz),rand(ix+1,iz),u),lerp(rand(ix,iz+1),rand(ix+1,iz+1),u),v)*2-1;
};
const fbm=(x,z)=>noise(x,z)*.56+noise(x*2.013+12.3,z*2.013+3.1)*.28+noise(x*4.18-2.8,z*4.18+13.8)*.16;
export function canyonCenter(z){ return 20*Math.sin(z*.0042)+12*Math.sin(z*.0083)+7*Math.sin(z*.0017+1.3); }
export function canyonHalfWidth(z){return 29+3.8*Math.sin(z*.008+.5)+2.5*Math.sin(z*.015-1.6);}

// Two dissimilar cliff profiles. Long vertical faces are separated by angular
// talus slopes, shallow shelves and broken capstone. Longitudinal buttresses
// are seeded in real geometry below; not painted repetitive grooves.
const profileL=[
  [0,0],[1,.35],[4,1.3],[8,2.4],[13,4.7],[17,9],[20,12],
  [23,45],[26,50],[34,53],[38,55],[42,88],[46,91],[56,94],
  [59,112],[64,117],[76,121],[93,123],[116,126],[140,127],
  [166,109],[217,105],[275,99],[350,98]
];
const profileR=[
  [0,0],[1,.4],[4,1.4],[8,3.3],[13,5.1],[18,10],[22,14],
  [26,35],[30,40],[39,42],[44,54],[47,73],[51,77],
  [61,80],[66,101],[71,105],[81,108],[95,107],[115,112],
  [142,107],[175,100],[224,103],[280,92],[350,96]
];
function heightProfile(k,side){
  const profile=side<0?profileL:profileR;
  for(let i=1;i<profile.length;i++) if(k<=profile[i][0]){
    const [xa,y]=profile[i-1],[xb,yb]=profile[i];return lerp(y,yb,clamp((k-xa)/(xb-xa),0,1));
  }
  return profile[profile.length-1][1];
}
// Irregular erosion towers: different spacing, width and strength on each
// side. The resulting concave recesses and projecting masses are actual
// height-field deformation, with continuous slopes and hard rock shoulders.
function buttress(z,side){
  let rib=0;const cell=Math.floor(z/71);
  for(let i=cell-1;i<=cell+1;i++){
    const c=i*71+9+rand(i+side*113,4.29)*52;
    const w=14+rand(i+side*43,9.12)*31;
    const power=.55+.65*rand(i+side*17,12.58);
    rib=Math.max(rib,Math.max(0,1-Math.abs(z-c)/w)*power);
  }
  return rib;
}
function transformOffset(q,z,side){
  const protrusion=buttress(z,side);
  const bending=11*noise(z*.0107+side*3.1,side*7.7)+4.2*noise(z*.038,side*17);
  const shift=bending+18*(protrusion-.31);
  const spread=1+.13*noise(z*.0071+side*4.4,side*9.5);
  return Math.max(0,q*spread+smooth(7,40,q)*shift);
}
// Place geometry vertices closely at the actual varying strata breaks rather
// than smearing cliff faces over a regular XZ grid.
function offsetAtK(k,z,side){
  if(k<=0)return k;
  let a=0,b=k+50;
  for(let i=0;i<13;i++){
    const q=(a+b)*.5;
    if(transformOffset(q,z,side)<k)a=q;else b=q;
  }
  return (a+b)*.5;
}
export function canyonGround(x,z){
  const c=canyonCenter(z),w=canyonHalfWidth(z),d=x-c,q=Math.abs(d)-w;
  if(q<=0) return -.12-6.5*smooth(0,w,-q);
  const side=d<0?-1:1;
  const k=transformOffset(q,z,side);
  const influence=smooth(7,25,q),bumpy=smooth(2,15,q);
  const massif=1+influence*(.22*noise(z*.004+side*13,side*7.1)+.14*noise(z*.017,side*3));
  // Layering and fracture are deliberately non-periodic; small shape
  // breakup, chunky irregular ledges and wider transverse boulder fields.
  const rock=4.5*fbm(x*.10,z*.075)+9.1*fbm(x*.032,z*.028);
  const fault=buttress(z,side)*noise(k*.11+side*18,z*.013)*4.8;
  return heightProfile(k,side)*massif+influence*(rock+fault)+bumpy*1.6*noise(x*.19,z*.23);
}

function stoneTexture(){
  // Quiet, seamless, irregular mineral mottling. The geometry and sun
  // do the heavy lifting; this texture intentionally avoids sine-wave
  // bedding and harsh ripples which make cliffs look artificial.
  const n=256,data=new Uint8Array(n*n*4);
  function tileNoise(u,v,f){
    const fx=u*f,fy=v*f,ix=Math.floor(fx),iy=Math.floor(fy);
    const wrap=x=>((x%f)+f)%f;
    const tx=fx-ix,ty=fy-iy,a=tx*tx*(3-2*tx),b=ty*ty*(3-2*ty);
    return lerp(lerp(rand(wrap(ix),wrap(iy)),rand(wrap(ix+1),wrap(iy)),a),lerp(rand(wrap(ix),wrap(iy+1)),rand(wrap(ix+1),wrap(iy+1)),a),b)*2-1;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n;
    const m=tileNoise(u,v,5)*.51+tileNoise(u,v,13)*.28+tileNoise(u,v,43)*.15+tileNoise(u,v,97)*.06;
    const small=tileNoise(u,v,66);
    // Uneven mineral seams and short fissures split the broad cliff faces.
    // Warped, anisotropic cells give nonuniform, weathered rock facets.
    const ux=u+.033*tileNoise(u,v,7),vy=v+.031*tileNoise(u,v,11);
    const fx=ux*13,fy=vy*8,ix=Math.floor(fx),iy=Math.floor(fy);
    let first=100,second=100;
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const cx=ix+k,cy=iy+j,wx=((cx%13)+13)%13,wy=((cy%8)+8)%8;
      const d=Math.hypot((cx+.18+.64*rand(wx,wy)-fx)*.8,cy+.18+.64*rand(wx+37,wy+12)-fy);
      if(d<first){second=first;first=d}else if(d<second)second=d;
    }
    const cracks=(1-smooth(.015,.092,second-first))*smooth(-.4,.15,tileNoise(u,v,17));
    const fault=Math.pow(Math.max(0,-tileNoise(u+.018*tileNoise(u,v,11),v,23)),5)*.13;
    const fine=tileNoise(u,v,41)*.034;
    const s=clamp(.88+.21*m+.045*small+fine-fault-cracks*.105+(rand(x,y)-.5)*.034,.57,1);
    const i=(y*n+x)*4;
    data[i]=Math.round(255*s);
    data[i+1]=Math.round(250*s);
    data[i+2]=Math.round(244*s);
    data[i+3]=255;
  }
  const tex=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;
  tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
function rgb(x,z,h,slope,q){
  const n=fbm(x*.045,z*.038),patch=fbm(x*.017,z*.012);
  const masonry=noise(x*.19,z*.09),stratum=noise(h*.12+z*.007,Math.sign(x-canyonCenter(z))*6.8);
  let r,g,b;
  if(q<0){r=110;g=123;b=114}
  else if(q<13){
    const grass=smooth(.03,.46,noise(x*.055,z*.044)+noise(x*.15,z*.15)*.37);
    r=lerp(171,109,grass);g=lerp(145,126,grass);b=lerp(109,76,grass);
  } else {
    const shelf=(1-smooth(.34,1.25,slope))*smooth(10,30,h);
    const green=shelf*smooth(.28,.65,noise(x*.05,z*.06))*.6;
    r=lerp(158+14*stratum+14*patch,127,green);
    g=lerp(139+11*stratum+9*patch,126,green);
    b=lerp(118+8*stratum+6*patch,90,green);
  }
  // Strong coherent stone masses with muted patch variation; a few dark
  // fracture seams occur in geometry and colour, not regular texture waves.
  const seam=(q>17? Math.pow(Math.max(0,-masonry),8)*.10:0);
  const f=(.96+n*.13+patch*.08-seam)*(.88+.12*smooth(.1,6,h));
  return [clamp(r*f,0,255)/255,clamp(g*f,0,255)/255,clamp(b*f,0,255)/255];
}

function landMesh(side,zA,zB,step,offsets,mat){
 const pos=[],uv=[],col=[],idx=[],color=new THREE.Color();
 const rows=Math.ceil((zB-zA)/step),cols=offsets.length;
 for(let j=0;j<=rows;j++){
   const z=lerp(zA,zB,j/rows),c=canyonCenter(z),w=canyonHalfWidth(z);
   for(let i=0;i<cols;i++){
     const off=offsets[i],q=off===-1?-w:offsetAtK(off,z,side);
     // Keep the first point on the centerline and the zero point precisely at the shore.
     const x=c+side*(w+q),h=canyonGround(x,z);
     const dhx=(canyonGround(x+.7,z)-canyonGround(x-.7,z))/1.4;
     const dhz=(canyonGround(x,z+.7)-canyonGround(x,z-.7))/1.4;
     const slope=Math.hypot(dhx,dhz);
     pos.push(x,h,-z);
     // A rock wall texture laid out along the actual slope, keeping horizontal bedding.
     uv.push(z/32+.04*Math.sin(x*.07),h/22+q*.011);
     color.setRGB(...rgb(x,z,h,slope,q),THREE.SRGBColorSpace);col.push(color.r,color.g,color.b);
     if(i<cols-1&&j<rows){
       const a=j*cols+i,b=a+1,cc=a+cols,d=cc+1;
       if(side===1) idx.push(a,b,d,a,d,cc);
       else idx.push(a,d,b,a,cc,d);
     }
   }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new THREE.Mesh(geo,mat);mesh.name=side===1?'Canyon wall east':'Canyon wall west';
 mesh.receiveShadow=true;mesh.castShadow=false;return {mesh,triangles:idx.length/3};
}

const bridgeZ=[140,470,840,1220,1700,2160];
function nearBridge(z){return bridgeZ.some(b=>Math.abs(z-b)<17)}
function objects(scene,zStart,zEnd,quality){
  const trunks=[],leaves=[],rocks=[],bushes=[];
  const tmp=new THREE.Object3D();
  const N=quality==='low'?108:165;
  for(let i=0;i<N;i++){
    const cluster=Math.floor(i/3),slot=i%3,clusters=Math.ceil(N/3);
    const z=lerp(zStart+28,zEnd-24,(cluster+.30+rand(cluster,11.4)*.5)/clusters)+(slot-1)*5.4+(rand(i,55.8)-.5)*4.8;
    if(nearBridge(z))continue;
    const side=rand(cluster,3.8)<.5?-1:1;
    const edge=canyonHalfWidth(z)+lerp(4,12,rand(i,39));
    const x=canyonCenter(z)+side*edge;
    const h=canyonGround(x,z);
    if(h<.65||h>8.5) continue;
    const kind=rand(i,26.9);
    const scale=.62+rand(i,8.57)*1.30;
    if(kind<.48){
      const treeH=3.5*scale,trunkH=2.7*scale;
      trunks.push({x,y:h+trunkH*.5,z,s:[.30*scale,trunkH,.37*scale],r:rand(i,72)*6.28,color:0x65523b});
      // Three overlapping irregular canopies read as a mature scrub oak.
      for(let k=0;k<3;k++){
        const a=rand(i,k+91)*6.28,spread=(k===0?.3:1.26)*scale;
        leaves.push({x:x+Math.cos(a)*spread,y:h+treeH+(.6-.33*k)*scale,z:z+Math.sin(a)*spread,s:[(1.36+rand(i,k+9)*.65)*scale,(.82+rand(i,k+14)*.48)*scale,(1.17+rand(i,k+25)*.58)*scale],r:a,color:[0x65713e,0x646e45,0x55633d,0x7d804b][Math.floor(rand(i,k+7)*4)]});
      }
    } else {
      bushes.push({x,y:h+.55*scale,z,s:[.9*scale,.72*scale,.8*scale],r:rand(i,61)*6.28,color:[0x7e8650,0x8c8d55,0x6a7645][Math.floor(rand(i,87)*3)]});
    }
  }
  for(let i=0;i<(quality==='low'?95:170);i++){
    const z=lerp(zStart+10,zEnd-15,rand(i,156)); if(nearBridge(z))continue;
    const side=rand(i,8)<.5?-1:1,q=2.5+15*rand(i,51);
    const x=canyonCenter(z)+side*(canyonHalfWidth(z)+q),h=canyonGround(x,z);
    if(h<.2||h>16)continue;
    const s=.45+1.45*Math.pow(rand(i,2),1.6);
    rocks.push({x,y:h+.25*s,z,s:[1.5*s,.65*s,1.1*s],r:rand(i,55)*6.28,color:[0x8e8477,0xa48d6e,0xb7a58a,0x786c5d][Math.floor(rand(i,7)*4)]});
  }
  let draws=0,triangles=0,instances=0;
  const material=new THREE.MeshStandardMaterial({roughness:1,metalness:0});
  function add(name,list,geo){
    if(!list.length){geo.dispose();return;}
    const mesh=new THREE.InstancedMesh(geo,material,list.length);
    mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=false;
    const color=new THREE.Color();
    list.forEach((v,i)=>{
      tmp.position.set(v.x,v.y,-v.z);
      tmp.rotation.set(0,v.r,0);tmp.scale.set(...v.s);tmp.updateMatrix();
      mesh.setMatrixAt(i,tmp.matrix);
      mesh.setColorAt(i,color.setHex(v.color));
    });
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
    scene.add(mesh);draws++;instances+=list.length;triangles+=list.length*((geo.index?geo.index.count:geo.attributes.position.count)/3);
  }
  // unit radius geometry for scattered vegetation; scale and colour vary per instance.
  add('Sparse scrub oak trunks',trunks,new THREE.CylinderGeometry(.42,.60,1,7,1));
  add('Sparse scrub oak crowns',leaves,new THREE.IcosahedronGeometry(1,1));
  add('Bankside shrubs',bushes,new THREE.IcosahedronGeometry(1,0));
  add('Eroded bankside boulders',rocks,new THREE.DodecahedronGeometry(1,0));
  return {draws,triangles,instances};
}

export function makeLandscape(scene,opts={}){
  const quality=opts.quality==='low'?'low':'medium';
  const zStart=-100,zEnd=2600,step=quality==='low'?10:6.8;
  const strips=[[-1,0,1.3,4,8,13,17,20], [20,23,26,30,34,38,42,46,49,54], [54,59,64,69,76,85,96,116,140,175,235,350]];
  const tex=stoneTexture();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,map:tex,bumpMap:tex,bumpScale:.145,side:THREE.FrontSide});
  const group=new THREE.Group();group.name='River Glide original procedural canyon';
  scene.add(group);
  let triangles=0;
  for(const side of [-1,1])for(const offsets of strips){
    const r=landMesh(side,zStart,zEnd,step,offsets,mat);
    group.add(r.mesh);triangles+=r.triangles;
  }
  const scattered=objects(group,zStart,zEnd,quality);
  const stats={triangles:triangles+scattered.triangles,drawCalls:6+scattered.draws,instances:scattered.instances,terrainTriangles:triangles,range:[zStart,zEnd]};
  return {center:canyonCenter,halfWidth:canyonHalfWidth,ground:canyonGround,stats,object:group};
}
