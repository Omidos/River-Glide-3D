import {regionIndex} from "@@biomes.js@@";
// Portals use the same dimensions for drawing, collision checks and occlusion.
function offset(row,tunnel,band){
 const region=regionIndex(band*540),shift=(tunnel?[0,-175,0,-20,125,-110]:[0,175,0,-20,-80,125])[region];
 return shift+(tunnel?4:0)+Math.round((tunnel?15:11)*Math.sin(row*1.72));
}
export function passages(x,z,r=330){
 const out=[];
 for(let i=Math.ceil((x-r-195)/540);i<=Math.floor((x+r+195)/540);i++)
 for(let j=Math.floor((z-r)/720);j<=Math.floor((z+r)/720);j++){
  for(const tunnel of [false,true]){
   const X=i*540+offset(j,tunnel,i),Z=j*720+(tunnel?405:142);
   if(Math.abs(Z-z)>r||Math.abs(X-x)>r)continue;
   out.push({id:i+'/'+j+'/'+Number(tunnel),x:X,z:Z,tunnel,half:tunnel?10:14,top:tunnel?15:16,length:tunnel?52:8,width:tunnel?33:47});
  }
 }
 return out;
}
export function clearChannel(x,z,height){
 const row=Math.floor(z/720),band=Math.round(x/540),dz=Math.abs(z-720*row-405),dx=Math.abs(x-540*band-offset(row,true,band));
 const blend=Math.max(0,Math.min(1,(Math.max(dx-33,dz-50))/28));
 return Math.min(height,-1+blend*48);
}
export function passBlocks(p){
 const a=[],{x,z,half:h,top:t,width:w,length:l,tunnel}=p;
 const put=(dx,y,dz,width,height,length,color)=>a.push({x:x+dx,y,z:z+dz,w:width,t:height,l:length,c:color});
 const stone=tunnel?0x424e59:0x9aa9ad;
 put(0,t,0,2*w,tunnel?6:1.75,l,stone);
 for(const side of [-1,1]){
  put(side*(h+(tunnel?(w-h)/2:1.8)),-2,0,tunnel?w-h:3.6,t+2,l,stone);
  if(!tunnel){
   put(0,t+1.75,side*(l/2-.2),2*w,.85,.35,0xdb6631);
   for(let i=-6;i<=6;i++)put(i*7,t-.6,side*(l/2+.03),.65,.55,.18,0xffcf6e);
  }else{
   // Stepped stone shoulders join the tunnel shell to the riverbanks.
   for(let k=0;k<4;k++){
    const dx=w+3+k*6;
    put(side*dx,-2,0,6,22-k*5,l+4+k*2,0x405e56);
   }
   for(let j=-3;j<=3;j++){
    put(side*(h-.07),.1,j*8,.18,t-.2,.6,0x82919b);
    put(side*(h-.2),t-2,j*8,.28,.26,3.8,0xffdc8e);
   }
  }
  for(const end of [-1,1]){
   const f=end*(l/2+.06);
   for(let i=0;i<4;i++)put(side*(h+1),1+i*3.5,f,1.3,1.55,.18,0xff813e);
   put(side*(h-2),t-.14,f,3,.32,.2,0x8df8db);
   if(tunnel)put(side*(w-5),t+6,0,10,3,l*.85,0x536861);
  }
 }
 return a;
}
export function solid(p,x,y,z,wing=0,pad=0){
 const u=Math.abs(x-p.x);
 if(p.tunnel&&u>p.width+wing&&u<=p.width+24+wing){
  const step=Math.min(3,Math.floor((u-p.width-wing)/6));
  return Math.abs(z-p.z)<=p.length/2+2+step+pad&&y-pad<=20-step*5;
 }
 if(Math.abs(z-p.z)>p.length/2+pad||u>p.width+wing)return false;
 const post=u+wing>=p.half&&(p.tunnel||u-wing<p.half+3.6);
 const roof=p.top+(p.tunnel?(u+wing>p.width-10?9:6):2.6);
 return y-pad<=roof&&((post&&y<=p.top)||y+pad>=p.top);
}
export function checkPass(g,dt){
 g.crashTime=Math.max(0,(g.crashTime||0)-dt);
 g.gates=passages(g.x,g.z,190);
 g.inside=false;
 for(const p of g.gates){
  const u=Math.abs(g.x-p.x),v=Math.abs(g.z-p.z);
  if(v>p.length/2+8||u>p.width+27)continue;
  const roll=g.bank+(g.roll>0?g.roll*2*Math.PI/.85:0);
  const wing=1.65+.65*Math.abs(Math.cos(roll)),pad=.72+1.45*Math.abs(Math.sin(roll));
  if(!g.crashTime&&solid(p,g.x,g.y,g.z,wing,pad)){
   g.events.push({type:'crash',kind:'crash',x:g.x,d:g.z,y:g.y,tunnel:p.tunnel});
   g.crashTime=.52;if(!g.peace)g.lives--;g.shield=4;g.passage=null;
   g.recover={z:p.z+Math.sign(Math.cos(g.yaw)||1)*(p.length/2+10),x:p.x};
   if(g.lives<=0)g.over=true;
   return;
  }
  if(v<=p.length/2&&u<p.half&&g.y<p.top){
   g.inside=p.tunnel;
   if(!g.passage)g.passage={id:p.id,entry:Math.sign(g.z-p.z),z:p.z,len:p.length};
  }
 }
 const pass=g.passage;
 if(pass&&Math.abs(g.z-pass.z)>pass.len/2+1){
  if(Math.sign(g.z-pass.z)!==pass.entry){
   const points=pass.len>10?500:250;
   g.bonus+=points;g.events.push({type:'clear',points});
  }
  g.passage=null;
 }
}
