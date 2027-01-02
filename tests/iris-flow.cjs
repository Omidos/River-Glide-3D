const {chromium}=require('playwright'), path=require('path'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_MODULE?await require(process.env.CHROME_MODULE).executablePath():process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,180)));
await page.addInitScript(()=>{
 const Native=Blob;
 const later=window.setTimeout;window.setTimeout=(fn,t,...args)=>later(fn,t===2600?10:t,...args);
 window.Blob=class extends Native{constructor(parts,opt){
 if(typeof parts?.[0]==='string'&&parts[0].includes('function guideCheck(dt)')){
 parts[0]=parts[0].replaceAll('requestAnimationFrame(frame);','').replace('function input(){','function input(){if(window.stick)return window.stick;').replace('terrain();syncObjects();events();guideCheck(dt);','events();guideCheck(dt);').replace('render(Math.max(dt,.001));','')+
 '\nwindow.iris=()=>({game,mission,mode,campaign,airport,tanker,objective,target:objectiveTarget(),tick:()=>frame(last+80),draw:()=>render(.016)});'
 }
 super(parts,opt)}};
});
await page.goto('file://'+path.resolve(process.argv[2]||'index.html')+'?lang=sv&quality=0');
await page.waitForFunction(()=>window.iris!==undefined);
for(let n=1;n<=12;n++){
 const res=await page.evaluate(n=>{
 const click=id=>document.getElementById(id).click();
 const info=()=>document.getElementById('briefing').innerText;
 if(n>1)click('start');
 let {mission:m,mode}=iris();
 if(m.level!==n||mode!=='briefing')throw Error(mode+m.level);
 if(document.getElementById(n===1?'tapFly':'start').disabled)throw Error('disabled');
 if(n>1&&!info().includes(m.def.story))throw Error('story '+info());
 click(n===1?'tapFly':'start');
 let steps=[],last='';
 for(let i=0;i<1400;i++){
 const {game:g,mission:m,mode,target:t,tick,draw}=iris();
 if(mode!=='play'||m.phase==='debrief'||g.over)break;
 if(!i)draw();
 let key=m.phase+' '+(t?.label||'');
 if(key!==last){steps.push(key);last=key}
 let turn=0,up=0;
 if(t){
 let dx=t.x-g.x,dz=t.z-g.z,delta=Math.atan2(dx,dz)-g.yaw;
 turn=Math.max(-1,Math.min(1,3*Math.atan2(Math.sin(delta),Math.cos(delta))-g.yawRate*.85));
 if(m.phase==='mission'&&n===5){
 const r=Math.hypot(dx,dz),a=Math.atan2(dx,dz)+Math.PI/2-Math.atan((r-65)/40)-g.yaw;
 turn=Math.max(-1,Math.min(1,3*Math.atan2(Math.sin(a),Math.cos(a))-g.yawRate*.85));
 }
 const desired=m.phase==='landing'?(Math.hypot(dx,dz)>74?19:7):m.def.type==='tanker'?26:m.def.type==='escort'?10:n===1?9:13;
 up=Math.min(1,Math.max(-1,(desired-g.alt)*.26-g.climb*.7));
 }
 if(n===2&&m.phase==='mission'&&m.progress<3)turn=[-.65,.65,0][m.progress];
 window.stick={fire:n===3||n===4,boost:n===11&&i%20<5,right:Math.max(turn,0),left:Math.max(-turn,0),up:Math.max(up,0),down:Math.max(-up,0),brake:n===12||n===10&&g.z>265||m.phase==='landing'||m.def.type==='tanker'};
 tick();
 }
 const {game:g,mission:q,campaign:c,target:t}=iris();
 if(n===4)click('pause');
 return [n,q.phase,Math.round(g.elapsed),steps,q.progress,c.completed,Math.round(g.x),Math.round(g.z),t?.label];
 },n);
 console.log(JSON.stringify(res));assert.equal(res[1],'debrief');assert.equal(res[5],n);
 await page.waitForFunction(()=>iris().mode==='debrief',null,{timeout:6500});
 console.log(await page.locator('#start').innerText());
}
console.log(await page.locator('#briefing').innerText());
await page.reload();await page.waitForFunction(()=>window.iris!==undefined);
assert.match(await page.locator('#briefing').innerText(),/12 av 12/);
await page.locator('#start').evaluate(b=>b.click());
assert.equal(await page.evaluate(()=>iris().mission.level),1);
console.log('reload + replay OK');
}finally{await browser.close()}
})()
