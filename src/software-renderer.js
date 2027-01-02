import {regionIndex,REGIONS,biomeProp} from "@@biomes.js@@";
import {controlPose,vaporTrail,paintVapor} from "@@flight-detail.js@@";
import {bridgeParts,detailedLandmark,detailedPass} from "@@world-detail.js@@";
import {terrainHex,forestCoverage,slopeLight,spriteAsset} from "@@environment-art.js@@";
import {cfg} from "@@cockpit.js@@";
import {passages,passBlocks} from "@@passes.js@@";
import {cameraMotion,cloudField,cloudMaps,origin,ridge} from "@@atmosphere.js@@";
import {local,elevation,landmarks,structures} from "@@flight.js@@";
import * as THREE from "@@vendor/three.module.min.js@@";
import {weatherForGame,cssColor} from "@@weather.js@@";
import {effectStyle,particles} from "@@effects.js@@";
import {stageAt,landHeight,groundColor,treeDensity} from "@@campaign.js@@";
import {chunkPlan,CHUNK} from "@@streaming.js@@";
import {riverCenter,riverWidth,hash,banks,coastFactor,islandsForChunk} from "@@engine.js@@";
// CPU fallback: real Three.js perspective projection with Canvas 2D polygon painting.
// It is used only when WebGL is unavailable. The same simulation drives both renderers.
export function softwareRenderer(view,camera,getGame){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 view.append(canvas);let quality=2,W=1,H=1,dpr=1;const v=new THREE.Vector3(),vp=new THREE.Matrix4();let bursts=[],weather={day:1,night:0,rain:0},patterns={},tileCache=new Map(),heightCache=new Map(),colorCache=new Map(),seedCache=null;
 const images={};
 for(const k of ['day','night','rain','dusk','snow','dust','clouds','terrain']){const img=new Image();img.src=globalThis.rgAssets['./textures/'+(k==='clouds'||k==='terrain'?k:'water-'+k)+'.webp'];images[k]=img;if(k!=='clouds')img.onload=()=>{patterns[k]=ctx.createPattern(img,'repeat');};}
 const sprites={},spriteCache=new Map(),vapor=vaporTrail();
 for(const name of ['spruce','pine','aircraft-chase','aircraft-top','house-impostor','boat-impostor','cloud-volume','mountain-panorama','city-panorama','ice-panorama','desert-panorama','palm','iceberg','mesa',...['chase','top'].flatMap(v=>['left','right','up','down'].map(p=>'aircraft-'+v+'-'+p))]){
  const src=spriteAsset(name);if(!src)continue;const img=new Image();img.src=src;sprites[name]=img;
 }
 const detail=new Image(),canopy=new Image();let detailPattern=null,canopyPattern=null;
 detail.onload=()=>{detailPattern=ctx.createPattern(detail,'repeat')};canopy.onload=()=>{canopyPattern=ctx.createPattern(canopy,'repeat')};
 if(spriteAsset('ground-meadow')||spriteAsset('terrain-detail'))detail.src=spriteAsset('ground-meadow')||spriteAsset('terrain-detail');if(spriteAsset('forest-canopy'))canopy.src=spriteAsset('forest-canopy');
 function sprite(name){
  const img=sprites[name];if(!img?.complete||!img.naturalWidth)return null;
  const variant=weather.night>.45?'night':weather.snow>.4?'snow':weather.dust>.4?'dust':weather.dusk>.4?'dusk':weather.rain>.4?'rain':'day';
  if(variant==='day'||['cloud-volume','city-panorama'].includes(name))return img;
  const key=name+':'+variant;if(spriteCache.has(key))return spriteCache.get(key);
  const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const q=c.getContext('2d');q.drawImage(img,0,0);
  q.globalCompositeOperation='source-atop';q.fillStyle=({night:'rgba(19,38,64,.55)',rain:'rgba(52,68,72,.25)',snow:'rgba(196,220,224,.37)',dusk:'rgba(194,108,62,.18)',dust:'rgba(181,138,88,.30)'})[variant];q.fillRect(0,0,c.width,c.height);spriteCache.set(key,c);return c;
 }
 function assetDimensions(im){return [im.naturalWidth||im.width,im.naturalHeight||im.height]}
 function groundedSprite(name,base,h,w,alpha=1){
  const im=sprite(name);if(!im||h<2||w<1)return false;
  const [iw,ih]=assetDimensions(im);const width=Math.min(w*1.35,h*iw/ih);
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,base[0]-width*.5,base[1]-h,width,h);ctx.restore();return true;
 }
 function themeColor(base,weight,shade){return base.map((v,i)=>Math.round(v*(1-weight)+shade[i]*weight));}
 function palette(a,b,c){let m=a.map((v,i)=>Math.round(v*weather.day+b[i]*weather.night+c[i]*weather.rain));m=themeColor(m,weather.dusk,[216,143,116]);m=themeColor(m,weather.snow,[169,205,220]);m=themeColor(m,weather.dust,[207,161,111]);return 'rgb('+m.join(',')+')';}
 function tint(hex){const v=parseInt(hex.slice(1,7),16),a=[v>>16,(v>>8)&255,v&255];return cssColor(a,[a[0]*.37+10,a[1]*.43+14,a[2]*.65+23],[a[0]*.64+19,a[1]*.70+19,a[2]*.75+22],weather);}
 function groundShade(hex,k){const v=parseInt(hex.slice(1),16),a=[v>>16,(v>>8)&255,v&255].map(n=>Math.round(Math.min(255,n*k)));return cssColor(a,[a[0]*.50+8,a[1]*.56+10,a[2]*.76+16],[a[0]*.67+12,a[1]*.73+12,a[2]*.77+15],weather);}

 const colors={water:'#318b9d',deep:'#287c92',shallow:'#57ac9e',shore:'#c5b88b',grass:'#779653',grass2:'#668b50',grass3:'#547a4f',ridge:'#779078'};
 function size(w,h){W=w;H=h;canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);canvas.style.width=w+'px';canvas.style.height=h+'px';}
 function point(x,y,d){const g=getGame();v.set(x,y,-(d-g.d));v.applyMatrix4(vp);return [(v.x*.5+.5)*W,(.5-v.y*.5)*H,v.z];}
 function poly(points,fill,stroke){if(points.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 function polygon3(pts,fill,stroke){
  const g=getGame(),near=-.35;
  const vertices=pts.map(([x,y,d])=>new THREE.Vector3(x,y,-(d-g.d)).applyMatrix4(camera.matrixWorldInverse));
  const clipped=[];
  for(let i=0;i<vertices.length;i++){const a=vertices[i],b=vertices[(i+1)%vertices.length],insideA=a.z<=near,insideB=b.z<=near;if(insideA)clipped.push(a);
    if(insideA!==insideB){const t=(near-a.z)/(b.z-a.z);clipped.push(a.clone().lerp(b,t));}}
  if(clipped.length<3)return;
  poly(clipped.map(a=>{a.applyMatrix4(camera.projectionMatrix);return [(a.x*.5+.5)*W,(.5-a.y*.5)*H];}),fill,stroke);
 }
 function line(a,b,color,width){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
 function shade(hex,k){const v=parseInt(hex.slice(1),16);return 'rgb('+[v>>16,(v>>8)&255,v&255].map(n=>Math.round(Math.min(255,n*k))).join(',')+')';}
 function height(d,off,side){const key=d+'|'+off+'|'+side;if(!heightCache.has(key))heightCache.set(key,landHeight(d,off,side,seedCache));return heightCache.get(key);}
 function ground(d,off,side){const key=d+'|'+off+'|'+side;if(!colorCache.has(key))colorCache.set(key,groundColor(d,off,side,seedCache));return colorCache.get(key);}
 function scenery(tile){
  const key=tile.index+':'+tile.lod;if(tileCache.has(key))return tileCache.get(key);
  const items=[],index=tile.index,count=tile.lod==='near'?[12,21,36,47,63][quality]:[5,8,12,14,18][quality];
  for(const side of [-1,1])for(let i=0;i<count;i++){
    const seed=index*461+i*17+side*113+seedCache,d=index*CHUNK+hash(seed)*CHUNK,off=4+hash(seed+1)*23;
    if(hash(seed+77)<=treeDensity(d))items.push({d,x:riverCenter(d)+side*(riverWidth(d)/2+off),y:Math.max(.15,height(d,off,side)-.28),s:.72+hash(seed+2)*1.35,variant:hash(seed+5)>.5,palm:stageAt(d)===1});
    if(i<6){const st=stageAt(d),off2=4+hash(seed+3)*17,x=riverCenter(d)+side*(riverWidth(d)/2+off2),y=height(d,off2,side);
    if(st===2)items.push({d,x,y,building:true,h:2+hash(seed+6)*8,w:1.5+hash(seed+3)*1.8});
    if(st===4&&riverWidth(d)/2>34)items.push({d,x:riverCenter(d)+side*(riverWidth(d)/2-4),y:0,ice:true,h:2+hash(seed)*4,w:2+hash(seed+3)*2});
    if(st===5&&i%3===0)items.push({d,x,y,base:true});}
  }
  for(const island of islandsForChunk(index))items.push({...island,island:true});
  const cd=index*CHUNK+CHUNK*.5;
  if(stageAt(cd)===1&&index%3===0&&riverWidth(cd)>110)items.push({d:cd,x:riverCenter(cd)+(index%2?1:-1)*36,carrier:true});
  tileCache.set(key,items);return items;
 }
 function strip(d0,d1,x0,x1,y0,y1,fill){polygon3([[x0(d0),y0(d0),d0],[x1(d0),y1(d0),d0],[x1(d1),y1(d1),d1],[x0(d1),y0(d1),d1]],fill);}
 function landStrip(d0,d1,x0,x1,y0,y1,fill){const a=[x0(d0),y0(d0),d0],b=[x1(d0),y1(d0),d0],c=[x1(d1),y1(d1),d1],d=[x0(d1),y0(d1),d1];polygon3([a,b,c,d],fill);}
 function tree(t){const {x,d,y,s}=t,base=point(x,y,d),top=point(x,y+s*3.1,d);if(top[2]>1||base[2]>1||base[0]<-W*.2||base[0]>W*1.2||base[1]>H*1.2)return;const w=Math.abs(point(x+s,y,d)[0]-base[0]);if(w<.6)return;
  const h=base[1]-top[1];
  if(t.palm&&groundedSprite('palm',base,h*1.35,w*2.9,1))return;
  if(h>4){
   ctx.save();ctx.globalAlpha=(1-weather.night*.65-weather.rain*.65)*.20;ctx.fillStyle='#192e20';ctx.beginPath();ctx.ellipse(base[0]+w*.34,base[1]+w*.11,Math.max(1,w*.86),Math.max(.65,w*.25),-.16,0,Math.PI*2);ctx.fill();ctx.restore();
   if(groundedSprite(t.variant?'pine':'spruce',base,h,w*2.08,1))return;
  }
  poly([[base[0]-w*.12,base[1]],[base[0]+w*.12,base[1]],[base[0]+w*.1,base[1]-(base[1]-top[1])*.35],[base[0]-w*.1,base[1]-(base[1]-top[1])*.35]],tint('#655743'));
  for(const [a,b] of [[.28,.82],[.52,1]]){const by=base[1]-h*a,ty=base[1]-h*b,ww=w*(a>.4?.66:.96);
    poly([[base[0],ty],[base[0]-ww,by],[base[0],by+ww*.22]],tint(t.variant?'#487451':'#345f49'));poly([[base[0],ty],[base[0],by+ww*.22],[base[0]+ww,by]],tint(t.variant?'#6c935b':'#507d53'));
  }
 }
 function block(x,y,d,w,h,l,top,side,front){const a=x-w/2,b=x+w/2,n=d-l/2,f=d+l/2;polygon3([[a,y,n],[a,y,f],[a,y+h,f],[a,y+h,n]],side);polygon3([[b,y,n],[b,y,f],[b,y+h,f],[b,y+h,n]],side);polygon3([[a,y,n],[b,y,n],[b,y+h,n],[a,y+h,n]],front);polygon3([[a,y+h,n],[b,y+h,n],[b,y+h,f],[a,y+h,f]],top);}
 function fighter(o,big=false){
  const scale=big?2.45:.90,y=o.y??(big?3.0:2.8),x=o.x,d=o.d,roll=Math.sin((o.flight||0)*2+(o.phase||0))*(big?.06:.16);
  const P=(u,h,z)=>point(x+(u*Math.cos(roll)-h*Math.sin(roll))*scale,y+(u*Math.sin(roll)+h*Math.cos(roll))*scale,d+z*scale);
  const a=(pts,fill,stroke)=>poly(pts.map(q=>P(...q)),fill,stroke);
  a([[-.20,0,-.57],[-2.08,0,-.28],[-2.00,0,.38],[-.35,0,.62],[.35,0,.62],[2,0,.38],[2.08,0,-.28],[.2,0,-.57]],big&&o.boss?'#'+o.boss.color.toString(16).padStart(6,'0'):big?'#a9674d':'#ba684a','#753c32');
  a([[-.13,.1,.78],[-.8,.12,1],[-.88,.12,1.42],[.88,.12,1.42],[.8,.12,1],[.13,.1,.78]],'#8f4b39');
  for(const side of [-1,1]){
    a([[side*.57,.05,-.8],[side*.91,.05,-.8],[side*.91,.05,.6],[side*.57,.05,.6]],'#3c4d48');
    a([[side*.38,.10,-.82],[side*1.1,.10,-.82],[side*1.1,.10,-.93],[side*.38,.10,-.93]],'#e3d8b8');
    a([[side*1.6,.02,-.26],[side*1.86,.02,-.26],[side*1.86,.02,.30],[side*1.6,.02,.30]],'#eed9b7');
  }
  a([[0,.19,-1.67],[-.31,.11,-.72],[-.31,.1,.8],[0,.1,1.48],[.31,.1,.8],[.31,.11,-.72]],big&&o.boss?'#'+o.boss.color.toString(16).padStart(6,'0'):big?'#b87e58':'#d18a61','#8f4b39');
  a([[0,.41,-.8],[-.22,.28,-.48],[-.16,.31,-.02],[.16,.31,-.02],[.22,.28,-.48]],'#314e57','#233d45');
  if(big){a([[-.25,.25,.1],[0,.42,-.22],[.25,.25,.1],[0,.25,.4]],o.boss?'#'+o.boss.accent.toString(16).padStart(6,'0'):'#ffc46a');}
 }
 function object(o){
  if(o.type==='fighter'||o.type==='boss'){fighter(o,o.type==='boss');return;}
  if(o.type==='power'){
   const q=point(o.x,2.4,o.d),r=Math.abs(point(o.x+1.25,2.4,o.d)[0]-q[0]);ctx.strokeStyle='#c2f4ff';ctx.fillStyle=o.kind==='shield'?'#ffcf76':'#66cef1';ctx.lineWidth=Math.max(1,r*.14);ctx.beginPath();ctx.arc(q[0],q[1],r,0,Math.PI*2);ctx.stroke();poly([[q[0],q[1]-r*.7],[q[0]+r*.7,q[1]],[q[0],q[1]+r*.7],[q[0]-r*.7,q[1]]],ctx.fillStyle);line([q[0]-r*.3,q[1]],[q[0]+r*.3,q[1]],'#e7faff',2);if(o.kind==='shield')line([q[0],q[1]-r*.3],[q[0],q[1]+r*.3],'#e7faff',2);return;
  }
  if(o.type==='fuel'){const q=point(o.x,.1,o.d),r=Math.abs(point(o.x+1.6,.1,o.d)[0]-q[0]);ctx.strokeStyle='#e7ffd1';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(q[0],q[1],r,r*.28,0,0,Math.PI*2);ctx.stroke();block(o.x,.1,o.d,2.1,.2,1.8,'#b9d0ba','#647a70','#536e62');for(const off of [-.47,.47])block(o.x+off,.3,o.d,.76,1.15,.85,'#ffe58f','#d18e2e','#efb849');let lab=point(o.x,2.2,o.d);if(r>5){ctx.font='800 '+Math.max(9,Math.min(17,r*.65))+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#153e32';ctx.fillRect(lab[0]-r*.9,lab[1]-12,r*1.8,16);ctx.fillStyle='#e6ffbd';ctx.fillText('FUEL',lab[0],lab[1]);}}
  else if(o.type==='bridge'){
   const parts=bridgeParts(o.width,o.gap).slice().sort((a,b)=>a.z-b.z||a.y-b.y);
   for(const v of parts){const col='#'+v.c.toString(16).padStart(6,'0'),C=Math.cos(v.r),S=Math.sin(v.r),corners=[];
    for(const z of [-1,1])for(const y of [-1,1])for(const x of [-1,1])corners.push([o.x+v.x+C*x*v.w/2-S*y*v.h/2,v.y+S*x*v.w/2+C*y*v.h/2,o.d+v.z+z*v.l/2]);
    // Depth-sorted faces, with near-plane clipping, retain a coherent bridge silhouette.
    for(const [ids,shade] of [[[0,1,3,2],.80],[[0,2,6,4],.76],[[1,5,7,3],.90],[[2,3,7,6],1],[[4,6,7,5],.69]])polygon3(ids.map(i=>corners[i]),groundShade(col,shade));
   }
  }
  else if(o.variant==='boat'){
   const base=point(o.x,0,o.d),top=point(o.x,1.7,o.d+1),w=Math.abs(point(o.x+1.15,0,o.d)[0]-base[0])*2;
   if(w>5){
    const t=getGame().elapsed;ctx.save();ctx.globalAlpha=.42;ctx.strokeStyle='#c6eee1';ctx.lineWidth=Math.max(.6,w*.045);
    for(const side of [-1,1]){const a=point(o.x+side*.4,.04,o.d-1),b=point(o.x+side*(1.4+.12*Math.sin(t*5)),.04,o.d-4.8);line(a,b,'#c6eee1',Math.max(.7,w*.04));}
    ctx.restore();if(groundedSprite('boat-impostor',base,Math.max(w*.75,base[1]-top[1]),w,1))return;
   }
   polygon3([[o.x-1,.25,o.d-1.6],[o.x+1,.25,o.d-1.6],[o.x+1,.25,o.d+.8],[o.x,.25,o.d+2],[o.x-1,.25,o.d+.8]],'#253f4c');block(o.x,.28,o.d,1.55,.37,2.4,'#e27953','#a34534','#b9523c');block(o.x,.65,o.d,.9,.55,.88,'#f8e6c6','#aab5a8','#a7c7c3');
  }
  else {block(o.x,2.2,o.d,2.2,.3,.85,'#d66845','#8c423e','#9b4b37');for(const side of [-1,1])block(o.x+side*1.05,2.1,o.d,.52,.45,.9,'#647d83','#263e45','#39545a');}
 }
 function aircraft(g){
  const x=g.x,d=g.d+(g.lead||0),y=g.y??2.8,roll=-(g.bank??g.vx*.052)+(g.roll>0?(1-g.roll/.85)*Math.PI*2:0);
  const P=(u,h,z)=>point(x+u*Math.cos(roll)-h*Math.sin(roll),y+u*Math.sin(roll)+h*Math.cos(roll),d-z);
  const a=(pts,fill,stroke)=>poly(pts.map(q=>P(...q)),g.ally&&["#ede7d4","#f6eee1","#e99952","#d98242"].includes(fill)?"#36bcff":fill,stroke);
  const shadow=point(x,.07,d);let r=Math.abs(point(x+2,.07,d)[0]-shadow[0]);ctx.fillStyle='#164c4b65';ctx.beginPath();ctx.ellipse(shadow[0],shadow[1],r,r*.45,0,0,Math.PI*2);ctx.fill();
  if(g.shield>0||g.roll>0){const q=point(x,y,d);const rr=Math.abs(point(x+2.55,y,d)[0]-q[0]);ctx.strokeStyle='#a0eaff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(q[0],q[1],rr,rr*.46,0,0,Math.PI*2);ctx.stroke();}
  const baseSprite=g.free?'aircraft-chase':'aircraft-top';
  const aircraftImage=!g.ally&&(sprite(baseSprite+controlPose(g).sprite)||sprite(baseSprite));
  if(aircraftImage){
   const center=point(x,y+.13,d),wing=point(x+2.35,y+.13,d),width=2*Math.abs(wing[0]-center[0]),[iw,ih]=assetDimensions(aircraftImage),height=width*ih/iw;
   if(width>2&&Number.isFinite(width)){
    ctx.save();ctx.translate(center[0],center[1]);ctx.rotate(-roll+cameraMotion(g,camera.aspect).roll);
    const boost=g.boostVisual||0;if(boost>.015){
     for(const side of [-1,1]){const x=side*width*.058,y=height*.36,L=width*(.12+.40*boost),r=width*.024;const gr=ctx.createLinearGradient(x,y,x,y+L);gr.addColorStop(0,'#fff5b9');gr.addColorStop(.17,'#ff9944e8');gr.addColorStop(.43,'#a5a1ffdb');gr.addColorStop(.76,'#6379ff80');gr.addColorStop(1,'#615aff00');ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=gr;for(const [spread,alpha,reach] of [[1.8,.17,1.08],[1.08,.38,1],[.50,.79,.78]]){const w=r*spread,len=L*reach;ctx.globalAlpha=boost*alpha;ctx.beginPath();ctx.moveTo(x-w,y);ctx.quadraticCurveTo(x-w*1.5,y+len*.30,x,y+len);ctx.quadraticCurveTo(x+w*1.5,y+len*.30,x+w,y);ctx.closePath();ctx.fill();}ctx.restore();}
    }
    ctx.drawImage(aircraftImage,-width/2,-height*.51,width,height);
    for(const side of [-1,1]){
     const ax=side*width*.058,ay=height*.39,rad=Math.max(1.2,width*.014);
     // The Blender collar and exhaust interior stay visible; add only subtle
     // dynamic hot air/glow, rather than a pair of solid orange discs.
     const fire=ctx.createRadialGradient(ax,ay,0,ax,ay,rad*1.7);
     fire.addColorStop(0,'#ffe3bd99');fire.addColorStop(.28,'#ffb66b66');fire.addColorStop(.63,'#aa70c940');fire.addColorStop(1,'#ff9b4500');
     ctx.save();ctx.globalAlpha=.78+.12*Math.sin(g.elapsed*23+side);ctx.globalCompositeOperation='screen';ctx.fillStyle=fire;ctx.translate(ax,ay);ctx.scale(.8,1.8);ctx.translate(-ax,-ay);ctx.fillRect(ax-rad*1.7,ay-rad*1.7,rad*3.4,rad*3.4);ctx.restore();
    }
    ctx.restore();return;
   }
  }
  if(g.free){
   for(const side of [-1,1]){
    const face=(pts,col)=>a(pts.map(([u,h,b])=>[side*u,h,b]),col,'#28374488');
    face([[.2,.15,-1.34],[2.35,.1,.51],[2.34,.1,.78],[.22,.13,.56]],side<0?'#88969f':'#697985');
    face([[.6,.15,.25],[2.25,.12,.58],[2.27,.12,.76],[.55,.14,.57]],'#465866');
    face([[2.31,.11,-.04],[2.37,.11,.25],[2.37,.11,1],[2.29,.11,1]],'#ccd6db');
    face([[0,.18,-2.36],[.36,.18,-.9],[.55,.11,1.42],[0,.36,1.5]],side<0?'#a1aeb7':'#637788');
    face([[.34,.12,.57],[1.24,.05,1.6],[1.16,.06,1.8],[.31,.17,1.48]],'#516474');
   }
   a([[0,.32,-1.77],[-.23,.43,-1],[-.2,.43,-.28],[0,.48,-.15],[.2,.43,-.28],[.23,.43,-1]],'#143543','#9dc4d8');
   for(const side of [-1,1]){
    a([[side*.26,.24,.14],[side*.48,1.04,.99],[side*.49,1.04,1.37],[side*.3,.24,1.51]],side<0?'#52616e':'#334655','#24313b');
    const [ax,ay]=P(side*.26,.04,1.63),rad=Math.hypot(...P(side*.26+.21,.04,1.63).slice(0,2).map((v,i)=>v-[ax,ay][i]));
    const fire=ctx.createRadialGradient(ax,ay,0,ax,ay,Math.max(1,rad));
    fire.addColorStop(0,'#fffada');fire.addColorStop(.32+.09*Math.sin(g.elapsed*40),'#ffb25d');fire.addColorStop(.7,'#be4d21');fire.addColorStop(.76,'#17202b');fire.addColorStop(1,'#46525f');
    ctx.fillStyle=fire;ctx.beginPath();ctx.arc(ax,ay,rad,0,Math.PI*2);ctx.fill();
   }
   return;
  }
  a([[-.24,0,-.8],[-2.2,0,.37],[-2.3,0,.78],[-.40,0,.60],[.40,0,.60],[2.3,0,.78],[2.2,0,.37],[.24,0,-.8]],'#ede7d4','#a6b0a7');
  for(const s of [-1,1]){a([[s*1.85,0,.40],[s*2.2,0,.37],[s*2.3,0,.78],[s*1.85,0,.73]],'#e99952');a([[s*.45,.0,.13],[s*.86,.0,.13],[s*.87,.0,1.15],[s*.43,.0,1.15]],'#284854');a([[s*.48,.02,.99],[s*.83,.02,.99],[s*.77,.02,1.55],[s*.55,.02,1.55]],'#ffc34c');}
  a([[-.32,.08,.8],[-1.0,.13,1.35],[-1.05,.13,1.66],[0,.13,1.41],[1.05,.13,1.66],[1.0,.13,1.35],[.32,.08,.8]],'#d98242');
  a([[0,.20,-1.92],[-.37,.18,-.78],[-.40,.12,.95],[0,.12,1.42],[.4,.12,.95],[.37,.18,-.78]],'#f6eee1','#adbdb4');
  a([[0,.20,-1.92],[-.28,.20,-1.13],[.28,.20,-1.13]],'#f0a158');
  a([[0,.51,-1.03],[-.24,.34,-.6],[-.19,.43,-.16],[.19,.43,-.16],[.24,.34,-.6]],'#236b79','#173e51');
  a([[0,.52,.8],[0,.74,1.25],[0,.12,1.58],[0,.12,.88]],'#e18b46');
 }
 const puffs=cloudMaps();
 let cells=[];
 function cloudPass(g,below){
  const turn=cameraMotion(g,camera.aspect),focal=H/(2*Math.tan(camera.fov*Math.PI/360));
  for(const a of cells){
   if((a.y<camera.position.y)!==below||a.f< -2)continue;
   const [x,y,z]=point(a.x+(g.free?0:g.x),a.y,g.d+a.f);
   const width=focal*a.w/(camera.position.z+a.f),height=width*.4167;
   if(z>1||x< -width||x>W+width||y< -height||y>H+height)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(turn.roll);
   ctx.globalAlpha=a.alpha*cfg.cover/100*(1-.82*weather.night-.52*weather.rain)*(below?.77:1);
   ctx.drawImage(sprite('cloud-volume')||puffs[a.variant],-width/2,-height/2,width,height);ctx.restore();
  }
 }
 function mountains(g){
  const region=g.free?regionIndex(g.x):stageAt(g.d);if(region===1)return;const panorama=sprite(['mountain-panorama','','city-panorama','mountain-panorama','ice-panorama','desert-panorama'][region]);
  if(panorama){
   const [east,north,yaw]=origin(g),horizon=point(0,0,g.d+300)[1],span=Math.max(W*2.0,H*3.4),h=H*(region===2?.28:region===5?.34:.44);
   const period=span*2,shift=((yaw/(Math.PI*2)*period+east*.15+north*.07)%period+period)%period;
   const base=horizon+Math.max(14,H*.094)-(g.free?Math.max(0,(g.y-8))*.70:0);
   ctx.save();ctx.globalAlpha=region===2?.92:.66-.16*weather.rain-.08*weather.night;
   for(let i=-1;i<=3;i++){const x=i*span-shift;ctx.save();if(i%2!==0){ctx.translate(x+span,0);ctx.scale(-1,1);ctx.drawImage(panorama,0,base-h,span,h)}else ctx.drawImage(panorama,x,base-h,span,h);ctx.restore()}
   ctx.restore();return;
  }
  const [x,z,yaw]=origin(g),half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.24;
  for(let l=0;l<3;l++){
   const pts=[[-W,H]];
   for(let i=0;i<=120;i++){
    const a=half*(i/60-1),d=290;
    pts.push(point(camera.position.x+Math.sin(a)*d,camera.position.y+d*ridge(l,yaw+a,x,z,camera.position.y),g.d+Math.cos(a)*d-camera.position.z));
   }
   pts.push([W*2,H]);
   const ridgePoints=pts.slice(1,-1),top=Math.min(...ridgePoints.map(p=>p[1])),bottom=H*.88,gradient=ctx.createLinearGradient(0,top,0,Math.max(top+1,bottom));
   gradient.addColorStop(0,palette([112-l*16,151-l*13,161-l*9],[44-l*7,60-l*7,89-l*7],[99-l*8,124-l*8,136-l*8]));
   gradient.addColorStop(1,palette([173-l*23,200-l*17,202-l*15],[63-l*9,83-l*8,108-l*6],[142-l*10,163-l*10,173-l*10]));
   poly(pts,gradient);
   if(l>0)for(let k=3;k<ridgePoints.length-3;k+=4){
    const p=ridgePoints[k],q=ridgePoints[k+2],r=ridgePoints[k-2];if(p[1]>Math.min(q[1],r[1])+6)continue;
    const run=(H-p[1])*(.15+.14*hash(k+l*51)),spread=4+hash(k*7+l)*12;
    ctx.globalAlpha=(.13+l*.045)*(1-weather.night*.6);poly([p,q,[p[0]+spread,p[1]+run]],'#294d57');ctx.globalAlpha=1;
   }
  }
 }
 function landscape(g){
  const c=Math.cos(g.yaw),s=Math.sin(g.yaw),region=regionIndex(g.x);
  const theme=weather.snow>.5?'snow':weather.dust>.5?'dust':weather.night>.5?'night':weather.dusk>.5?'dusk':weather.rain>.5?'rain':'day';
  const base=point(0,0,g.d+320)[1];
  ctx.save();ctx.beginPath();
  const far=320*Math.max(3,camera.aspect*2);
  for(const u of [-far,far]){const pt=point(u,0,g.d+320);ctx.lineTo(pt[0],pt[1])}
  ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.clip();
  ctx.fillStyle=region===1?palette([22,108,116],[16,39,68],[48,82,94]):region===4?palette([34,83,106],[16,39,68],[48,82,94]):palette([30,76,88],[16,39,68],[48,82,94]);ctx.fillRect(0,0,W,H);
  if(patterns[theme]){
   ctx.save();ctx.translate(W/2,base);ctx.rotate(cameraMotion(g,camera.aspect).roll);ctx.scale(.8,.32);ctx.rotate(g.yaw);ctx.translate(-g.x*3,g.z*3+g.elapsed*4);
   ctx.fillStyle=patterns[theme];ctx.globalAlpha=.39;ctx.fillRect(g.x*3-W*5,-g.z*3-g.elapsed*4-H*6,W*10,H*12);ctx.restore();
  }
  // Broad aerial reflection gradient on the water only (Canvas fallback).
  // WebGL uses the independent normal/Fresnel/reflection material instead.
  const reflected=ctx.createLinearGradient(0,Math.max(0,base-H*.22),0,H);
  reflected.addColorStop(0,'rgba(151,187,190,.43)');
  reflected.addColorStop(.24,'rgba(95,150,155,.12)');
  reflected.addColorStop(1,'rgba(22,65,68,.10)');
  ctx.globalAlpha=weather.day*(1-.55*weather.rain);ctx.fillStyle=reflected;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
  ctx.restore();
  const span=Math.max(.6,camera.aspect*Math.tan(camera.fov*Math.PI/360)*1.13),N=[28,38,48,58,66][quality];
  let prev;
  for(let f=305;f>=-12;f-=f>120?12:f>48?6:quality>=1?2:3){
   const row=[];
   for(let i=0;i<=N;i++){
    const u=(i/N*2-1)*span*(f+19+g.y*.48),x=g.x+c*u+s*f,z=g.z-s*u+c*f;
    const h=elevation(x,z);
    row.push({f,p:point(u,Math.max(h,0),g.d+f),h,x,z,u});
   }
   if(prev){const landMask=new Path2D(),canopyMask=new Path2D();let hasLand=false,hasCanopy=false;for(let i=0;i<N;i++){
    const a=row[i],b=row[i+1],e=prev[i],j=prev[i+1];
    if(Math.max(a.h,b.h,e.h,j.h)<0){
     if(f<85&&f> -8){
      const sparkle=.5+.5*Math.sin(a.x*1.8+a.z*2+g.elapsed*1.7);
      if(sparkle>.67){
       const mid=point(a.u,.08,g.d+f);
       const dx=H*.25/(camera.position.z+f);
       ctx.globalAlpha=(sparkle-.67)*.58*(1-weather.rain*.8)*(1-weather.night*.6);
       line(mid,[mid[0]+dx,mid[1]+dx*g.trail*.15],'#dafff7',1.25);
       ctx.globalAlpha=1;
      }
     }
     continue;
    }
    if(a.p[2]>1||b.p[2]>1||a.p[1]>H+300&&e.p[1]>H+300)continue;
    const h=(a.h+b.h+e.h+j.h)*.25;
    const shading=slopeLight(a.h,b.h,e.h,j.h,Math.abs(a.u-b.u),Math.abs(e.f-a.f),g.yaw);
    const land=terrainHex(a.x,a.z,h,shading.slope,weather.snow,weather.dust,regionIndex(a.x));
    const fill=groundShade(land,shading.light);
    ctx.globalAlpha=Math.max(.37,1-Math.max(0,f-80)/350);
    const vertices=[a,b,j,e],shore=[],contour=[];
    for(let k=0;k<4;k++){
     const v=vertices[k],w=vertices[(k+1)%4];
     if(v.h>=0)shore.push(v.p);
     if((v.h<0)!==(w.h<0)){
      const ratio=v.h/(v.h-w.h),p=point(v.u+ratio*(w.u-v.u),0,g.d+v.f+ratio*(w.f-v.f));
      shore.push(p);contour.push(p);
     }
    }
    if(shore.length>=3){poly(shore,fill,fill);if(h>1.1&&h<44&&region!==2&&f<(quality===0?92:230)&&f>-10&&shore.every(p=>Number.isFinite(p[0]+p[1]))){
      const forest=(region===0||region===1||region===3)&&quality>0&&f>15&&h>2.3&&shading.slope<1.2&&forestCoverage((a.x+b.x)*.5,(a.z+e.z)*.5)>.33;
      for(const mask of (forest?[landMask,canopyMask]:[landMask])){mask.moveTo(shore[0][0],shore[0][1]);for(let k=1;k<shore.length;k++)mask.lineTo(shore[k][0],shore[k][1]);mask.closePath();}hasLand=true;if(forest)hasCanopy=true;
    }}
    if(contour.length>=2&&f<75&&f>0){
     ctx.globalAlpha=(.22+.22*Math.sin(g.elapsed*1.7+a.x*.8))*Math.max(.12,1-f/100);
     line(contour[0],contour[1],weather.night>.5?'#90b0cc':'#e6f4df',Math.min(2.4,1+40/(f+20)));
    }
    ctx.globalAlpha=1;
   }
   if(!detailPattern&&detail.complete&&detail.naturalWidth)detailPattern=ctx.createPattern(detail,'repeat');if(!canopyPattern&&canopy.complete&&canopy.naturalWidth)canopyPattern=ctx.createPattern(canopy,'repeat');
   if(hasLand&&(detailPattern||patterns.terrain)){
    const arid=region===4||region===5,pat=arid?patterns.terrain:detailPattern,im=arid?images.terrain:detail;
    if(pat&&im.naturalWidth){const center=point(0,0,g.d+f),u=point(1,0,g.d+f),v=point(0,0,g.d+f+1),dx=Math.max(.5,Math.abs(u[0]-center[0]))*11/im.naturalWidth,dy=Math.max(.3,Math.abs(v[1]-center[1]))*11/im.naturalWidth;
    pat.setTransform(new DOMMatrix([dx,0,0,dy,center[0]-g.x*dx*im.naturalWidth/11,center[1]-g.z*dy*im.naturalWidth/11]));ctx.save();ctx.globalCompositeOperation=arid?'multiply':'source-over';ctx.globalAlpha=(arid?.25:.63)*Math.max(.1,1-Math.max(0,f)/250)*(1-weather.night*.6);ctx.fillStyle=pat;ctx.fill(landMask);ctx.restore();}
   }
   if(hasCanopy&&canopyPattern){
    const center=point(0,0,g.d+f),u=point(1,0,g.d+f),v=point(0,0,g.d+f+1),dx=Math.max(.35,Math.abs(u[0]-center[0]))*22/canopy.naturalWidth,dy=Math.max(.25,Math.abs(v[1]-center[1]))*22/canopy.naturalWidth;
    canopyPattern.setTransform(new DOMMatrix([dx,0,0,dy,center[0]-g.x*dx*canopy.naturalWidth/22,center[1]-g.z*dy*canopy.naturalWidth/22]));ctx.save();ctx.globalAlpha=.62*Math.min(1,Math.max(0,(f-15)/32))*Math.max(.22,1-f/330)*(1-weather.night*.62-weather.rain*.3);ctx.fillStyle=canopyPattern;ctx.fill(canopyMask);ctx.restore();
   }}

   prev=row;
  }
  const props=[];
  const step=[10,8.5,7.5,6.5,6][quality],radius=Math.ceil((quality<2?135:165)/step);
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   const ix=Math.floor(g.x/step)+i,iz=Math.floor(g.z/step)+j,k=ix*61+iz*29.31;
   const x=(ix+hash(k))*step,z=(iz+hash(k+1))*step,[u,f]=local(g,x,z);
   if(f< -6||Math.abs(u)>span*(f+15+g.y))continue;
   const h=elevation(x,z),kind=biomeProp(x,z,h,Math.abs(Math.floor(k)));
   if(!kind)continue;
   if(['palm','ice','mesa'].includes(kind)){props.push({x:u,y:kind==='ice'?Math.max(-.35,h):h,d:g.d+f,s:(kind==='ice'?1.6:1)*(.72+hash(k+2)*1.1),special:kind});continue;}
   if(h<1)continue;
   const house=kind==='house'||kind==='default'&&Math.sin(x*.031)+Math.cos(z*.035)>1.4&&h<7;
   if(!house&&(kind==='rock'||h>32||hash(k+9)>.28+.72*forestCoverage(x,z)))continue;
   props.push({x:u,y:h,d:g.d+f,s:.64+hash(k+2)*1.1,variant:hash(k+8)>.55,house});
   if(!house&&f<115&&f>-5&&forestCoverage(x,z)>.40){
    const count=[1,2,3,4,5][quality];
    for(let n=0;n<count;n++){
     const a=k+n*2.39,dist=2.2+hash(k+n*3)*3.2,xx=x+Math.sin(a)*dist,zz=z+Math.cos(a)*dist,hh=elevation(xx,zz);
     if(hh<1||hh>32)continue;const [su,sf]=local(g,xx,zz);if(sf< -5||Math.abs(su)>span*(sf+15+g.y))continue;
     props.push({x:su,y:hh,d:g.d+sf,s:.48+hash(k+n*7)*.9,variant:hash(k+n*17)>.56,house:false});
    }
   }
  }
  for(const a of props.sort((a,b)=>b.d-a.d)){
   if(a.special){const base=point(a.x,a.y,a.d),top=point(a.x,a.y+4.5*a.s,a.d),w=Math.abs(point(a.x+2*a.s,a.y,a.d)[0]-base[0])*2;groundedSprite(a.special==='ice'?'iceberg':a.special,base,base[1]-top[1],w);}
   else if(a.house){const base=point(a.x,a.y,a.d),top=point(a.x,a.y+3.8*a.s,a.d),w=Math.abs(point(a.x+2.2,a.y,a.d)[0]-base[0])*2;if(!groundedSprite('house-impostor',base,base[1]-top[1],w))block(a.x,a.y,a.d,3,3*a.s,3,'#db935f','#574e47','#eee3c5');}
   else if(weather.dust<.5)tree(a);
  }
  for(const b of landmarks(g.x,g.z,200).flatMap(o=>detailedLandmark(o,quality)).sort((a,b)=>local(g,b.x,b.z)[1]-local(g,a.x,a.z)[1])){
   const [x,f]=local(g,b.x,b.z);if(f< -6||Math.abs(x)>span*(f+19+g.y*.48)+Math.max(b.w,b.l)||b.t<.8&&f>(quality===0?45:110))continue;
   const col='#'+b.c.toString(16).padStart(6,'0'),camX=g.x+c*camera.position.x-s*camera.position.z,camZ=g.z-s*camera.position.x-c*camera.position.z;
   const P=(u,y,v)=>{const [w,z]=local(g,b.x+u*b.w,b.z+v*b.l);return point(w,b.y+b.t*y,g.d+z)};
   const a=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],top=a.map(([u,v])=>P(u,1,v)),bottom=a.map(([u,v])=>P(u,0,v));
   for(const i of [camZ<b.z?0:2,camX>b.x?1:3]){const j=(i+1)%4;poly([top[i],top[j],bottom[j],bottom[i]],groundShade(col,i%2?.7:.86))}
   if(camera.position.y>b.y+b.t*.5)poly(top,tint(col));
  }
  cloudPass(g,true);
  for(const o of g.objects){
   const [x,f]=local(g,o.x,o.d);
   if(f> -5)object({...o,x,d:g.d+f});
  }
  for(const b of [...g.shots,...g.hostile]){
   const [x,f]=local(g,b.x,b.d);if(f< -5)continue;
   if(b.rocket){const a=point(x,b.y,g.d+f),tail=point(x,b.y,g.d+f-3.1);line(a,tail,'#9278f199',5);line(a,point(x,b.y,g.d+f-.95),'#ffc36d',3);line(a,point(x,b.y,g.d+f+.65),'#fff2c4',2);}else line(point(x,b.y,g.d+f),point(x,b.y,g.d+f+1.6),b.speed?'#ff643a':'#fffba5',4);
  }
  // Draw the same solid portal faces as the GPU. Clip them at the near plane.
  const surfaces=[];
  for(const gate of passages(g.x,g.z,215)){
   for(const b of detailedPass(gate,quality)){
    const col='#'+b.c.toString(16).padStart(6,'0');
    const corner=(u,h,v)=>{const angle=b.r||0,X=u*b.w,Y=(h-.5)*b.t;const [w,z]=local(g,b.x+Math.cos(angle)*X-Math.sin(angle)*Y,b.z+v*b.l);return [w,b.y+b.t/2+Math.sin(angle)*X+Math.cos(angle)*Y,g.d+z]};
    const floor=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],upper=floor.map(([u,v])=>corner(u,1,v)),lower=floor.map(([u,v])=>corner(u,0,v));
    const add=(pts,light)=>surfaces.push({pts,col:groundShade(col,light),depth:pts.reduce((a,p)=>a+p[2],0)});
    const camX=g.x+Math.cos(g.yaw)*camera.position.x-Math.sin(g.yaw)*camera.position.z,camZ=g.z-Math.sin(g.yaw)*camera.position.x-Math.cos(g.yaw)*camera.position.z,angle=b.r||0;
    const dx=camX-b.x,dy=camera.position.y-b.y-b.t/2,rx=Math.cos(angle)*dx+Math.sin(angle)*dy,ry=-Math.sin(angle)*dx+Math.cos(angle)*dy;
    for(const i of [camZ<b.z?0:2,rx>0?1:3]){const j=(i+1)%4;add([upper[i],upper[j],lower[j],lower[i]],i%2?.72:.94)}
    if(ry>=0)add(upper,1);else add(lower,.52);
   }
  }
  for(const o of surfaces.sort((a,b)=>b.depth-a.depth))polygon3(o.pts,o.col);
  if(!g.crashTime){paintVapor(ctx,vapor(g,weather),g.elapsed,(x,y,z)=>{const [u,f]=local(g,x,z),p=point(u,y,g.d+f);return p[2]<1&&p[2]>0?[p[0],p[1],H/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(1,camera.position.z+f))]:null},quality);aircraft({...g,x:0});}
 }
 function render(){
  const g=getGame();weather=weatherForGame(g);if(seedCache!==g.scenerySeed){seedCache=g.scenerySeed;tileCache.clear();heightCache.clear();colorCache.clear();bursts=[];}if(heightCache.size>22000)heightCache.clear();if(colorCache.size>12000)colorCache.clear();camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,palette([52,109,160],[12,24,51],[67,85,103]));sky.addColorStop(.38,palette([160,193,211],[40,62,93],[135,155,164]));sky.addColorStop(1,palette([212,222,215],[68,83,106],[155,175,177]));ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  const horizon=point(0,0,g.d+300)[1];
  const yaw=g.yaw||0;
  const sunX=point(camera.position.x+Math.sin(-.24-yaw)*210,camera.position.y+50,g.d+Math.cos(-.24-yaw)*210)[0];
  const visible=Math.cos(-.24-yaw)>.1;
  if(weather.night>.005){ctx.globalAlpha=weather.night;for(let i=0;i<115;i++){const x=hash(i*57)*W,y=hash(i*109)*Math.max(1,horizon*.93);ctx.fillStyle=i%6?'#c5dbff':'#fff9de';ctx.fillRect(x,y,i%6?1:1.8,i%6?1:1.8);}const mx=visible?sunX:-200,my=Math.max(50,horizon*.38);let mo=ctx.createRadialGradient(mx,my,2,mx,my,65);mo.addColorStop(0,'#e1efff');mo.addColorStop(.22,'#bbd4ffdd');mo.addColorStop(1,'#93b7ff00');ctx.fillStyle=mo;ctx.fillRect(mx-65,my-65,130,130);ctx.fillStyle='#e7f1ff';ctx.beginPath();ctx.arc(mx,my,13,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
  if(weather.day>.05){const sx=visible?sunX:-200,sy=Math.max(30,horizon*(.22+weather.dusk*.51)),rad=Math.min(170,W*.2);const sun=ctx.createRadialGradient(sx,sy,5,sx,sy,rad);sun.addColorStop(0,'#fffdeccd');sun.addColorStop(.18,weather.dusk>.5?'#ff9b5470':'#fff5d770');sun.addColorStop(1,'#fff8dd00');ctx.globalAlpha=weather.day;ctx.fillStyle=sun;ctx.fillRect(sx-rad,sy-rad,2*rad,2*rad);ctx.globalAlpha=1;}
  if(images.clouds.complete&&images.clouds.naturalWidth){ctx.save();ctx.globalAlpha=.74*weather.day+.13*weather.night+.48*weather.rain;const [east,north,yaw]=origin(g);
   const xoff=((g.elapsed*1.7+W*(yaw/Math.PI+.0007*east))%W+W)%W;const h=Math.max(120,horizon*1.22);ctx.drawImage(images.clouds,-xoff,-h*.19,W,h);ctx.drawImage(images.clouds,W-xoff,-h*.19,W,h);ctx.restore();}
  if(weather.snow>.03){ctx.globalAlpha=weather.snow*.58;for(let layer=0;layer<3;layer++){const gr=ctx.createLinearGradient(0,horizon*.12,0,horizon*.7);gr.addColorStop(0,'#5bf2ca00');gr.addColorStop(.55,layer===2?'#b7b6ff70':'#5bf2bfa0');gr.addColorStop(1,'#5bf2ca00');const pts=[];for(let i=0;i<=40;i++)pts.push([W*i/40,horizon*(.22+layer*.08+.07*Math.sin(i*.27+g.elapsed*.1))]);for(let i=40;i>=0;i--)pts.push([W*i/40,horizon*(.53+layer*.05+.08*Math.sin(i*.27+g.elapsed*.1))]);poly(pts,gr);}ctx.globalAlpha=1;}
  cells=(cfg.cloud?cloudField(g,quality):[]).sort((a,b)=>b.f-a.f);
  cloudPass(g,false);mountains(g);
  if(g.free)return landscape(g);
  const minD=g.d-Math.min(11,camera.position.z-3),maxD=g.d+270;
  const step=[8,5,3,3,2][quality];let start=Math.floor(minD/step)*step, end=Math.ceil(maxD/step)*step;
  const all=[];
  const plan=chunkPlan(g.d),wanted=new Set(plan.map(t=>t.index+':'+t.lod));
  for(const key of tileCache.keys())if(!wanted.has(key))tileCache.delete(key);
  for(const tile of plan)for(const item of scenery(tile))if(item.d>=minD&&item.d<=maxD)all.push(item);
  bursts=bursts.filter(b=>g.elapsed>=b.time&&g.elapsed-b.time<b.style.time);
  for(const b of bursts)if(b.d>minD&&b.d<maxD)all.push({...b,burst:true});
  for(const o of g.objects)if(o.d>minD&&o.d<maxD)all.push({...o,object:true});
  for(const s of [...g.shots,...g.hostile])if(s.d>minD&&s.d<maxD)all.push({...s,shot:true});
  all.sort((a,b)=>b.d-a.d);let ai=0;
  // Ground strips are painted from far to near with objects in corresponding depth ranges.
  for(let d1=end;d1>start;d1-=step){
    const d0=d1-step;const w=d=>riverWidth(d)/2,c=d=>riverCenter(d),flat=()=>0;
    for(const side of [-1,1]){
     const offsets=quality===0?[0,2,6,14,30,60,110,170,235]:[0,.8,2,4,7,12,20,32,48,70,100,124,170,235];
     for(let i=offsets.length-2;i>=0;i--){
      const a=offsets[i],b=offsets[i+1],xa=d=>c(d)+side*(w(d)+a),xb=d=>c(d)+side*(w(d)+b);
      const base=ground(d0,(a+b)*.5,side);
      landStrip(d0,d1,xa,xb,d=>height(d,a,side),d=>height(d,b,side),groundShade(base,.96+hash(d0*2+i*19+side*13)*.05));
      if(i>=2&&d0-g.d<[18,45,82,125,155][quality]&&(detailPattern||patterns.terrain)){
        const md=(d0+d1)/2,off=(a+b)/2,xc=c(md)+side*(w(md)+off),yy=height(md,off,side),p=point(xc,yy,md),px=point(xc+1,yy,md),pz=point(xc,yy,md+1),dx=px[0]-p[0],dy=pz[1]-p[1],useMeadow=detailPattern&&weather.snow<.4&&weather.dust<.4&&i<8,size=useMeadow?detail.naturalWidth:images.terrain.naturalWidth,pat=useMeadow?detailPattern:patterns.terrain;
        if(pat&&dx>.01&&Math.abs(dy)>.01){pat.setTransform(new DOMMatrix([dx*10/size,0,0,dy*10/size,p[0]-xc*dx,p[1]-md*dy]));ctx.globalCompositeOperation=useMeadow?'soft-light':'multiply';ctx.globalAlpha=useMeadow?.68:.38;landStrip(d0,d1,xa,xb,d=>height(d,a,side),d=>height(d,b,side),pat);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
      }

     }
    }
    const mid=d0+step*.5,sea=coastFactor(mid),near=mid-g.d;
    // Render the repeating original wave texture through the Three.js camera.
    // The texture scale changes continuously with depth, giving small distant
    // waves, broad near waves and a seamless world-space current.
    for(const [a,b] of near<44?[[d0,d0+step*.5],[d0+step*.5,d1]]:[[d0,d1]]){
      const md=(a+b)/2,origin=point(0,0,md),xp=point(1,0,md),zp=point(0,0,md+.65);
      const dx=xp[0]-origin[0],dy=(zp[1]-origin[1])/.65;
      if(dx<=0||Math.abs(dy)<.00001)continue;
      const left=point(c(md)-w(md),0,md),right=point(c(md)+w(md),0,md);
      const base=palette([31,105,125],[17,53,85],[62,102,108]);
      strip(a-.014,b+.014,d=>c(d)-w(d),d=>c(d)+w(d),flat,flat,base);
      const scale=30;
      for(const k of ['day','night','rain','dusk','snow','dust']){const pattern=patterns[k],weight=weather[k];if(!pattern||weight<.025)continue;
        const sz=images[k].naturalWidth,tx=origin[0]+((g.elapsed*.26)%scale)*dx,ty=origin[1]-(((md+g.elapsed*.51)%scale)+scale)%scale*dy;
        pattern.setTransform(new DOMMatrix([dx*scale/sz,0,0,dy*scale/sz,tx,ty]));ctx.globalAlpha=weight*.76;
        strip(a-.014,b+.014,d=>c(d)-w(d),d=>c(d)+w(d),flat,flat,pattern);
      }
      ctx.globalAlpha=1;
      if(weather.dusk>.02&&right[0]>left[0]){
       const sx=visible?sunX:-200+Math.sin(md*.21+g.elapsed*.62)*W*.018,spread=18+Math.max(0,125-near)*1.25;
       const shine=ctx.createLinearGradient(sx-spread,0,sx+spread,0);shine.addColorStop(0,'#ffd89900');shine.addColorStop(.5,'#ffb96a66');shine.addColorStop(1,'#ffd89900');
       ctx.globalAlpha=weather.dusk*(.36+hash(Math.floor(md*3))*.22);strip(a,b,d=>c(d)-w(d),d=>c(d)+w(d),flat,flat,shine);ctx.globalAlpha=1;
      }
      // Reflected green slopes, cool sky at the horizon, plus shallow shore water.
      if(right[0]>left[0]){
        const gr=ctx.createLinearGradient(left[0],0,right[0],0);
        const shallow=cssColor([88,192,161],[37,88,110],[101,154,144],weather);
        gr.addColorStop(0,shallow);gr.addColorStop(.14,'#5daaaa00');gr.addColorStop(.86,'#5daaaa00');gr.addColorStop(1,shallow);
        ctx.globalAlpha=.45*(1-sea*.60);strip(a,b,d=>c(d)-w(d),d=>c(d)+w(d),flat,flat,gr);ctx.globalAlpha=1;
      }
    }
    const fogA=Math.max(0,Math.min(.48,(near-75)/420))*(1+weather.rain*.40);
    if(fogA>.01){ctx.globalAlpha=fogA;strip(d0,d1,d=>c(d)-w(d),d=>c(d)+w(d),flat,flat,palette([183,218,217],[42,62,92],[121,153,159]));ctx.globalAlpha=1;}
    // Uneven foam streaks trace the banks instead of hard geometric outlines.
    for(const side of [-1,1]){
     const foam=(d)=>.10+.08*Math.sin(d*1.48+g.elapsed*1.7);
     if(hash(d0*23+side*2)>.12)strip(d0,d1,d=>c(d)+side*(w(d)-foam(d)),d=>c(d)+side*w(d),()=>.015,()=>.015,weather.night>.55?'#9ccfde7a':'#d7f0dbba');
    }
    while(ai<all.length&&all[ai].d>=d0){const o=all[ai++];if(o.shot){const a=point(o.x,2.65,o.d-.8),b=point(o.x,2.65,o.d+.8);if(o.rocket){line(point(o.x,2.65,o.d-3.6),b,'#9278f199',5);line(a,b,'#ffc36d',4);line(a,b,'#fff2c4',1);}else line(a,b,o.speed?'#ff8059':'#fff4a8',o.speed?4:3);if(o.speed)line(a,b,'#ffded0',1);}
    else if(o.object)object(o);
    else if(o.carrier){block(o.x,.25,o.d,5.5,1.0,21,'#8e999b','#374b53','#4e6165');block(o.x+1.75,1.25,o.d+2.7,1.2,1.4,3.8,'#929da0','#435961','#586b71');for(let i=0;i<8;i++){const q=point(o.x,1.3,o.d-8+i*2.35),r=point(o.x,1.3,o.d-7.5+i*2.35);line(q,r,'#e3e5c4',1.8);}}
    else if(o.building){block(o.x,o.y,o.d,o.w,o.h,o.w,'#84939b','#364954','#516873');for(let z=0;z<3;z++)for(const u of [-.24,.24]){const xx=o.x+o.w*u,yy=o.y+o.h*(.3+z*.22),p=point(xx,yy,o.d-o.w/2-.02);ctx.fillStyle='#ffce78';ctx.fillRect(p[0]-1.2,p[1]-1,2.4,2.2);}}
    else if(o.ice){const q=point(o.x,0,o.d),topS=point(o.x,o.h,o.d),width=Math.abs(point(o.x+o.w,0,o.d)[0]-q[0])*2;if(groundedSprite('iceberg',q,q[1]-topS[1],width,1))continue;const a=point(o.x-o.w,0,o.d),b=point(o.x+o.w,0,o.d),top=point(o.x,o.h,o.d);poly([a,top,q],'#cbe8ef');poly([top,b,q],'#76b4c6');}
    else if(o.base){const b=point(o.x,o.y,o.d),t=point(o.x,o.y+5,o.d),w=Math.abs(point(o.x+1.6,o.y,o.d)[0]-b[0])*2;if(groundedSprite('mesa',b,b[1]-t[1],w,1))continue;block(o.x,o.y,o.d,2.3,1.4,2.3,'#c7ab82','#816247','#a08058');block(o.x,o.y+1.4,o.d,2.7,.15,2.7,'#e1bd87','#8f704f','#a98c65');}

    else if(o.island){const q=point(o.x,.1,o.d),rx=Math.abs(point(o.x+o.r,.1,o.d)[0]-q[0]);const st=stageAt(o.d);ctx.fillStyle=st===4?'#b9dbe5':st===5?'#ddb078':'#c8bb8c';ctx.beginPath();ctx.ellipse(q[0],q[1],rx,rx*.40,0,0,Math.PI*2);ctx.fill();const top=point(o.x,o.h,o.d);poly([[q[0]-rx*.77,q[1]],[top[0]-rx*.23,top[1]+rx*.1],[top[0]+rx*.25,top[1]],[q[0]+rx*.77,q[1]],[q[0],q[1]+rx*.2]],st===4?'#dcebf0':st===5?'#ba8e57':'#6b8d55');if(st!==4&&st!==5)tree({x:o.x,d:o.d,y:o.h,s:.9,variant:true});}
    else if(o.burst){
      const st=o.style,age=(g.elapsed-o.time)/st.time,yy=o.kind==='boat'||o.kind==='bridge'?1.0:2.8;
      if(age>=1)continue;
      const center=point(o.x,yy,o.d),scale=Math.abs(point(o.x+st.radius,yy,o.d)[0]-center[0]),rad=Math.max(4,scale*(.27+age*.88));
      if(age<.36){const glow=ctx.createRadialGradient(center[0],center[1],0,center[0],center[1],rad);glow.addColorStop(0,st.core);glow.addColorStop(.22,st.hot+'de');glow.addColorStop(.5,st.edge+'62');glow.addColorStop(1,st.edge+'00');ctx.globalAlpha=1-age/.36;ctx.fillStyle=glow;ctx.fillRect(center[0]-rad,center[1]-rad,2*rad,2*rad);ctx.globalAlpha=1;}
      ctx.globalAlpha=(1-age)*.55;ctx.strokeStyle=st.hot;ctx.lineWidth=Math.max(.6,scale*.018);ctx.beginPath();ctx.ellipse(center[0],center[1],Math.max(1,scale*age),Math.max(1,scale*age*(o.kind==='boat'?.26:.48)),0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
      ctx.globalCompositeOperation='lighter';for(const spark of o.data){
       const a=Math.min(1,age/spark.life),tail=Math.max(0,a-.20*(1-age));if(a>=1)continue;
       const gravity=o.kind==='boat'?3:.45;
       const q=point(o.x+spark.x*a,yy+spark.y*a-gravity*a*a,o.d+spark.z*a),back=point(o.x+spark.x*tail,yy+spark.y*tail-gravity*tail*tail,o.d+spark.z*tail);
       ctx.globalAlpha=Math.max(0,1-a)*.95;line(q,back,spark.shade,Math.max(.7,Math.min(3,scale*.016)));ctx.fillStyle=st.core;ctx.fillRect(q[0]-.6,q[1]-.6,1.3,1.3);
      }ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    }
    else tree(o);}
  }
  if(g.other)aircraft({...g.other,d:g.d,ally:true});paintVapor(ctx,vapor(g,weather),g.elapsed,(x,y,z)=>{const p=point(x,y,z);return p[2]<1&&p[2]>0?[p[0],p[1],H/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(1,camera.position.z+z-g.d))]:null},quality);aircraft(g);
 }
 return {domElement:canvas,setQuality:q=>{quality=q;tileCache.clear()},setPixelRatio:r=>{dpr=Math.min(r,1.25)},setSize:size,render,burst:(x,d,time,kind='fighter')=>bursts.push({x,d,time,kind,style:effectStyle(kind),data:particles(kind,Math.floor(d*7))})};
}
