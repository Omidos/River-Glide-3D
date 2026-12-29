import {biomeProp,regionIndex} from "@@biomes.js@@";
import {detailedLandmark,detailedPass} from "@@world-detail.js@@";
import {forestCards} from "@@vegetation.js@@";
import {forestCoverage} from "@@environment-art.js@@";
import {model,pineGeometry,houseInstances} from "@@blender-assets.js@@";
import * as T from "@@vendor/three.module.min.js@@";
import {landmarks,structures,elevation} from "@@flight.js@@";
import {hash} from "@@engine.js@@";
import {stageAt} from "@@campaign.js@@";
import {shapes} from "@@boulder.js@@";
import {grid} from "@@grid.js@@";
import {passages,passBlocks} from "@@passes.js@@";
// Highway corridor: no trees/houses/fields on the bridge approach road.
function roadCorridors(cx,cz){return passages(cx,cz,240).filter(p=>!p.tunnel);}
function inRoadCorridor(list,x,z){
 for(const p of list){
  if(Math.abs(z-p.z)<p.length/2+4&&Math.abs(x-p.x)<p.width+84)return true;
 }
 return false;
}
import {inAirfieldClear} from "@@airport.js@@";
const size=80;
const cache=new Map(),busy=new Set();
let worker;
function prepare(plan){
 if(worker===undefined){
  try{
   worker=new Worker(globalThis.rgWorker,{type:'module'});
   worker.onerror=()=>{worker?.terminate();worker=null;busy.clear()};
   worker.onmessage=({data:{id,data}})=>{
    busy.delete(id);cache.set(id,data);
    if(cache.size>24)cache.delete(cache.keys().next().value);
   };
  }catch{worker=null}
 }
 if(!worker)return;
 for(const {id,i,j,q,stage} of plan){
  if(busy.size>=5)break;
  if(!cache.has(id)&&!busy.has(id)){busy.add(id);worker.postMessage({id,i,j,q,stage})}
 }
}
export function priority(dx,dz,yaw,rate=0){
 const dist=Math.hypot(dx,dz)||.01;
 const forward=a=>(Math.sin(a)*dx+Math.cos(a)*dz)/dist;
 const facing=Math.max(forward(yaw),forward(yaw+.8*rate)*.84);
 return {dist,facing,score:dist*(1.15-.54*facing)};
}
export function stream(g,world,tiles,q,materials,dispose){
 const x=Math.floor(g.x/size),z=Math.floor(g.z/size),radius=q<=1?2:q===2?3:4,stage=regionIndex(g.x); // wider ring on high tiers: bigger world
 const pending=[],keep=new Set(),look=[];
 // VIRVEL layer: prepare the world where the aircraft is heading, not only
 // where it is. Lead grows with speed and boost, capped inside one tile.
 const lead=Math.min(28,(g.speed||0)*1.1*(1+(g.boostVisual||0)));
 const px=g.x+Math.sin(g.yaw)*lead,pz=g.z+Math.cos(g.yaw)*lead;
 for(let i=x-radius-1;i<=x+radius+1;i++)for(let j=z-radius-1;j<=z+radius+1;j++){
  const key=i+','+j,{dist,score,facing}=priority((i+.5)*size-px,(j+.5)*size-pz,g.yaw,g.yawRate);
  const old=tiles.get(key);
  // Detail hysteresis (Omid 2026-12-29 pop-in): a tile keeps its built
  // detail until clearly near (upgrade) or clearly far (downgrade), so
  // houses never rebuild/flicker as facing wobbles around a threshold.
  let detail=dist<105||facing>.38&&dist<230? q:Math.max(0,q-(facing>0?1:2));
  if(old&&old.userData.q===q&&old.userData.stage===stage){
   const od=old.userData.detail;
   if(detail>od&&dist>85)detail=od;        // upgrade only when really near
   if(detail<od&&dist<320)detail=od;       // downgrade only when really far
  }
  const id=[key,q,stage].join(':');
  const item={key,id,i,j,q,stage,detail,old,dist,score};
  if(Math.abs(i-x)>radius||Math.abs(j-z)>radius){
   // Unload hysteresis: an already-built tile one ring out stays until
   // two rings out, so turning around never rebuilds the world behind.
   if(old&&Math.abs(i-x)<=radius+1&&Math.abs(j-z)<=radius+1)keep.add(key);
   else if(facing>.45)look.push(item);
   continue;
  }
  keep.add(key);
  if(!old||old.userData.q!==q||old.userData.stage!==stage||old.userData.detail!==detail)pending.push(item);
 }
 for(const [k,o] of tiles)if(!keep.has(k)){dispose(o);tiles.delete(k)}
 pending.sort((a,b)=>a.score-b.score);
 const first=!tiles.size;
 const start=performance.now();let built=0;
 for(const {key,id,i,j,old,dist,detail,score} of pending){
  const urgent=!old&&(dist<115||first&&score<145);
  if(!urgent&&built>=2&&(!worker||performance.now()-start>3.2||built>=6))break; // fill ahead faster, still time-boxed
  let data=cache.get(id);
  if(worker&&!urgent&&!data&&busy.has(id)&&dist>145)continue;
  if(!data)data=grid(i,j,q,stage);
  const tile=build(i,j,q,stage,materials,data,detail);
  if(old)dispose(old);
  world.add(tile);tiles.set(key,tile);built++;
 }
 prepare(pending.filter(t=>tiles.get(t.key)===t.old).concat(look.sort((a,b)=>a.score-b.score)));
}
function build(i,j,q,stage,m,data,detail){
 const group=new T.Group();group.userData={q,stage,detail};q=detail;
 const {land,water,uv,faces,shore,sea,base,colors}=data;
 const col=new T.Color();
 function mesh(v,c,mat){
  const geo=new T.BufferGeometry();
  for(const [name,arr,width] of [['position',v,3],['color',c,3],['uv',uv,2],...(mat===m.water?[['aEdge',shore,1],['aSea',sea,1]]:[])])geo.setAttribute(name,new T.BufferAttribute(arr,width));
  geo.setIndex(new T.BufferAttribute(faces,1));geo.computeVertexNormals();
  const o=new T.Mesh(geo,mat);o.receiveShadow=mat===m.land;group.add(o);
 }
 mesh(land,colors,m.land);mesh(water,base,m.water);
 const helper=new T.Object3D(),trees=[],rocks=[],houses=[],roofs=[],windows=[],roads=[],boats=[],special={palm:[],ice:[],mesa:[]};
 const corridors=roadCorridors((i+.5)*size,(j+.5)*size);
 for(let a=0;a<[44,78,128,172,218][q];a++){
  const seed=i*16571+j*613+a*3.12,x=(i+hash(seed))*size,z=(j+hash(seed+1))*size,h=elevation(x,z),s=.6+hash(seed+2)*1.1;
  const kind=biomeProp(x,z,h,a);
  if(!kind||inAirfieldClear(x,z,4)||inRoadCorridor(corridors,x,z))continue;
  if(special[kind]){helper.position.set(x,kind==='ice'?Math.max(-.35,h):h,-z);helper.scale.setScalar(kind==='ice'?s*1.6:kind==='mesa'?s*1.3:s);helper.rotation.set(0,seed,0);helper.updateMatrix();special[kind].push(helper.matrix.clone());continue;}
  // Small boats near shore: scale contrast against the big landscape.
  if(h<-1.2&&hash(seed+41)<.55&&(elevation(x+9,z)>-.6||elevation(x-9,z)>-.6||elevation(x,z+9)>-.6)){
   helper.position.set(x,.12,-z);helper.scale.set(1.1,0.5,3.4);helper.rotation.set(0,seed,0);helper.updateMatrix();
   boats.push({m:helper.matrix.clone(),c:[0x8a4a34,0x315e80,0xd8cfb8,0x476c55][a%4]});
   helper.position.set(x,1.5,-z);helper.scale.set(.09,2.8,.09);helper.updateMatrix();windows.push({m:helper.matrix.clone(),c:0xe8e2d2});
   continue;
  }
  if(h<.5)continue;
  const town=kind==='house'||kind==='default'&&Math.sin(x*.031)+Math.cos(z*.035)>1.12&&h<9;
  if(town){
   // Terraced village cluster (Sky Whale principle: density via instancing,
   // detail budget on light). Rows follow the slope, varied height/colour/
   // roof/window bands, one road through the middle.
   const palette=stage===3?[0xf2e6cf,0xe3c298,0xb98a5e,0xd9b48c,0xefe9dc,0xc47b52]:stage===2?[0x8fa3ad,0xb7a58c,0x7d8f96,0xcbb59a]:[0xf0dfc2,0xe0b98f,0xd69a7a,0xb7c0a0,0xe8dcc4,0xc98d64];
   const roofPal=stage===3?[0x6e4a33,0x7c4a34,0x5d4030,0x8a5a3c]:[0xa45d3f,0x8f4f38,0xb06a44,0x74584a];
   const angle=Math.floor(seed)%4*Math.PI/2+ (hash(seed+3)-.5)*.35,ca=Math.cos(angle),sa=Math.sin(angle);
   const count=[4,7,10,13,16][q],cols=4;
   helper.position.set(x,h+.07,-z);helper.scale.set(cols*4.6,.12,2.3);helper.rotation.set(0,-angle,0);helper.updateMatrix();
   roads.push({m:helper.matrix.clone(),c:0x4a4f4c});
   // Warm street lamps + centre dashes make the village road read at dusk.
   if(q>=1)for(let n=0;n<4;n++){
    const lx=(n-1.5)*5.2,lz=(n%2?1.45:-1.45),rx=lx*ca-lz*sa,rz=lx*sa+lz*ca,lh=elevation(x+rx,z+rz);
    if(lh<.3||inAirfieldClear(x+rx,z+rz,3))continue;
    helper.position.set(x+rx,lh+1.15,-(z+rz));helper.scale.set(.09,2.3,.09);helper.rotation.set(0,0,0);helper.updateMatrix();
    roads.push({m:helper.matrix.clone(),c:0x3d4c52});
    helper.position.set(x+rx,lh+2.42,-(z+rz));helper.scale.set(.34,.2,.34);helper.updateMatrix();
    windows.push({m:helper.matrix.clone(),c:0xffd9a0});
    const dx=(n-1.5)*5.2,drx=dx*ca,dry=dx*sa;
    helper.position.set(x+drx,elevation(x+drx,z+dry)+.16,-(z+dry));helper.scale.set(1.5,.05,.16);helper.rotation.set(0,-angle,0);helper.updateMatrix();
    roads.push({m:helper.matrix.clone(),c:0xd7c285});
   }
   for(let n=0;n<count;n++){
    const row=Math.floor(n/cols),colI=n%cols;
    const lx=(colI-(cols-1)/2)*4.7+(hash(seed+n*7)-.5)*2.4,lz=(row-1)*5.6+(hash(seed+n*11)-.5)*2.6;
    const hx=x+lx*ca-lz*sa,hz=z+lx*sa+lz*ca,hh=elevation(hx,hz);
    if(hh<.4||hh>16||inAirfieldClear(hx,hz,4))continue;
    const hs=.55+hash(seed+n*13)*.75,ht=1.7+hash(seed+n*17)*1.7,rot=-angle+(hash(seed+n*19)-.5)*.22;
    helper.position.set(hx,hh+.72*hs,-hz);helper.scale.set(hs,ht*hs,hs);helper.rotation.set(0,rot,0);helper.updateMatrix();
    houses.push({m:helper.matrix.clone(),c:palette[Math.floor(hash(seed+n*23)*palette.length)]});
    // Pyramid roof, terracotta/wood tones.
    helper.position.set(hx,hh+(.72+ht)*hs+1.0*hs,-hz);helper.scale.set(2.2*hs,1.7*hs,2.2*hs);helper.rotation.set(0,rot+Math.PI/4,0);helper.updateMatrix();
    roofs.push({m:helper.matrix.clone(),c:roofPal[Math.floor(hash(seed+n*29)*roofPal.length)]});
    // Window bands on the front face; warm lit or dark glass.
    if(q>=1)for(let wy=0;wy<2;wy++)for(const wx of [-.52,.52]){
     const fx=wx*hs,fz=-1.24*hs,rx=fx*Math.cos(rot)-fz*Math.sin(rot),rz=-(fx*Math.sin(rot)+fz*Math.cos(rot));
     helper.position.set(hx+rx,hh+(.95+wy*.85)*hs,-hz+rz);helper.scale.set(.36*hs,.44*hs,.07);helper.rotation.set(0,rot,0);helper.updateMatrix();
     windows.push({m:helper.matrix.clone(),c:hash(seed+n*31+wy*3+wx)>.42?0xffc978:0x39505e});
    }
    // Chalet details (2026-12-29 houses/bridge/world lift): stone plinth,
    // door with warm porch light, shutters, chimney, hedge and a lamp post
    // turn flat boxes into lived-in houses. All instanced boxes, quality
    // gated so integrated graphics and mobile keep the floor.
    if(q>=1){
     const local=(lx,ly,lz,sx,sy,sz,c,glow=false)=>{
      const rx=lx*Math.cos(rot)-lz*Math.sin(rot),rz=-(lx*Math.sin(rot)+lz*Math.cos(rot));
      helper.position.set(hx+rx,hh+ly,-hz+rz);helper.scale.set(sx,sy,sz);helper.rotation.set(0,rot,0);helper.updateMatrix();
      (glow?windows:roads).push({m:helper.matrix.clone(),c});
     };
     local(0,.16*hs,0,2.62*hs,.34*hs,2.62*hs,0x8d8578); // stone plinth
     local(0,.62*hs,-1.26*hs,.52*hs,1.05*hs,.08,0x5d4030); // door
     local(.42*hs,1.28*hs,-1.30*hs,.16*hs,.16*hs,.16*hs,0xffd9a0,true); // porch light
     for(const wx of [-.52,.52])for(const side of[-1,1])
      local((wx+side*.30)*hs,1.38*hs,-1.25*hs,.17*hs,.72*hs,.06,stage===3?0x7c4a34:0x476c55); // shutters
     local(.62*hs,(.72+ht)*hs+1.55*hs,.3*hs,.34*hs,1.15*hs,.34*hs,0x9b8b7a); // chimney
     local(.62*hs,(.72+ht)*hs+2.16*hs,.3*hs,.46*hs,.12*hs,.46*hs,0x6e5a4a); // chimney cap
     if(q>=2){
      local(0,(.72+ht)*hs+.06*hs,0,2.85*hs,.13*hs,2.85*hs,0x4a3828); // eaves shadow line
      for(const side of[-1,1])local(side*1.55*hs,.34*hs,-.9*hs,.5*hs,.68*hs,1.5*hs,0x3f6b46); // hedges
      if(hash(seed+n*41)>.55){ // parked car by the house
       local(1.9*hs,.34*hs,-1.7*hs,1.55*hs,.5*hs,.78*hs,[0xb03a2e,0x315e80,0xd8cfb8,0x476c55][n%4]);
       local(1.85*hs,.72*hs,-1.7*hs,.85*hs,.34*hs,.7*hs,0x2e3a40);
      }
     }
    }
   }
   continue;
  }
  // Field patches and power poles: scale cues that make the world feel
  // inhabited and bigger, for a handful of instanced boxes.
  if(q>=1&&h>.6&&h<7&&hash(seed+53)>.94&&!inAirfieldClear(x,z,14)){
   helper.position.set(x,h-.12,-z);helper.scale.set(7+hash(seed+54)*5,.30,5+hash(seed+55)*4);helper.rotation.set(0,Math.round(seed*2)/2,0);helper.updateMatrix();
   roads.push({m:helper.matrix.clone(),c:[0x6d8a4e,0x9a8a58,0x5f7f52,0x8a7a5c][a%4]});
  }
  if(q>=2&&h>.6&&h<14&&hash(seed+57)>.978){
   for(let n=0;n<4;n++){
    const px=x+n*11,pz=z+n*3.5,ph=elevation(px,pz);if(ph<.4||inAirfieldClear(px,pz,3))continue;
    helper.position.set(px,ph+2.1,-pz);helper.scale.set(.11,4.2,.11);helper.rotation.set(0,0,0);helper.updateMatrix();
    roads.push({m:helper.matrix.clone(),c:0x5d4a38});
    helper.position.set(px,ph+4.05,-pz);helper.scale.set(1.7,.10,.10);helper.rotation.set(0,.31,0);helper.updateMatrix();
    roads.push({m:helper.matrix.clone(),c:0x5d4a38});
   }
  }
  const groupType=kind==='rock'||h>25||a%8===0||hash(seed+34)>.80+.18*forestCoverage(x,z)?rocks:trees;
  helper.position.set(x,h+(groupType===trees?1.35:0)*s,-z);
  helper.scale.set(s,groupType===trees?3.9*s:s,s);
  helper.rotation.y=seed;helper.updateMatrix();groupType.push(helper.matrix.clone());
  // Small groves near the water give low passes a fast-moving foreground.
  if(groupType===trees&&q>0&&a%2===0){
   for(let v=1;v<=Math.min(q,3);v++){
    const angle=seed+v*2.39,xx=x+Math.sin(angle)*2.5,zz=z+Math.cos(angle)*2.5;
    const ground=elevation(xx,zz),k=.52+hash(seed+v*13)*.6;
    if(ground<.25||inAirfieldClear(xx,zz,4))continue;
    helper.position.set(xx,ground+1.4*k,-zz);
    helper.scale.set(k*1.25,3.8*k,k*1.25);helper.updateMatrix();trees.push(helper.matrix.clone());
   }
  }
 }
 function instances(list,geo,mat,own=false){
  if(!list.length)return;
  if(own){group.userData.customMaterials=group.userData.customMaterials||[];group.userData.customMaterials.push(mat);}
  const obj=new T.InstancedMesh(geo,mat,list.length);
  list.forEach((v,k)=>{
   obj.setMatrixAt(k,v.m||v);
   if(v.c)obj.setColorAt(k,col.set(v.c));
   else if(list===trees){const light=.73+.68*hash(k+17*i+33*j);obj.setColorAt(k,col.setRGB(light,light,.93*light))}
  });obj.castShadow=q>=2;group.add(obj);
 }
 for(const [kind,list] of Object.entries(special)){if(!list.length)continue;const asset=model(kind==='ice'?'iceberg':kind);if(!asset)continue;for(const part of asset.children)instances(list,part.geometry,part.material);}
 const cards=stage!==4?forestCards(q):null;
 instances(trees,cards?.geometry||pineGeometry(q)||new T.LatheGeometry([[0,-.5],[1,-.46],[.51,-.14],[.83,-.18],[.36,.1],[.62,.06],[0,.5]].map(([r,h])=>new T.Vector2(r,h)),6),cards?.material||(stage===4?m.snow:m.pine));
 if(houses.length){const buildings=q>=1?houseInstances(houses):null;if(buildings)group.add(buildings);else instances(houses,new T.BoxGeometry(2.4,1.45,2.4),m.house);}
 instances(roofs,new T.ConeGeometry(1,1,4),new T.MeshStandardMaterial({roughness:.85}),true);
 instances(windows,new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({toneMapped:true}),true);
 instances(roads,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.95}),true);
 instances(boats,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.7}),true);
 const stone=new T.BufferGeometry(),[v,f]=shapes[0];stone.setAttribute('position',new T.Float32BufferAttribute(v,3));stone.setIndex(f);stone.computeVertexNormals();
 instances(rocks,stone,m.rock);
 const blocks=landmarks((i+.5)*size,(j+.5)*size,60).filter(o=>Math.floor(o.x/size)===i&&Math.floor(o.z/size)===j).flatMap(o=>detailedLandmark(o,q));
 for(const portal of passages((i+.5)*size,(j+.5)*size,60)){
  if(Math.floor(portal.x/size)===i&&Math.floor(portal.z/size)===j)blocks.push(...detailedPass(portal,q));
 }
 for(let bi=blocks.length-1;bi>=0;bi--)if(inAirfieldClear(blocks[bi].x,blocks[bi].z,2))blocks.splice(bi,1);
 if(blocks.length){
  const mat=new T.MeshStandardMaterial({roughness:.72}),parts=new T.InstancedMesh(new T.BoxGeometry(),mat,blocks.length);
  group.userData.customMaterials=[...(group.userData.customMaterials||[]),mat];
  blocks.forEach(({x,y,z,w,t,l,c,r=0},k)=>{
   helper.position.set(x,y+t/2,-z);helper.scale.set(w,t,l);helper.rotation.set(0,0,r);helper.updateMatrix();
   parts.setMatrixAt(k,helper.matrix);parts.setColorAt(k,col.set(c).multiplyScalar([0x8df8db,0xffdc8e,0xffc978,0xffb34d].includes(c)?2.6:1));
  });parts.castShadow=true;group.add(parts);
 }
 return group;
}
