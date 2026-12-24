/* Off-browser raster regression using actual Canvas2D backing and Three math.
   Requires @napi-rs/canvas. No browser/physical GPU claims. */
const C=require('@napi-rs/canvas'),fs=require('fs'),path=require('path'),os=require('os'),{pathToFileURL}=require('url'),{performance}=require('perf_hooks');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'docs/canvas-review.png'),mobile=process.argv.includes('--mobile');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'river-render-'));
fs.writeFileSync(path.join(temp,'package.json'),'{"type":"module"}');
function copy(src,dst){fs.mkdirSync(dst,{recursive:true});for(const e of fs.readdirSync(src,{withFileTypes:true})){const p=path.join(src,e.name),q=path.join(dst,e.name);if(e.isDirectory())copy(p,q);else if(e.name.endsWith('.js'))fs.writeFileSync(q,fs.readFileSync(p,'utf8').replace(/@@([a-z0-9._/-]+)@@/gi,(_,n)=>{const a=path.relative(path.dirname(q),path.join(temp,n));return a.startsWith('.')?a:'./'+a}));}}
function assets(dir,prefix=''){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())assets(p,prefix+e.name+'/');else if(/\.(webp|png|glb|wav|jpg)$/i.test(e.name)){let kind=e.name.endsWith('.glb')?'model/gltf-binary':e.name.endsWith('.webp')?'image/webp':e.name.endsWith('.png')?'image/png':'application/octet-stream';global.rgAssets['./'+prefix+e.name]='data:'+kind+';base64,'+fs.readFileSync(p).toString('base64')}}}
global.Image=C.Image;global.Path2D=C.Path2D;global.DOMMatrix=C.DOMMatrix;global.document={createElement(type){if(type!=='canvas')throw Error(type);const c=C.createCanvas(1,1);c.style={};return c;}};global.rgAssets={};global.matchMedia=()=>({matches:false});
(async()=>{try{
 copy(path.join(root,'src'),temp);assets(path.join(root,'assets'));
 const imp=async n=>import(pathToFileURL(path.join(temp,n)).href);
 const T=await imp('vendor/three.module.min.js');const {startFlight,fly,elevation}=await imp('flight.js');const {createGame,stepGame,riverCenter,coastFactor}=await imp('engine.js');
 const {softwareRenderer}=await imp('software-renderer.js');const {cameraMotion}=await imp('atmosphere.js');let g,canvas;const view={append(val){canvas=val}};
 const quality=Number(process.argv.find(a=>a.startsWith('--quality='))?.split('=')[1]||2);const W=mobile?390:1100,H=mobile?844:700,camera=new T.PerspectiveCamera(mobile?76:62,W/H,.1,375);const renderer=softwareRenderer(view,camera,()=>g);renderer.setPixelRatio(1);renderer.setSize(W,H);renderer.setQuality(quality);
 await new Promise(r=>setTimeout(r,1800));
 const allRegions=process.argv.includes('--regions'),riverRegions=process.argv.includes('--river-regions'),modes=allRegions||riverRegions?[1,2,3,4,5,6]:['open','peace','river'],timings=[];
 for(const mode of modes){
  g=riverRegions?createGame('relaxed',mode):allRegions?startFlight('relaxed',mode,true):mode==='river'?createGame('relaxed',1):startFlight('relaxed',1,mode==='peace');
  for(let n=0;n<450;n++)(g.free?fly:stepGame)(g,1/90,{});
  function position(){
   if(g.free){const back=Math.max(mobile?14:7.1,4.7/(.69*Math.tan(camera.fov*Math.PI/360)*camera.aspect));const rise=Math.min(8,back*.46),rear=elevation(g.x-back*Math.sin(g.yaw),g.z-back*Math.cos(g.yaw));camera.position.set(0,Math.max(rear+2.6,g.y+rise),back);const m=cameraMotion(g,camera.aspect);camera.position.x=m.side;camera.lookAt(m.lead,g.y+rise-(back+34)*.203+g.climb*4,-34);camera.rotateZ(m.roll)}
   else {const x=riverCenter(g.d);camera.position.set(x,mobile?22:16.5,mobile?26:19);camera.lookAt(x+.12*(riverCenter(g.d+44)-x),0,-29);}
  }
  position();renderer.render();
  fs.writeFileSync(out.replace('.png','-'+mode+'.png'),canvas.toBuffer('image/png'));
  const samples=[];for(let i=0;i<5;i++){g.elapsed+=.016;const t=performance.now();renderer.render();samples.push(performance.now()-t)}samples.sort((a,b)=>a-b);timings.push({mode,medianCanvasRenderMs:+samples[2].toFixed(1),pixels:W*H,quality});
 }
 if(process.argv.includes('--boost')){g=startFlight('relaxed',1,true);for(let n=0;n<360;n++)fly(g,1/90,{});for(let n=0;n<85;n++)fly(g,1/90,{boost:true,rocket:n>65});const back=mobile?14:8,rise=back*.46;camera.position.set(0,g.y+rise,back);camera.lookAt(0,g.y+rise-(back+34)*.203,-34);renderer.render();fs.writeFileSync(out.replace('.png','-boost.png'),canvas.toBuffer('image/png'));}
 if(process.argv.includes('--details')){
  g=startFlight('relaxed',1,true);for(let n=0;n<360;n++)fly(g,1/90,{});positionForTurn();
  function positionForTurn(){const back=Math.max(mobile?14:7.1,4.7/(.69*Math.tan(camera.fov*Math.PI/360)*camera.aspect));const rise=Math.min(8,back*.46),m=cameraMotion(g,camera.aspect);camera.position.set(m.side,g.y+rise,back);camera.lookAt(m.lead,g.y+rise-(back+34)*.203+g.climb*4,-34);camera.rotateZ(m.roll)}
  for(let n=0;n<18;n++){for(let j=0;j<4;j++)fly(g,1/90,{right:1,up:.2});positionForTurn();renderer.render()}
  fs.writeFileSync(out.replace('.png','-turn.png'),canvas.toBuffer('image/png'));
  g=createGame('relaxed',1);for(let n=0;n<100;n++)stepGame(g,1/90,{});g.objects=[{id:999,type:'bridge',x:riverCenter(g.d+25),d:g.d+25,width:32,gap:7.6}];camera.position.set(g.x,16.5,19);camera.lookAt(g.x,0,-29);renderer.render();fs.writeFileSync(out.replace('.png','-bridge.png'),canvas.toBuffer('image/png'));
 }
 console.log(JSON.stringify(timings)); 
}finally{fs.rmSync(temp,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exit(1)});
