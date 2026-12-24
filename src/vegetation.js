import * as T from "@@vendor/three.module.min.js@@";
import {spriteAsset} from "@@environment-art.js@@";
const cardGeometries=new Map();let cardMaterial;
export function forestCardGeometry(q=0){
 const tier=q>=3?1:0;if(cardGeometries.has(tier))return cardGeometries.get(tier);
 const positions=[],uv=[],indices=[];
 for(const a of tier?[0,Math.PI/4,Math.PI/2,Math.PI*3/4]:[0,Math.PI/2]){
  const x=Math.cos(a),z=Math.sin(a),k=positions.length/3;
  positions.push(-x,-.5,-z,x,-.5,z,x,.5,z,-x,.5,-z);uv.push(0,0,1,0,1,1,0,1);indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.userData.sharedAsset=true;cardGeometries.set(tier,g);return g;
}
export function forestCards(q=0){
 if(typeof document==='undefined'||!spriteAsset('spruce'))return null;
 if(!cardMaterial){
  const map=new T.TextureLoader().load(spriteAsset('spruce'));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  cardMaterial=new T.MeshBasicMaterial({map,alphaTest:.38,side:T.DoubleSide,depthWrite:true});
  cardMaterial.userData.sharedAsset=true;
 }
 return {geometry:forestCardGeometry(q),material:cardMaterial};
}
export function forestLighting(w){
 if(!cardMaterial)return;
 const b=1-w.night*.65-w.rain*.22;
 cardMaterial.color.setRGB(b,b*(1-w.dusk*.13)+w.snow*.14,b*(1-w.dusk*.26)+w.night*.11+w.snow*.17);
}
