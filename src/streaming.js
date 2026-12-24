// Fixed world coordinates, bounded streaming window, deterministic tiles.
// Overlapping detail zones prevent holes at chunk boundaries.
export const CHUNK=48;
export const NEAR_BEHIND=48,NEAR_AHEAD=120,FAR_BEHIND=96,FAR_AHEAD=320;
export function chunkPlan(distance){
 const d=Math.max(0,distance), first=Math.floor((d-FAR_BEHIND)/CHUNK),last=Math.floor((d+FAR_AHEAD)/CHUNK);
 const plan=[];
 for(let i=first;i<=last;i++){
  const start=i*CHUNK,end=start+CHUNK,near=end>=d-NEAR_BEHIND&&start<=d+NEAR_AHEAD;
  plan.push({index:i,lod:near?'near':'far',priority:near?0:1,distance:Math.abs(start+CHUNK*.5-d)});
 }
 return plan.sort((a,b)=>a.priority-b.priority||a.distance-b.distance);
}
export function chunkDelta(distance,existing){
 const plan=chunkPlan(distance),desired=new Map(plan.map(t=>[t.index,t]));
 return {remove:[...existing.keys()].filter(i=>!desired.has(i)),build:plan.filter(t=>existing.get(t.index)!==t.lod),desired};
}
