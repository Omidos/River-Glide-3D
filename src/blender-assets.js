import * as T from "@@vendor/three.module.min.js@@";
// Blender's small static GLB subset (no textures/skins/animation). The original
// procedural objects remain the fallback. Assets are bundled, not fetched.
const cache=new Map();
const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function parseStaticGLB(buffer){
 const view=new DataView(buffer);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid GLB');
 let doc,bin;
 for(let offset=12;offset<buffer.byteLength;){
  const n=view.getUint32(offset,true),kind=view.getUint32(offset+4,true);offset+=8;
  if(offset+n>buffer.byteLength)throw Error('Invalid GLB chunk');
  if(kind===0x4e4f534a)doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,offset,n)));
  if(kind===0x004e4942)bin=offset;
  offset+=n;
 }
 if(!doc||bin===undefined)throw Error('Missing GLB data');
 function attr(index){
  const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],Type=types[a.componentType],width=widths[a.type];
  if(!Type||!width||a.sparse)throw Error('Unsupported accessor');
  const bytes=Type.BYTES_PER_ELEMENT,stride=v.byteStride||width*bytes,offset=bin+(v.byteOffset||0)+(a.byteOffset||0);
  if(stride===width*bytes)return new T.BufferAttribute(new Type(buffer,offset,a.count*width).slice(),width,!!a.normalized);
  const out=new Type(a.count*width);
  for(let i=0;i<a.count;i++)out.set(new Type(buffer,offset+i*stride,width),i*width);
  return new T.BufferAttribute(out,width,!!a.normalized);
 }
 const mats=(doc.materials||[]).map(m=>{
  const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1];
  return new T.MeshStandardMaterial({name:m.name,color:new T.Color().setRGB(...c.slice(0,3)),metalness:p.metallicFactor??0,roughness:p.roughnessFactor??.65,emissive:new T.Color().setRGB(...(m.emissiveFactor||[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1,side:m.doubleSided?T.DoubleSide:T.FrontSide,envMapIntensity:1.15});
 });
 const materialFallback=new T.MeshStandardMaterial({color:0xffffff});
 const batches=new Map(),identity=new T.Matrix4();
 function node(index,parent){
  const n=doc.nodes[index],local=new T.Matrix4();
  if(n.matrix)local.fromArray(n.matrix);else local.compose(new T.Vector3(...(n.translation||[0,0,0])),new T.Quaternion(...(n.rotation||[0,0,0,1])),new T.Vector3(...(n.scale||[1,1,1])));
  const transform=parent.clone().multiply(local);
  if(n.mesh!==undefined)for(const p of doc.meshes[n.mesh].primitives){
   if(p.mode!==undefined&&p.mode!==4)throw Error('Unsupported primitive');
   const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));if(p.attributes.NORMAL!==undefined)g.setAttribute('normal',attr(p.attributes.NORMAL));
   if(p.indices!==undefined)g.setIndex(attr(p.indices));if(!g.hasAttribute('normal'))g.computeVertexNormals();
   g.applyMatrix4(transform);
   const id=p.material??-1;if(!batches.has(id))batches.set(id,[]);batches.get(id).push(g);
  }
  for(const child of n.children||[])node(child,transform);
 }
 for(const i of doc.scenes[doc.scene||0].nodes)node(i,identity);
 const result=new T.Group();
 for(const [id,geos] of batches){
  let count=0,indexCount=0;for(const g of geos){count+=g.attributes.position.count;indexCount+=g.index?.count??g.attributes.position.count}
  const vertices=new Float32Array(count*3),normals=new Float32Array(count*3),indices=new (count>65535?Uint32Array:Uint16Array)(indexCount);
  let v=0,k=0;for(const g of geos){
   vertices.set(g.attributes.position.array,v*3);normals.set(g.attributes.normal.array,v*3);
   const n=g.index?.count??g.attributes.position.count;for(let i=0;i<n;i++)indices[k++]=v+(g.index?g.index.array[i]:i);
   v+=g.attributes.position.count;g.dispose();
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(vertices,3));geo.setAttribute('normal',new T.BufferAttribute(normals,3));geo.setIndex(new T.BufferAttribute(indices,1));geo.computeBoundingSphere();geo.userData.sharedAsset=true;
  const mat=mats[id]||materialFallback;mat.userData.sharedAsset=true;
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;result.add(mesh);
 }
 return result;
}
export function model(name){
 if(!cache.has(name)){
  try{
   const url=globalThis.rgAssets?.['./models/'+name+'.glb'];
   if(!url)throw Error('Asset absent');
   const data=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),c=>c.charCodeAt(0));
   cache.set(name,parseStaticGLB(data.buffer));
  }catch(e){console.warn('River Glide asset fallback:',name,e.message);cache.set(name,null)}
 }
 return cache.get(name)?.clone(true)||null;
}
export function pineGeometry(q){
 return model(q>=3?'pine-high':q>=1?'pine-mid':'pine-low')?.children[0]?.geometry||null;
}
export function houseInstances(list){
 const base=model('house');if(!base)return null;
 const result=new T.Group(),col=new T.Color();
 for(const mesh of base.children){
  const o=new T.InstancedMesh(mesh.geometry,mesh.material,list.length);
  list.forEach((v,k)=>{o.setMatrixAt(k,v.m||v);if(v.c)o.setColorAt(k,col.set(v.c));});
  o.castShadow=true;o.receiveShadow=true;result.add(o);
 }return result;
}
