// Purely decorative architecture. Coordinates match the legacy renderer;
// no collision, mission, scoring, or flight parameters are modified.
import {elevation,structures} from "@@flight.js@@";
import {regionOf} from "@@biomes.js@@";
import {passBlocks} from "@@passes.js@@";
import {hash} from "@@engine.js@@";
const stone=0x9b9b8b,steel=0x586e70,edge=0xa7aca2,road=0x41494b,rail=0x859793;
const bridgeCache=new Map(),landmarkCache=new Map(),passCache=new Map();
function cache(map,k,v){if(map.size>96)map.delete(map.keys().next().value);map.set(k,v);return v;}
export function bridgeParts(width,gap){
 const key=width+':'+gap;if(bridgeCache.has(key))return bridgeCache.get(key);
 const out=[],half=width/2,opening=gap/2,top=6.9;
 const box=(x,y,z,w,h,l,c,r=0)=>out.push({x,y,z,w,h,l,c,r}); // y is center
 const beam=(ax,ay,bx,by,z,t,c)=>box((ax+bx)/2,(ay+by)/2,z,Math.hypot(bx-ax,by-ay),t,t,c,Math.atan2(by-ay,bx-ax));
 for(const sign of [-1,1]){
  const a=opening,b=half+1.6,len=b-a,x=sign*(a+len/2);
  box(x,.84,0,len,.52,2.60,stone);box(x,1.14,0,len,.12,2.37,road);
  for(const z of [-1.22,1.22]){
   box(x,1.42,z,len,.11,.14,edge);
   for(let p=a+.65;p<b;p+=1.55)box(sign*p,1.31,z,.10,.46,.10,rail);
   for(let p=a+1.6;p<b;p+=3.8)box(sign*p,1.212,0,1.35,.025,.075,0xd4c68e);
  }
  for(const u of [a+.55,Math.max(a+1.2,half-1.0)]){
   box(sign*u,-.2,0,.8,2.0,2.6,stone);box(sign*u,.56,0,1.15,.22,2.95,edge);
  }
  // Raised lift span and independent legs. The original playable opening
  // remains unobstructed at the flight height, including its full width.
  const tower=sign*(a+.60);
  for(const z of [-1.05,1.05]){
   box(tower,3.8,z,.41,7.6,.41,steel);
   for(let y=1.5;y<6.7;y+=1.7){beam(tower-sign*.48,y,tower+sign*.48,y+1.7,z,.14,steel);beam(tower+sign*.48,y,tower-sign*.48,y+1.7,z,.14,steel);}
   box(tower,7.55,z,.85,.58,.67,stone);
  }
  box(tower,7.67,0,1.18,.52,2.75,edge);
  box(tower,4.0,0,.24,.20,2.4,steel);
  // Stay cables from tower crown down to deck, lamps along the rail.
  for(const z of [-1.12,1.12]){
   for(let n=1;n<=3;n++)beam(tower,7.3,tower+sign*n*2.6,1.45,z,.055,0x3d4c52);
   for(let u=a+1.2;u<b;u+=3.4){box(sign*u,1.78,z,.09,.62,.09,steel);box(sign*u,2.14,z,.30,.16,.30,0xffc978);}
  }
  for(let u=a+.8;u<b;u+=2.2)beam(sign*u,.62,-1.28,sign*(u+2.2),1.18,-1.28,.09,steel);
 }
 const span=gap+1.3;
 box(0,top,0,span,.40,2.50,steel);box(0,top+.24,0,span,.10,2.29,road);
 for(const z of [-1.12,1.12])for(let x=-span/2+1;x<span/2;x+=3.2){box(x,top+.62,z,.09,.7,.09,steel);box(x,top+1.02,z,.30,.16,.30,0xffc978);}
 for(let x=-span/2+.7;x<span/2;x+=1.4)box(x,top-.28,0,.55,.16,2.52,(Math.round(x*2)%2)?0xd8b13c:0x2e3a40);
 for(const z of [-1.10,1.10]){
  box(0,top+1.05,z,span,.19,.19,edge);
  const n=Math.max(2,Math.ceil(span/1.5));for(let i=0;i<n;i++){
   const a=-span/2+span*i/n,b=-span/2+span*(i+1)/n;
   beam(a,top+.24,b,top+1.05,z,.12,steel);beam(a,top+1.05,b,top+.24,z,.095,rail);
  }
 }
 return cache(bridgeCache,key,out);
}
export function detailedLandmark(o,quality=2){
 const key=[o.x,o.z,o.type,quality].join(':');if(landmarkCache.has(key))return landmarkCache.get(key);
 const region=regionOf(o.x).stage,base=['port','city','light','secret'].includes(o.type)&&!(region===2&&o.type==='city')?structures(o):[],extra=[],h=Math.max(0,elevation(o.x,o.z));
 const add=(a,b,y,w,t,l,c)=>extra.push({x:o.x+a,z:o.z+b,y,w,t,l,c});
 if(o.type==='port'){
  // Layered industrial quay: warehouses, container stacks, bollards, access roads.
  add(-7,1.7,h+.13,18,.18,4,0x555d5d);add(-15,-4,h+.13,4,.21,13,0x858a80);
  for(let i=0;i<6;i++){
   add(-14+i*2.7,.98,h+.73,.23,.47,.23,0x465954);
   if(quality>0)for(let k=0;k<2+(i%3===0);k++)add(-13+i*2.25,4.4,h+.30+k*.72,2.08,.67,1.34,[0xa34b36,0x315e80,0xbab08a,0x476c55][(i+k)%4]);
  }
  add(-12,8,h+.1,7,3.1,4,0x96948a);add(-12,8,h+3.2,7.25,.25,4.25,0x576a75);
  add(-14,0,h+3.8,1.4,.75,1.35,0xc0ad68);add(-14,0,h+5.25,1.6,.35,1.42,0x596a70);
  for(let i=0;i<3;i++){add(-10+i*1.35,7.7,h+.15,.8,2.45,.12,0x434d52);add(-10+i*1.35,7.55,h+2.6,.9,.13,.22,0xc2b7a3)}
  for(let i=0;i<5;i++)add(-8-i*1.45,-1.2,h+.65,.12,.43,.12,0xd5ad57);for(let i=0;i<6;i++){add(-14+i*2.8,-2.6,h+.2,.14,2.6,.14,0x465954);add(-14+i*2.8,-2.6,h+2.9,.42,.3,.42,0xffc978);}
 }else if(o.type==='city'){
  if(region===2){
   for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){const a=i*6.6,b=j*7.5,y=elevation(o.x+a,o.z+b);if(y<0||i===0||j===0)continue;const t=7+hash(i*41+j*97)*15;add(a,b,y,4.7,t,4.9,0x405763);add(a,b,y+t,4.9,.35,5.1,0x81929b);if((i+j)%3===0)add(a,b,y+t+.35,1.3,1.6,1.4,0x617981);for(let r=1;r<Math.min(11,Math.floor(t/2));r+=(quality===0?3:quality===1?2:1))for(let col=quality===0?0:-1;col<=(quality===0?0:1);col++)add(a+col*1.25,b-2.47,y+r*2, .70,.67,.085,hash(i*72+j*19+r*5+col)>.45?0xffd08d:0x537a91);}
   for(let n=-2;n<=2;n++){const a=n*7,y=Math.max(.08,elevation(o.x+a,o.z));add(a,0,y+.04,6.7,.09,2.1,0x354249);add(0,n*8,Math.max(.08,elevation(o.x,o.z+n*8))+.04,2.2,.09,7.9,0x354249);}
  }
  if(region!==2){
   // Terraced village spilling down the slope: varied houses, roofs,
   // warm window bands, a church tower as the vertical accent.
   const pal=[0xf2e6cf,0xe3c298,0xd9b48c,0xefe9dc,0xc98d64,0xb98a5e],roofPal=[0x6e4a33,0x7c4a34,0xa45d3f,0x5d4030];
   const count=quality===0?14:quality===1?24:36;
   for(let n=0;n<count;n++){
    const a=(hash(n*37+o.x)-.5)*44,b=(hash(n*53+o.z)-.5)*40,y=elevation(o.x+a,o.z+b);
    if(y<.3||Math.abs(a)<9&&Math.abs(b)<8)continue;
    const w=2.6+hash(n*7)*1.8,t=1.8+hash(n*11)*2.6;
    add(a,b,y-.4,w,t,w*.92,pal[n%pal.length]);
    add(a,b,y+t-.4,w*1.16,.85,w*1.07,roofPal[n%roofPal.length]);add(a,b,y+t+.45,w*.62,.5,w*.58,roofPal[(n+1)%roofPal.length]);
    if(quality>=1)for(const wx of[-.55,.55])add(a+wx*w*.5,b-w*.47,y+t*.35,.5,.55,.09,hash(n*13+wx)>.4?0xffc978:0x39505e);
    if(quality>=1){ // chimney, door, porch light, plinth: lived-in, not boxes
     add(a+w*.28,b+w*.18,y+t+.55,.42,1.25,.42,0x9b8b7a);
     add(a,b-w*.47,y-.35,.62,1.25,.1,0x5d4030);
     add(a+.55,b-w*.5,y+.85,.2,.2,.2,0xffd9a0);
     add(a,b,y-.55,w*1.05,.3,w*.98,0x8d8578);
    }
   }
   const cy=Math.max(0,elevation(o.x+7,o.z+6));
   add(7,6,cy-.4,3.4,3.2,6.5,0xe9dcc2);add(7,6,cy+2.8,3.8,.6,6.9,0x6e4a33);
   add(7,2.6,cy-.4,2.0,8.5,2.0,0xf2e6cf);add(7,2.6,cy+8.1,2.5,1.6,2.5,0x8a5a3c);add(7,2.6,cy+9.7,.28,1.6,.28,0xd8b13c);
   add(7,1.55,cy+5.6,.9,1.5,.1,0xffc978);
   for(let n=-3;n<=3;n++)add(n*6.5,0,Math.max(.1,elevation(o.x+n*6.5,o.z))+.05,6.4,.1,2.4,0x4a4f4c);
   if(quality>=1){ // street lamps, market stalls and a fountain by the church
    for(let n=-3;n<=3;n+=2){const y=Math.max(.1,elevation(o.x+n*6.5,o.z+1.7));add(n*6.5,1.7,y,.12,2.5,.12,0x3d4c52);add(n*6.5,1.7,y+2.5,.4,.24,.4,0xffd9a0);}
    for(let n=0;n<4;n++){const a=1.5+n*2.6,y=Math.max(.1,elevation(o.x+a,o.z-4.5));add(a,-4.5,y,2.1,1.05,1.5,0x8a6a4a);add(a,-4.5,y+1.05,2.5,.5,1.9,[0xb03a2e,0x315e80,0xd9a441,0x476c55][n]);}
    const fy=Math.max(.1,elevation(o.x+3,o.z+9));add(3,9,fy,3.4,.55,3.4,0x9aa39c);add(3,9,fy+.55,2.9,.18,2.9,0x4a92a4);add(3,9,fy+.7,.35,1.5,.35,0x8d8578);
   }
  }
  for(const b of base.filter(b=>b.t>1.8)){
   const a=b.x-o.x,z=b.z-o.z;const windows=quality>1?3:2;
   for(let row=1;row<Math.min(7,Math.floor(b.t));row++)for(let col=0;col<windows;col++){
    const u=(col-(windows-1)/2)*.85,v=b.y+row*.98;
    add(a+u,z-b.l/2-.015,v,.53,.42,.045,(row+col)%3?0x4a6977:0xd9c699);
    if(quality>=2)add(a+b.w/2+.015,z+u,v,.045,.42,.53,0x425d6d);
   }
   add(a,z,b.y+b.t+.35,1.06,.53,.88,0x5d6866);
  }
 }else if(o.type==='resort'){
  // White villas, terracotta roofs, pier and huts in an island resort.
  for(let i=-2;i<=2;i++){const a=i*4.3,b=3+Math.abs(i)*2.1,y=Math.max(0,elevation(o.x+a,o.z+b));add(a,b,y,3.8,1.9+Math.abs(i)*.3,3.4,[0xead8b4,0xf2e3c8,0xe3c298,0xefe9dc,0xdcc7a8][i+2]);add(a,b,y+1.9+Math.abs(i)*.3,4.15,.42,3.75,[0xa45d3f,0x8f4f38,0xb06a44,0x7c4a34,0xa45d3f][i+2]);add(a,b-1.74,y+.55,1.3,.8,.10,0x4a92a4);add(a+1.2,b-1.74,y+1.1,.55,.6,.1,0xffc978)}
  add(0,-6,.16,2.9,.45,10,0xb18a5a);for(let j=-4;j<=-1;j++)for(const p of [-1,1])add(p*1.1,j*2,-.8,.22,1.3,.22,0x897456);
 }else if(o.type==='airport'){
  const runway=Math.max(.15,h);add(0,0,runway,6.5,.20,45,0x3f4547);for(let j=-19;j<=19;j+=4)add(0,j,runway+.21,.16,.03,1.75,0xe5e7d5);
  for(const z of [-20,20])for(const x of [-2.2,-1.2,0,1.2,2.2])add(x,z,runway+.22,.35,.035,1.7,0xf2eee5);
  for(const a of [-7,7]){const y=Math.max(0,elevation(o.x+a,o.z+5));add(a,5,y,5.1,2.4,7,0xb5b6b0);add(a,5,y+2.4,5.4,.36,7.25,0x65727b);add(a,1.45,y+.20,3.6,1.8,.13,0x445661)}
  add(9,-7,runway,1.8,5.1,1.8,0xc0c0af);add(9,-7,runway+5.1,2.5,1.05,2.5,0x547c88);
 }else if(o.type==='dam'){
  for(let i=-4;i<=4;i++){const a=i*4.4,y=Math.max(0,elevation(o.x+a,o.z));add(a,0,y-1,4.5,8,2.7,0x858c8a);add(a,0,y+7,4.6,.6,3.15,0xadb3af);add(a,-1.47,y+.5,.8,5.8,.45,0x536d78)}
  add(0,-4,h+.2,9,2.4,4,0xa7aaa0);add(0,-4,h+2.6,9.3,.3,4.4,0x596a70);
 }else if(o.type==='research'){
  for(let i=-2;i<=2;i++){const a=i*4,b=(i%2)*4,y=Math.max(0,elevation(o.x+a,o.z+b));add(a,b,y+.3,3.4,1.8,5,0xbc4a37);add(a,b,y+2.1,3.6,.22,5.2,0xeff4f1);add(a,b-2.54,y+.85,1.5,.62,.08,0x426b86)}
  add(8,0,h,1.3,7,1.3,0x8c979b);add(8,0,h+7,3.5,.22,3.5,0xe7ebed);add(-7,-3,h,3.8,.17,3.8,0x536a78);
 }else if(o.type==='glacier'){
  for(let k=0;k<8;k++){const a=-15+k*4.1,b=hash(k*73)*7,y=Math.max(-.4,elevation(o.x+a,o.z+b));add(a,b,y,3.8,4+hash(k*17)*8,5.4,0xb4dae6);add(a,b,y+2,1.14,4.1,5.5,0xe2f3f5)}
 }else if(o.type==='oasis'||o.type==='ruins'){
  for(let i=-2;i<=2;i++){const a=i*4.6,b=o.type==='ruins'?2:5,y=Math.max(0,elevation(o.x+a,o.z+b)),t=1.6+hash(i*12)*2.6;add(a,b,y,3.9,t,3.5,0xbc925f);add(a,b,y+t,4.1,.24,3.7,0xe2c295);add(a,b-1.8,y+.3,.9,1.1,.08,0x704e35)}
  if(o.type==='ruins')for(const a of [-8,8]){add(a,0,h,2.4,6.2,2.4,0xa78155);add(a,0,h+6.2,2.9,.55,2.9,0xd1ad76)}
  else{add(0,-3,h+.03,8,.12,4,0x71a1a0);add(0,-3,h+.17,7.5,.04,3.5,0x3a9d8e)}
 }
 return cache(landmarkCache,key,base.concat(extra));
}

// Detailed visual bridge deck for the existing free-flight portals. The
// original physical portal test continues to run unchanged.
export function detailedPass(p,quality=2){
 const key=[p.x,p.z,p.half,p.top,p.width,p.length,p.tunnel,quality].join(':');if(passCache.has(key))return passCache.get(key);
 if(p.tunnel){const region=regionOf(p.x).stage,parts=passBlocks(p);if(region!==0){const color=region===4?0x9bc7d7:region===5?0xb58758:region===3?0x677e78:0x9a9682;for(const b of parts){if([0x424e59,0x405e56,0x536861].includes(b.c))b.c=color;}if(region===4||region===5){for(let side of [-1,1])for(let n=0;n<6;n++){const w=3.0+hash(n*7+side)*2,h=2.1+hash(n*11+side)*3.2;parts.push({x:p.x+side*(p.half+2+n*3.1),z:p.z+p.length/2+.18,y:p.top-4+n*.26,w,t:h,l:2.6,c:region===4?(n%2?0xc1e1ea:0xaad0df):(n%2?0xbd9161:0x99704a)});}}}return cache(passCache,key,parts);}
 const a=[],{x,z,half:h,top:t,width:w,length:l}=p;
 const put=(dx,y,dz,width,height,length,c,r=0)=>a.push({x:x+dx,y,z:z+dz,w:width,t:height,l:length,c,r});
 const roadY=t+1.75;
 put(0,t,0,2*w,1.75,l,0x89979b);put(0,roadY,0,2*w,.13,l-.55,0x41494b);
 for(const side of [-1,1]){
  const tower=side*(h+1.8);
  put(tower,-2,0,3.6,t+2,l,0x89979b);
  put(tower,-1.8,0,5.6,3.1,l+1.4,0xa7a391);put(tower,t-1.6,0,5.2,1.4,l+.65,0xa5aaa0);
  // Render-only cable-stayed superstructure. Two steel pylons and fan-shaped
  // stays connect the visible road deck, inspired by industrial port bridges.
  const crown=roadY+11.5;
  for(const dz of [-l/2+.63,l/2-.63]){
   put(tower,roadY,dz,1.62,12.0,1.38,0x829193);
   put(tower,crown,dz,2.1,1.05,1.7,0xa3aca6);
   for(const direction of [-1,1])for(let n=1;n<=(quality===0?2:quality===1?4:6);n++){
    const ax=tower,ay=crown-.2*n,bx=tower+direction*n*4.4,by=roadY+.2,dy=by-ay,dx=bx-ax;
    // Sunlit cables: lighter and thicker so the fan reads against the sky.
    put((ax+bx)/2,(ay+by)/2-.09,dz,Math.hypot(dx,dy),.19,.2,0xa8bcc2,Math.atan2(dy,dx));
   }
  }
  put(tower,crown-1.0,0,1.62,.68,l-.62,0x819493);put(tower,roadY+5.9,0,1.62,.65,l-.62,0x718486);
  put(tower,crown+1.15,0,.5,.9,.5,0xffb34d); // aviation beacon on the crown
  // Lamps + under-deck truss so the span reads as built, not a flat box.
  for(let u=2;u<w;u+=6)for(const dz of [-l/2+.5,l/2-.5]){put(side*u,roadY+.15,dz,.16,1.7,.16,0x54666e);put(side*u,roadY+1.95,dz,.55,.28,.55,0xffc978);}
  // Continuous warm edge-light along the deck + lamp reflections streaking
  // the water below: the bridge glows as one built thing at golden hour.
  for(const dz of [-l/2+.28,l/2-.28])put(side*w/2,roadY+.52,dz,w,.13,.13,0xffc978);
  if(quality>=1)for(let u=3;u<w;u+=6)put(side*u,.14,0,.5,.05,l*1.5,0xffc978);
  // Dark pier inset gives the towers weight; the playable opening stays
  // completely unobstructed.
  put(tower,1.2,0,3.9,2.6,l+.2,0x5d6f74);
  for(let u=0;u<w-4;u+=4)for(const dz of [-l/2+.18,l/2-.18])put(side*(u+2),t-.55,dz,4.6,.22,.22,0x5d6f74,side*.42);
  // More piers anchor the long approaches rather than leaving unsupported deck.
  for(const off of [h+13,w-4]){const u=side*off,y=Math.min(0,elevation(x+u,z));put(u,y-1,0,2.4,t-y+1,l*.83,0x8c999a);put(u,t-1.45,0,4.2,1.45,l,0x647b80);}
  for(const dz of [-l/2+.24,l/2-.24]){
   put(0,roadY+.15,dz,2*w,.60,.25,0x6a807f);
   for(let i=0;i<Math.floor(w/2);i+=(quality===0?3:1)){const u=side*(2+i*2);put(u,roadY+.18,dz,.16,.68,.18,0xb8b9a7);}
  }
  for(let i=0;i<w;i+=(quality===0?8:4))put(side*(i+.8),roadY+.14,0,1.5,.018,.12,0xd7c285);
  // Sloped, stepped approach spans, reaching the sampled landscape; placed
  // outside the playable portal so its width and height remain untouched.
  const steps=quality===0?6:9,run=81/steps,land=Math.max(0,elevation(x+side*(w+steps*run),z))+.15;
  // Deck profile draped ABOVE the terrain (Omid 2026-12-29: the highway
  // went under trees and mountains). Each endpoint clears the highest
  // ground sampled across the whole segment plus the road width, so no
  // slope or ridge pokes through the asphalt; piers carry it where high.
  const groundMax=(a,b)=>{let m=0;for(let t=0;t<=4;t++)for(const dz of[-l/2,0,l/2])m=Math.max(m,elevation(x+side*(a+(b-a)*t/4),z+dz));return m;};
  const endpoint=k=>k===0?roadY:Math.max(groundMax(w+run*Math.max(0,k-1),w+run*Math.min(steps,k+1))+.55,roadY+(land-roadY)*k/steps);
  for(let k=0;k<steps;k++){
   const u=side*(w+run*(k+.5)),ground=Math.max(0,elevation(x+u,z)),y0=endpoint(k),y1=endpoint(k+1),y=(y0+y1)/2;
   const slope=Math.atan2(side*(y1-y0),run),span=Math.hypot(run,y1-y0);
   put(u,y-.83,0,span+.16,.83,l-.28,0x89979b,slope);put(u,y,0,span+.16,.12,l-.7,0x484e50,slope);
   if(y-ground>.9)put(u,ground-1,0,2.15,y-ground+.15,l*.72,0x87938c);
   for(const dz of [-l/2+.28,l/2-.28])put(u,y+.12,dz,span+.1,.63,.24,0x6a807f,slope);
   put(u,y+.13,0,2,.018,.12,0xd9c38b,slope);
  }
  for(const end of [-1,1]){const f=end*(l/2+.05);put(side*(h-2),t-.14,f,3,.32,.2,0x8df8db);for(let i=0;i<4;i++)put(tower,1+i*3.5,f,.32,1.1,.12,0xb6ac89);}
 }
 return cache(passCache,key,a);
}
