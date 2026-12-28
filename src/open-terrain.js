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
 const x=Math.floor(g.x/size),z=Math.floor(g.z/size),radius=q<=1?2:3,stage=regionIndex(g.x);
 const pending=[],keep=new Set(),look=[];
 // VIRVEL layer: prepare the world where the aircraft is heading, not only
 // where it is. Lead grows with speed and boost, capped inside one tile.
 const lead=Math.min(28,(g.speed||0)*1.1*(1+(g.boostVisual||0)));
 const px=g.x+Math.sin(g.yaw)*lead,pz=g.z+Math.cos(g.yaw)*lead;
 for(let i=x-radius-1;i<=x+radius+1;i++)for(let j=z-radius-1;j<=z+radius+1;j++){
  const key=i+','+j,{dist,score,facing}=priority((i+.5)*size-px,(j+.5)*size-pz,g.yaw,g.yawRate);
  const old=tiles.get(key);
  const detail=dist<105||facing>.38&&dist<230? q:Math.max(0,q-(facing>0?1:2));
  const id=[key,q,stage].join(':');
  const item={key,id,i,j,q,stage,detail,old,dist,score};
  if(Math.abs(i-x)>radius||Math.abs(j-z)>radius){
   if(facing>.45)look.push(item);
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
  if(!urgent&&built>=2&&(!worker||performance.now()-start>2.3||built>=4))break;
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
 const helper=new T.Object3D(),trees=[],rocks=[],houses=[],special={palm:[],ice:[],mesa:[]};
 for(let a=0;a<[36,64,110,150,190][q];a++){
  const seed=i*16571+j*613+a*3.12,x=(i+hash(seed))*size,z=(j+hash(seed+1))*size,h=elevation(x,z),s=.6+hash(seed+2)*1.1;
  const kind=biomeProp(x,z,h,a);
  if(!kind||inAirfieldClear(x,z,4))continue;
  if(special[kind]){helper.position.set(x,kind==='ice'?Math.max(-.35,h):h,-z);helper.scale.setScalar(kind==='ice'?s*1.6:kind==='mesa'?s*1.3:s);helper.rotation.set(0,seed,0);helper.updateMatrix();special[kind].push(helper.matrix.clone());continue;}
  if(h<.5)continue;
  const town=kind==='house'||kind==='default'&&Math.sin(x*.031)+Math.cos(z*.035)>1.4&&h<7;
  const groupType=town?houses:kind==='rock'||h>25||a%8===0||hash(seed+34)>.80+.18*forestCoverage(x,z)?rocks:trees;
  helper.position.set(x,h+(town?.7:groupType===trees?1.35:0)*s,-z);
  helper.scale.set(s,town?2*s:groupType===trees?3.9*s:s,s);
  helper.rotation.y=town?0:seed;helper.updateMatrix();groupType.push(helper.matrix.clone());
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
 function instances(list,geo,mat){
  const obj=new T.InstancedMesh(geo,mat,list.length);
  list.forEach((v,k)=>{
   obj.setMatrixAt(k,v);
   if(list===trees){const light=.73+.68*hash(k+17*i+33*j);obj.setColorAt(k,col.setRGB(light,light,.93*light))}
  });obj.castShadow=q>=2;group.add(obj);
 }
 for(const [kind,list] of Object.entries(special)){if(!list.length)continue;const asset=model(kind==='ice'?'iceberg':kind);if(!asset)continue;for(const part of asset.children)instances(list,part.geometry,part.material);}
 const cards=stage!==4?forestCards(q):null;
 instances(trees,cards?.geometry||pineGeometry(q)||new T.LatheGeometry([[0,-.5],[1,-.46],[.51,-.14],[.83,-.18],[.36,.1],[.62,.06],[0,.5]].map(([r,h])=>new T.Vector2(r,h)),6),cards?.material||(stage===4?m.snow:m.pine));
 if(houses.length){const buildings=q>=2?houseInstances(houses):null;if(buildings)group.add(buildings);else instances(houses,new T.BoxGeometry(2.4,1,2.4),m.house);}
 const stone=new T.BufferGeometry(),[v,f]=shapes[0];stone.setAttribute('position',new T.Float32BufferAttribute(v,3));stone.setIndex(f);stone.computeVertexNormals();
 instances(rocks,stone,m.rock);
 const blocks=landmarks((i+.5)*size,(j+.5)*size,60).filter(o=>Math.floor(o.x/size)===i&&Math.floor(o.z/size)===j).flatMap(o=>detailedLandmark(o,q));
 for(const portal of passages((i+.5)*size,(j+.5)*size,60)){
  if(Math.floor(portal.x/size)===i&&Math.floor(portal.z/size)===j)blocks.push(...detailedPass(portal,q));
 }
 for(let bi=blocks.length-1;bi>=0;bi--)if(inAirfieldClear(blocks[bi].x,blocks[bi].z,2))blocks.splice(bi,1);
 if(blocks.length){
  const mat=new T.MeshStandardMaterial({roughness:.72}),parts=new T.InstancedMesh(new T.BoxGeometry(),mat,blocks.length);
  group.userData.customMaterials=[mat];
  blocks.forEach(({x,y,z,w,t,l,c,r=0},k)=>{
   helper.position.set(x,y+t/2,-z);helper.scale.set(w,t,l);helper.rotation.set(0,0,r);helper.updateMatrix();
   parts.setMatrixAt(k,helper.matrix);parts.setColorAt(k,col.set(c).multiplyScalar(c===0x8df8db||c===0xffdc8e?3:1));
  });parts.castShadow=true;group.add(parts);
 }
 return group;
}
