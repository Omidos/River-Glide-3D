import {regionIndex} from "@@biomes.js@@";
import {stageAt} from "@@campaign.js@@";
import {spriteAsset} from "@@environment-art.js@@";
import {hash,clamp} from "@@engine.js@@";
export function followTurn(g,dt,steer){
 // Roll before turning. The camera follows the bank with a longer time constant.
 g.turn+=(steer-g.turn)*(-Math.expm1(-(steer===0?6.6:5.8)*dt));
 g.vx=g.turn*13;
 g.bank=g.turn*(.83+.08*Math.min(1,g.speed/25));
 const desired=g.turn*(.92+.19*Math.abs(g.turn));
 g.yawRate+=(desired-g.yawRate)*(-Math.expm1(-9*dt));
 g.yaw+=g.yawRate*dt;
 g.trail+=(g.bank-g.trail)*(-Math.expm1(-4.3*dt));
}
export function cameraMotion(g,aspect){
 const bank=g.free?g.bank:g.vx*.052,trail=g.free?g.trail:bank,gain=clamp(aspect,.45,1);
 return {bank,roll:g.other?0:-trail*.155,side:gain*(trail*2.15+(bank-trail)*2.8),lead:gain*bank*3.1};
}
export function origin(g){return g.free?[g.x,g.z,g.yaw]:[g.x,g.d,0]}
// Advect two world-anchored cloud layers. Fade cells before recycling them.
export function cloudField(g,quality){
 const [x,z,yaw]=origin(g),c=Math.cos(yaw),s=Math.sin(yaw),clouds=[];
 for(let layer=0;layer<2;layer++){
  const spacing=layer?190:150,wind=g.elapsed*(layer?1.8:1.04);
  const a=Math.floor((x-wind)/spacing),b=Math.floor((z+wind*.26)/spacing);
  for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
   const id=i*137.73+j*57.17+layer*718.8;
   if(hash(id+9)<.48)continue; // fewer clouds (Omid: too many, phone hot)
   const dx=(i+.18+.64*hash(id))*spacing+wind-x;
   const dz=(j+.16+.68*hash(id+1))*spacing-wind*.26-z;
   const range=Math.hypot(dx,dz);
   if(range>=302)continue;
   const cx=dx*c-dz*s,f=dx*s+dz*c;
   const y=(layer?86:26)+hash(id+2)*(layer?26:17);
   const width=(layer?118:74)*(.72+hash(id+3)*.65);
   const opacity=clamp((302-range)/82,0,1)*clamp((Math.hypot(range,y-(g.y??3))-5)/39,0,1);
   if(!opacity)continue;
   const n=quality<1?1:quality<2?2:quality<4?2:3; // puff budget cut, spend on graphics
   for(let k=0;k<n;k++){
    const u=k===0?0:(hash(id+7*k)-.5)*width*.85;
    const v=k===0?0:width*(hash(id+13*k)-.5)*.55;
    const lift=k===0?0:(hash(id+19*k)-.35)*width*.16;
    clouds.push({x:cx+u*c-v*s,f:f+u*s+v*c,y:y+lift,w:width*(k===0?1:.42+hash(id+23*k)*.38),
     alpha:opacity*(k===0?.85:.45+hash(id+29*k)*.28),variant:Math.floor(hash(id+11+k)*3),range});
   }
  }
 }
 return clouds;
}
export function cloudMaps(){
 return [0,1,2].map(seed=>{
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=160;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<120;i++){
   const k=i+seed*167,u=hash(k*3)-.5,x=192+u*290;
   const bulge=1-3.1*u*u;
   const y=108-(i/120)*bulge*(34+28*hash(k*3+1));
   const r=(12+hash(k*3+2)*32)*(.56+bulge*.54);
   const grad=ctx.createRadialGradient(x,y,0,x,y,r);
   const shade=i<44?'126,148,176':i<84?'205,218,230':'255,246,230';
   grad.addColorStop(0,'rgba('+shade+',.74)');grad.addColorStop(.55,'rgba('+shade+',.44)');grad.addColorStop(1,'rgba('+shade+',0)');
   ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  return canvas;
 });
}
export function createClouds(scene,T){
 const maps=cloudMaps().map(canvas=>{const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex});
 const sprites=[];let realisticCloud=null,cloudReady=false;const url=spriteAsset('cloud-volume');if(url){realisticCloud=new T.TextureLoader().load(url,()=>{cloudReady=true});realisticCloud.colorSpace=T.SRGBColorSpace;}
 return (g,q,w,tilt,cover=1,rig=null,fog=null)=>{
  const cells=cover?cloudField(g,q):[];
  for(let i=0;i<Math.max(sprites.length,cells.length);i++){
   const p=cells[i];
   if(!p){sprites[i].visible=false;continue}
   if(!sprites[i]){
    const sprite=new T.Sprite(new T.SpriteMaterial({depthWrite:false,transparent:true,fog:false}));
    sprites.push(sprite);scene.add(sprite);
   }
   const o=sprites[i],m=o.material;
   o.visible=true;o.position.set(p.x,p.y,-p.f);o.scale.set(p.w,p.w*.4167,1);
   m.rotation=-tilt;const next=cloudReady?realisticCloud:maps[p.variant];if(m.map!==next){m.map=next;m.needsUpdate=true}m.opacity=p.alpha*cover;
   if(rig){const fade=Math.min(1,Math.max(0,(p.range-90)/210))*.55;
    const lit=rig.cloudLit,fg=fog?[fog.r,fog.g,fog.b]:rig.fog;
    m.color.setRGB(lit[0]+(fg[0]-lit[0])*fade,lit[1]+(fg[1]-lit[1])*fade,lit[2]+(fg[2]-lit[2])*fade);}
   else{const light=1-.77*w.night-.48*w.rain;
    m.color.setRGB(light,light*(1-.38*w.dusk),light*(1-.57*w.dusk)+.15*w.night);}
  }
 }
}
// Project progressively more distant terrain onto the outer scenery rings.
export function ridge(layer,angle,x,z,altitude){
 const d=[1280,710,405][layer],a=x/d+Math.sin(angle),b=z/d+Math.cos(angle);
 // Alpine lesson: one hero peak on the far ring (Matterhorn silhouette)
 // plus aerial-perspective layering sells real-mountain scale.
 const hero=layer===0?.16*Math.pow(Math.max(0,Math.sin(3*a+1.7)*Math.cos(2*b-.6)),6):0;
 return .175-.052*layer-altitude/d+.058*Math.sin(12*a+4*b+layer)+.044*Math.cos(18*b-6*a)
   +.022*Math.sin(45*a+38*b)+.009*Math.cos(117*b+66*a)+hero;
}
export function createHorizon(scene,T){
 const n=224;
 const ranges=[0,1,2].map(layer=>{
  const geometry=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array((n+1)*6),3);
  const indices=[];
  for(let i=0;i<n;i++){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2)}
  geometry.setAttribute('position',points);geometry.setAttribute('color',new T.BufferAttribute(new Float32Array((n+1)*6),3));geometry.setIndex(indices);
  const m=new T.MeshBasicMaterial({fog:false,side:T.DoubleSide,vertexColors:true});
  const mesh=new T.Mesh(geometry,m);mesh.frustumCulled=false;scene.add(mesh);return mesh;
 });
 const tint=new T.Color();let mountain=null;const textures=new Map(),loaded=new Set();
 for(const name of ['mountain-panorama','city-panorama','ice-panorama','desert-panorama']){const image=spriteAsset(name);if(!image)continue;const map=new T.TextureLoader().load(image,()=>loaded.add(name));map.colorSpace=T.SRGBColorSpace;map.wrapS=T.MirroredRepeatWrapping;map.repeat.x=3;map.anisotropy=4;textures.set(name,map);}
 if(textures.size){mountain=new T.Mesh(new T.CylinderGeometry(435,435,205,128,1,true),new T.MeshBasicMaterial({map:textures.get('mountain-panorama'),side:T.DoubleSide,transparent:true,depthWrite:false,alphaTest:.03,fog:false,opacity:.9}));mountain.visible=false;mountain.frustumCulled=false;mountain.renderOrder=-5;scene.add(mountain);}
 return (g,w,camera,fog)=>{
  const region=g.free?regionIndex(g.x):stageAt(g.d),name=['mountain-panorama',null,'city-panorama','mountain-panorama','ice-panorama','desert-panorama'][region];
  if(region===1){if(mountain)mountain.visible=false;for(const m of ranges)m.visible=false;return;}
  if(mountain&&loaded.has(name)){const map=textures.get(name);if(mountain.material.map!==map){mountain.material.map=map;mountain.material.needsUpdate=true;}mountain.visible=true;mountain.position.copy(camera.position);mountain.position.y+=region===2?18:45-(g.free?Math.max(0,g.y-8)*.65:0);mountain.scale.y=region===2?.62:1;
   mountain.rotation.y=origin(g)[2];mountain.material.color.copy(new T.Color(0xffffff)).lerp(fog,region===2?.10:.30+w.rain*.30+w.night*.40);mountain.material.opacity=.96-w.rain*.12;for(const m of ranges)m.visible=false;return;}
  if(mountain)mountain.visible=false;for(const m of ranges)m.visible=true;
  const [x,z,yaw]=origin(g);
  ranges.forEach((mesh,l)=>{
   const p=mesh.geometry.attributes.position,colors=mesh.geometry.attributes.color,d=445-l*26;
   for(let i=0;i<=n;i++){
    const a=2*Math.PI*i/n,u=Math.sin(a)*d,v=-Math.cos(a)*d;
    p.setXYZ(i*2,u,d*ridge(l,a,x,z,camera.position.y),v);
    p.setXYZ(i*2+1,u,-130,v);const slope=ridge(l,a+.012,x,z,camera.position.y)-ridge(l,a-.012,x,z,camera.position.y),shade=1+Math.max(-.18,Math.min(.16,slope*2.2)),snow=Math.max(0,Math.min(1,(ridge(l,a,x,z,camera.position.y)-.10)*7));colors.setXYZ(i*2,shade*(.92+.5*snow),shade*(.95+.45*snow),shade*(1+.42*snow));colors.setXYZ(i*2+1,1.20,1.23,1.23);
   }
   p.needsUpdate=true;colors.needsUpdate=true;
   mesh.rotation.y=yaw;mesh.position.copy(camera.position);
   mesh.material.color.copy(fog).lerp(tint.set(0x1d4453),([.13,.30,.50][l])*(1-.55*w.rain)*(1-.5*w.night))
    .lerp(tint.set(0xcfe7ef),w.snow*.45);
  });
 };
}
