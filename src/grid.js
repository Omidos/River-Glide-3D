import {regionIndex,REGIONS} from "@@biomes.js@@";
import {terrainRGB} from "@@environment-art.js@@";
import * as T from "@@vendor/three.module.min.js@@";
import {elevation} from "@@flight.js@@";
const size=80;
export function grid(i,j,q,stage){
 const land=[],water=[],uv=[],faces=[],shore=[],sea=[],base=[],colors=[],col=new T.Color(),foam=new T.Color(0x55daba),n=[10,16,20,32,40][q];
 for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){
  const x=(i+a/n)*size,z=(j+b/n)*size,h=elevation(x,z),region=regionIndex(x);
  land.push(x,h,-z);water.push(x,0,-z);uv.push(x/11,z/11);
  const edge=Math.exp(-Math.abs(h)*.6);shore.push(edge);sea.push(1-edge);
  col.set(REGIONS[region].water).lerp(foam,Math.min(1,Math.exp(h*.18)));base.push(col.r,col.g,col.b);
  const k=b*(n+1)+a;if(b<n&&a<n)faces.push(k,k+1,k+n+2,k,k+n+2,k+n+1);
 }
 for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){
  const k=b*(n+1)+a,offset=k*3,x=land[offset],h=land[offset+1],z=-land[offset+2];
  const left=land[(b*(n+1)+Math.max(0,a-1))*3+1],right=land[(b*(n+1)+Math.min(n,a+1))*3+1];
  const back=land[(Math.max(0,b-1)*(n+1)+a)*3+1],front=land[(Math.min(n,b+1)*(n+1)+a)*3+1];
  const slope=Math.hypot((right-left)/(2*size/n),(front-back)/(2*size/n));
  const region=regionIndex(x);const rgb=terrainRGB(x,z,h,slope,+(region===4),+(region===5),region);
  col.setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,T.SRGBColorSpace);colors.push(col.r,col.g,col.b);
 }
 return Object.fromEntries(Object.entries({land,water,uv,faces,shore,sea,base,colors}).map(([key,v])=>[key,key==='faces'?new Uint16Array(v):new Float32Array(v)]));
}
