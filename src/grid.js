import * as T from "@@vendor/three.module.min.js@@";
import {elevation} from "@@flight.js@@";
const size=80;
export function grid(i,j,q,stage){
 const land=[],water=[],uv=[],faces=[],shore=[],sea=[],base=[],colors=[],col=new T.Color(),foam=new T.Color(0x55daba),n=[10,16,20,32,40][q];
 for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){
  const x=(i+a/n)*size,z=(j+b/n)*size,h=elevation(x,z);
  land.push(x,h,-z);water.push(x,0,-z);uv.push(x/11,z/11);
  const edge=Math.exp(-Math.abs(h)*.6);shore.push(edge);sea.push(1-edge);
  col.set(0x116584).lerp(foam,Math.min(1,Math.exp(h*.18)));base.push(col.r,col.g,col.b);
  col.set(stage===4?0xd4e7ed:stage===5?0xc68a54:h<1.6?0xd9c280:h>19?0x71837a:h>10?0x397557:0x79a64e);
  col.multiplyScalar(.87+.16*Math.sin(x*.17+z*.09));colors.push(col.r,col.g,col.b);
  const k=b*(n+1)+a;if(b<n&&a<n)faces.push(k,k+1,k+n+2,k,k+n+2,k+n+1);
 }
 return Object.fromEntries(Object.entries({land,water,uv,faces,shore,sea,base,colors}).map(([key,v])=>[key,key==='faces'?new Uint16Array(v):new Float32Array(v)]));
}
