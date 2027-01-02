import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {execFileSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');
function copy(src,out){fs.mkdirSync(out,{recursive:true});for(let e of fs.readdirSync(src,{withFileTypes:true})){let p=path.join(src,e.name),q=path.join(out,e.name);if(e.isDirectory())copy(p,q);else if(e.name.endsWith('.js')){let s=fs.readFileSync(p,'utf8').replace(/@@([a-z0-9._/-]+)@@/gi,(_,n)=>{let r=path.relative(path.dirname(q),path.join(tmp,n)).replaceAll(path.sep,'/');return r.startsWith('.')?r:'./'+r;});fs.writeFileSync(q,s);execFileSync(process.execPath,['--check',q]);}}}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'river-check-'));fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}');
try{
 copy(path.join(root,'src'),tmp);
 const load=n=>import(pathToFileURL(path.join(tmp,n)).href);
 const T=await load('vendor/three.module.min.js');const {parseStaticGLB,model,pineGeometry,houseInstances}=await load('blender-assets.js');
 globalThis.rgAssets={};let report={assets:{},scenarios:[]};
 for(const name of ['aircraft','boat','pine-high','pine-mid','pine-low','house','aileron-left','aileron-right','elevator-left','elevator-right','palm','iceberg','mesa']){
  const b=fs.readFileSync(path.join(root,'assets/models',name+'.glb'));globalThis.rgAssets['./models/'+name+'.glb']='data:model/gltf-binary;base64,'+b.toString('base64');
  const g=parseStaticGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));let tris=0;for(const m of g.children){
   assert(m.geometry.userData.sharedAsset);assert(m.material.userData.sharedAsset);assert(m.geometry.index.count%3===0);tris+=m.geometry.index.count/3;
   assert(m.geometry.attributes.position.array.every(Number.isFinite));assert(m.geometry.attributes.normal.array.every(Number.isFinite));
   assert(Math.max(...m.geometry.index.array)<m.geometry.attributes.position.count);
  }
  const box=new T.Box3().setFromObject(g),size=box.getSize(new T.Vector3()).toArray();assert(size.every(n=>n>0&&n<10));
  report.assets[name]={triangles:tris,batches:g.children.length,bytes:b.length,bounds:size.map(n=>+n.toFixed(2))};
 }
 assert(report.assets['pine-high'].triangles>report.assets['pine-mid'].triangles);assert(report.assets['pine-mid'].triangles>report.assets['pine-low'].triangles);
 assert(model('aircraft').children.length>=3);assert.equal(pineGeometry(0),pineGeometry(0));assert.equal(houseInstances([new T.Matrix4(),new T.Matrix4()]).children[0].count,2);
 const {createWaterMaterial,setWaterQuality}=await load('water.js');
 const origLoad=T.TextureLoader.prototype.load;let disposed=0;
 T.TextureLoader.prototype.load=function(url,success){const t=new T.Texture();t.userData.url=url;t.addEventListener('dispose',()=>disposed++);queueMicrotask(()=>success?.(t));return t};
 for(const n of fs.readdirSync(path.join(root,'assets/textures/low')))for(const p of [n,'low/'+n])globalThis.rgAssets['./textures/'+p]=p;
 const waterQuality=createWaterMaterial();assert.equal(waterQuality.uniforms.normalTex.value.userData.url,'low/water-normal.png');
 setWaterQuality(waterQuality,4);await new Promise(r=>setImmediate(r));assert.equal(waterQuality.userData.textureHigh,true);
 setWaterQuality(waterQuality,0);setWaterQuality(waterQuality,4);await new Promise(r=>setImmediate(r));assert.equal(waterQuality.userData.textureHigh,true);
 setWaterQuality(waterQuality,0);await new Promise(r=>setImmediate(r));assert.equal(waterQuality.userData.textureHigh,false);assert(disposed>=24);
 T.TextureLoader.prototype.load=origLoad;report.scenarios.push('water texture asynchronous upgrade/downgrade and stale swap cancellation (mock loader)');
 const {terrainRGB,slopeLight,forestCoverage}=await load('environment-art.js');const {forestCardGeometry}=await load('vegetation.js');
 for(const h of [-2,0,2,12,30,85])for(const x of [-100,0,150])assert(terrainRGB(x,12,h,.7).every(n=>Number.isFinite(n)&&n>=0&&n<=255));
 assert(forestCoverage(2,3)>=0&&forestCoverage(2,3)<=1);assert(slopeLight(0,0,0,0,4,4).light>.9);
 assert.equal(forestCardGeometry().index.count/3,4);report.scenarios.push('shared terrain palette, slope lighting and instanced foliage card geometry');
 const {bridgeParts,detailedPass,detailedLandmark}=await load('world-detail.js'),{passages,passBlocks,checkPass}=await load('passes.js');
 const bp=bridgeParts(32,7.6);assert(bp.some(b=>b.y>6&&b.w>=7.6));assert(bp.filter(b=>b.r!==0).length>4);assert(!bp.some(b=>Math.abs(b.x)<.1&&b.y<5&&b.w>7));
 { // Bonus fly-through still pays: enter a gate, exit the other side.
  const gt=passages(0,142,40).find(p=>!p.tunnel);
  const bg={x:gt.x,z:gt.z,y:Math.min(6,gt.top-2),bank:0,roll:0,yaw:0,bonus:0,events:[],lives:3,peace:false,crashTime:0,passage:null};
  checkPass(bg,.016);bg.z=gt.z+gt.length/2+3;checkPass(bg,.016);
  assert(bg.bonus>0&&bg.events.some(e=>e.type==='clear'),'gate fly-through pays bonus points');
 }
 const gate=passages(0,142,40).find(p=>!p.tunnel);const detailed=detailedPass(gate,2);assert(detailed.length>passBlocks(gate).length);assert(detailed.some(b=>Math.abs(b.x-gate.x)>gate.width));assert(detailed.every(b=>[b.x,b.y,b.z,b.w,b.t,b.l].every(Number.isFinite)));assert(detailedLandmark({x:0,z:100,type:'port'},2).length>20);
 const {controlPose,vaporTrail}=await load('flight-detail.js');assert.equal(controlPose({bank:-.8,climb:0}).sprite,'-left');assert.equal(controlPose({bank:0,climb:1}).sprite,'-up');assert.equal(controlPose({bank:0,climb:0}).sprite,'');
 const plume=vaporTrail(),vg={free:true,scenerySeed:1,x:0,z:0,y:8,elapsed:0,bank:.8,yaw:0};for(let k=0;k<100;k++){vg.elapsed=k*.06;vg.z+=1;plume(vg,{rain:.4});}const trails=plume(vg);assert(trails.every(p=>p.length>8&&p.length<=43&&p.every(q=>q.a>0&&Number.isFinite(q.x))));vg.elapsed=0;assert(plume(vg).every(p=>p.length<=1));
 for(const name of ['jet-loop','cabin-loop']){const b=fs.readFileSync(path.join(root,'assets/sounds',name+'.wav'));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.readUInt16LE(22),1);assert.equal(b.readUInt32LE(24),22050);assert(b.length>300000&&b.length<500000)}
 report.scenarios.push('lift bridge clearance + complete approach decks, industrial port details, hinged GLBs, pose selection, bounded world-space vapor, recorded flight loop WAV format');
 const {Governor,resolution}=await load('quality.js');let gov=new Governor(false,{mobile:true});assert.equal(gov.level,2);for(let n=0;n<100;n++)gov.sample(.05,25);assert.equal(gov.level,0);for(let n=0;n<1800;n++)gov.sample(1/60,8);assert(gov.level>0);gov.pressure('critical');assert.equal(gov.level,0);assert(resolution(0,390,844,3)<resolution(4,390,844,3));const drsGov=new Governor(false,{mobile:true});for(let n=0;n<200;n++)drsGov.sample(.05,25);assert(drsGov.drs>=.55&&drsGov.drs<1);for(let n=0;n<3000;n++)drsGov.sample(1/60,8);assert(drsGov.drs>1&&drsGov.drs<=1.12);assert.equal(new Governor(false,{integrated:true}).level,2); // Intel/integrated starts Hög, climbs if headroom
 report.scenarios.push('governor downgrade/recovery, pressure cap, resolution, VIRVEL continuous DRS 55-112% inside tier, DRS before tier drop, integrated GPU starts Hög');
 const {createGame,stepGame,riverWidth,riverCenter}=await load('engine.js');const {startFlight,fly,elevation,landmarks}=await load('flight.js');
 const {arcadeState,arcadeControls}=await load('arcade-boost.js');const av=arcadeState();for(let i=0;i<60;i++)arcadeControls(av,1/60,{boost:true});assert(av.boostActive&&av.boostVisual>.8&&av.boostCharge<80);for(let i=0;i<360;i++)arcadeControls(av,1/60,{boost:true});assert(!av.boostActive&&av.boostLocked);for(let i=0;i<220;i++)arcadeControls(av,1/60,{});assert(av.boostCharge>50&&!av.boostLocked);assert(arcadeControls(av,1/60,{rocket:true}).rocket);assert(!arcadeControls(av,1/60,{rocket:true}).rocket);
 for(const [newGame,tick] of [[()=>createGame('relaxed',1),stepGame],[()=>startFlight('relaxed',1,true),fly]]){const a=newGame(),b=newGame();for(let i=0;i<30;i++){tick(a,1/90,{boost:true,rocket:true});tick(b,1/90,{})}assert(a.d>b.d&&a.boostCharge<b.boostCharge);assert(a.shots.some(s=>s.rocket));assert(!b.shots.some(s=>s.rocket));}report.scenarios.push('arcade boost energy, cooldown, ordinary flight unchanged, new UI-controlled rocket variant in both modes');
 const {regionIndex,regionHeight,spawnRegion,REGIONS}=await load('biomes.js');const maps=[];for(let level=1;level<=6;level++){
  const g=startFlight('relaxed',level,true);assert.equal(regionIndex(g.x),level-1);assert(g.y>=Math.max(0,elevation(g.x,g.z))+5);const samples=[];for(let j=0;j<12;j++)for(let i=-6;i<=6;i++)samples.push(Math.round(elevation(g.x+i*8,g.z+j*10)*10));maps.push(samples.join(','));assert(samples.every(Number.isFinite));const found=landmarks(g.x,g.z,260);assert(found.length>=2);const start=g.d;for(let k=0;k<450;k++)fly(g,1/90,{});assert(g.d>start&&Number.isFinite(g.y)&&g.y>=Math.max(0,elevation(g.x,g.z))+4.5);assert(g.objects.length===0);report.scenarios.push('region '+level+' '+REGIONS[level-1].name+': different geography, unique landmarks and playable start');
 }assert.equal(new Set(maps).size,6);for(let n=0;n<=12000;n+=31)assert(riverWidth(n)>=19&&Number.isFinite(riverCenter(n)));
 for(const [name,start,step] of [['river',()=>createGame('normal',1),stepGame],['open',()=>startFlight('normal',1,false),fly],['peace',()=>startFlight('normal',1,true),fly]]){
  const g=start();const orig=g.d;for(let i=0;i<1200&&!g.over;i++)step(g,1/90,{fire:i%180<90,left:i%360<70,right:i%360>290,up:i%180<30});assert(g.d>orig);assert(Number.isFinite(g.score));if(name==='peace')assert.equal(g.objects.length,0);report.scenarios.push(name+': distance '+Math.round(g.d-orig)+', score '+g.score);
 }
 const {stream}=await load('open-terrain.js'),{grid}=await load('grid.js');const g=startFlight('normal',1,true);const world=new T.Group(),tiles=new Map(),mat=new T.MeshStandardMaterial(),water=new T.MeshStandardMaterial();
 for(let i=0;i<35;i++)stream(g,world,tiles,0,{land:mat,water,pine:mat,rock:mat,snow:mat,house:mat},o=>o.removeFromParent());
 assert.equal(tiles.size,25);g.x=500;g.z=500;for(let i=0;i<35;i++)stream(g,world,tiles,0,{land:mat,water,pine:mat,rock:mat,snow:mat,house:mat},o=>o.removeFromParent());assert.equal(tiles.size,25);assert.equal(world.children.length,25);
 const gridData=grid(0,0,4,0);assert(gridData.faces.length>0&&gridData.land.every(Number.isFinite));report.scenarios.push('low quality stream 25 tiles; relocation unloads old tiles');
 for(let level=1;level<=6;level++){const r=startFlight('relaxed',level,true);const i=Math.floor(r.x/80),j=Math.floor(r.z/80),d=grid(i,j,0,level-1);assert(d.land.every(Number.isFinite)&&d.colors.every(Number.isFinite));const q=new Map(),w=new T.Group();for(let n=0;n<14;n++)stream(r,w,q,0,{land:mat,water,pine:mat,rock:mat,snow:mat,house:mat},o=>o.removeFromParent());assert.equal(q.size,25);assert.equal(w.children.length,25);const game=createGame('relaxed',level);const distance=game.d;for(let n=0;n<450;n++)stepGame(game,1/90,{});assert(game.d>distance&&Number.isFinite(game.x));}
 report.scenarios.push('six regions: streamed tile meshes, new biome GLB instances; river simulation at all six starting levels');
 const {filmStrength,createDust,createSpeedStreaks,addIridescence}=await load('film.js');
 assert(filmStrength[0]>.4);assert(filmStrength[4]>filmStrength[1]); // grade visible on Bas too
 const streaks=createSpeedStreaks(10);assert.equal(streaks.lines.geometry.attributes.position.count,20);assert(streaks.uniforms.uAlpha.value===0);
 const peak=terrainRGB(40,80,42,.25,0,0,0),valley=terrainRGB(40,80,1,.25,0,0,0);
 assert(peak[2]>200&&peak[0]+peak[1]+peak[2]>valley[0]+valley[1]+valley[2]); // alpine snowline
 report.scenarios.push('Ski the Alps lessons: alpine snowline/strata terrain, snow sparkle, speed streaks');
 // Regression: built index must embed GLBs as data URIs or model() atob()
 // throws and the Blender aircraft + hinged ailerons/elevators vanish.
 const indexHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const name of ['aircraft','aileron-left','aileron-right','elevator-left','elevator-right'])
  assert(new RegExp('"\\./models/'+name+'\\.glb":\\s*"data:model/gltf-binary;base64,').test(indexHtml),name+' GLB not embedded in index.html');
 for(const name of ['aileron-left','aileron-right','elevator-left','elevator-right'])
  assert(model(name)?.children.length>=1,name+' hinged surface missing');
 const dust=createDust(64);assert.equal(dust.points.geometry.attributes.position.count,64);
 const canopyMat=new T.MeshStandardMaterial();addIridescence(canopyMat,{uTime:{value:0},uDusk:{value:0}});
 assert.equal(canopyMat.customProgramCacheKey(),'iridescent-canopy-v1');
 report.scenarios.push('film grade visible on every tier incl. Bas, dust points, iridescent canopy hook, GLB embed + hinged control surfaces regression');
 const {LEVELS,createMission,startMission,missionEvent,missionDistance,missionBriefing,briefingLines,debriefLines,takeoffSample,landingSample,landingAssessment,objectiveLabel,guidanceStep,missionSample,missionType,loadSave,storeSave,resetSave,missionLabel}=await load('missions.js');
 assert.equal(LEVELS.length,12);
 assert.equal(new Set(LEVELS.map(l=>l.name)).size,12);
 assert(LEVELS.some(l=>l.finish==='carrier')&&LEVELS.some(l=>l.finish==='refuel'));
 let m=createMission(1,0);assert.equal(m.phase,'briefing');assert(briefingLines(m,0,'sv').join(' ').includes('Sparas automatiskt'),'svenska briefing kvar');assert(briefingLines(m,0).join(' ').includes('Autosaved'),'English briefing is default');
 startMission(m);assert.equal(m.phase,'takeoff');assert.equal(takeoffSample(m,3.1),'mission');
 assert.equal(missionEvent(m,'hit'),null);assert.equal(m.progress,0);for(let i=0;i<3;i++)assert.equal(missionSample(m,.1,{near:true}),i===2?'done':'step');
 assert.equal(m.phase,'landing');
 for(let i=0;i<15;i++)assert.equal(landingSample(m,.1,{alt:8,speed:32,bank:.85,nearAirport:false}),null);
 assert(!m.crashed);
 // fast/wobble low = crash; slow+level = assist + gear + landed
 assert(landingAssessment({speed:40,alt:8}).crash);assert(landingAssessment({speed:20,alt:8,bank:.9}).crash);
 assert(landingAssessment({speed:20,alt:8}).assist>0);assert(landingAssessment({speed:20,alt:8}).gear);
 assert(missionLabel(m,'sv').includes(m.def.base),'landing label names the airport');assert(missionLabel(m).includes('River Base'),'English landing label default');
 for(let i=0;i<30;i++)assert.notEqual(landingSample(m,.1,{alt:7,speed:19,climb:0,bank:0,nearAirport:false}),'landed','no landing away from airport');
 let r=null;for(let i=0;i<30&&r!=='landed';i++)r=landingSample(m,.1,{alt:7,speed:19,climb:0,bank:0,nearAirport:true});
 assert.equal(r,'landed');assert(m.grade.grade);assert(debriefLines(m,1,'sv').join(' ').includes('NÄSTA'));assert(debriefLines(m,1).join(' ').includes('NEXT'),'English debrief default');
 // Level 8: tanker rendezvous.
 m=createMission(8,1000);startMission(m);takeoffSample(m,3.1);
 assert.equal(guidanceStep(m),'tanker','level 8 guides to tanker only');
 assert(objectiveLabel(m,'sv').includes('tankflyget'),'level 8 objective is the tanker');assert(objectiveLabel(m).includes('tanker'),'English objective default');
 assert.equal(missionEvent(m,'ring'),null);assert.equal(m.progress,0,'ring never counts');
 assert.equal(missionEvent(m,'tanker'),'done');assert.equal(m.phase,'refuel');
 assert(objectiveLabel(m,'sv').includes('tankern'),'refuel step names the tanker');
 for(let i=0;i<40;i++)assert.notEqual(landingSample(m,.1,{alt:30,speed:20,climb:0,bank:0,nearTanker:false}),'landed','no refuel away from tanker');
 r=null;for(let i=0;i<40&&r!=='landed';i++)r=landingSample(m,.1,{alt:30,speed:20,climb:0,bank:0,nearTanker:true});
 assert.equal(r,'landed');
 // Every level: story + one clear objective from the start.
 for(let lv=1;lv<=12;lv++){const mm=createMission(lv,0);assert(mm.def.story&&mm.def.story.length>20,'level '+lv+' story');
  assert(objectiveLabel(mm).length>5,'level '+lv+' objective at briefing');
  startMission(mm);takeoffSample(mm,3.1);assert(objectiveLabel(mm).length>5,'level '+lv+' objective in mission');}
 // English first (Omid 2026-12-29): default en, sv selectable + persisted,
 // every level has English text, Swedish defs untouched.
 const {loadLang,storeLang,t}=await load('i18n.js');
 const {LEVELS_EN,levelDef}=await load('missions.js');
 assert.equal(loadLang(null),'en','English is the default language');
 const store={v:{},getItem(k){return this.v[k]??null},setItem(k,x){this.v[k]=x}};
 assert.equal(storeLang(store,'sv'),'sv');assert.equal(loadLang(store),'sv','Swedish choice persists');
 assert.equal(storeLang(store,'xx'),'en','unknown language falls back to English');
 assert.equal(t('en','tapToFly'),'TAP TO FLY');assert.equal(t('sv','tapToFly'),'TRYCK FÖR ATT FLYGA');
 assert.equal(LEVELS_EN.length,12,'all 12 levels translated');
 for(let lv=1;lv<=12;lv++){const mm=createMission(lv,0);
  assert(levelDef(mm,'en').name&&levelDef(mm,'en').story.length>20,'level '+lv+' English story');
  assert.equal(levelDef(mm,'sv'),mm.def,'level '+lv+' Swedish def untouched');
  assert(!/[åäö]/i.test(objectiveLabel(mm)),'level '+lv+' English objective has no Swedish');}
 const gameSrcI18n=fs.readFileSync(path.join(root,'src/game.js'),'utf8');
 const tplSrc=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
 assert(gameSrcI18n.includes('newPlayer')&&gameSrcI18n.includes('tapFly'),'new player flies first, no menu wall');
 assert(!gameSrcI18n.includes('firstDrone'),'no drone in flight school');
 assert(tplSrc.includes('id="langSel"'),'language selector present');
 assert(tplSrc.includes('TAP TO FLY'),'tap-to-fly overlay present');
 report.scenarios.push('English default + Swedish selectable/persisted, 12 levels translated, tap-to-fly opening, flight school');
 // Guidance sequencing: only the current step may show an arrow/marker.
 // No airport before the objective is done, nothing in briefing, and
 // gates/rings/bridges NEVER get guidance (bonus only, Omid 2026-12-28).
 for(let lv=1;lv<=12;lv++){
  const mm=createMission(lv,0);
  assert.equal(guidanceStep(mm),'none','level '+lv+': no marker in briefing');
  startMission(mm);assert.equal(guidanceStep(mm),'none','level '+lv+': no marker in takeoff');
  takeoffSample(mm,3.1);
  const step=guidanceStep(mm);
  assert.notEqual(step,'airport','level '+lv+': airport arrow hidden during mission');
  assert(step!=='gates'&&step!=='ring','level '+lv+': gates/rings never guided');
  const mtype=missionType(mm);
  if(mm.def.events.includes('tanker'))assert.equal(step,'tanker','level '+lv+': tanker is the step');
  else if(mm.def.events.includes('resolved')||['photo','low','rings','escort','radar'].includes(mtype))assert.equal(step,'objective','level '+lv+': only the current objective is guided');
  else assert.equal(step,'enemies','level '+lv+': only the enemy is guided');
  // Bonus events never progress or complete any level (rings count only
  // on the rings mission itself, where they ARE the objective).
  for(const ev of ['bridge','clear']){assert.equal(missionEvent(mm,ev),null,'level '+lv+': '+ev+' is bonus only');}
  if(mtype!=='rings')assert.equal(missionEvent(mm,'ring'),null,'level '+lv+': ring is bonus only');
  assert.equal(mm.progress,0,'level '+lv+': bonus never counts toward goal');
  if(mtype!=='rings'){
   assert(!/port|ring|bro/i.test(objectiveLabel(mm)),'level '+lv+': HUD never steers to a gate');
   assert(!/portar|ringar|broar/i.test(mm.def.brief),'level '+lv+': briefing never requires gates');
  }
  // Finish the objective -> only then airport (or tanker) guidance.
  if(mtype==='photo'||mtype==='rings'){mm.objIndex=mm.def.goal-1;mm.progress=mm.objIndex;
   assert.equal(missionSample(mm,.1,{near:true}),'done','level '+lv+' objective completes');}
  else if(mtype==='escort'){
   assert.equal(missionSample(mm,120,{formation:true}),null,'time alone cannot finish escort');
   mm.escortFraction=1;
   assert.equal(missionSample(mm,.1,{formation:false}),null);
   assert.equal(missionSample(mm,.1,{formation:true}),'done');
  }
  else if(mtype==='low'){mm.objT=mm.def.goal-.05;
   assert.equal(missionSample(mm,.1,mtype==='low'?{low:true}:{formation:true}),'done','level '+lv+' objective completes');}
  else if(mtype==='radar'){assert.equal(missionSample(mm,.1,{atWaypoint:true}),'done','level '+lv+' objective completes');}
  else{mm.progress=mm.def.goal-1;
   assert.equal(missionEvent(mm,mm.def.events[0]),'done','level '+lv+' objective completes');}
  assert.equal(guidanceStep(mm),mm.def.finish==='refuel'?'tanker':'airport','level '+lv+': landing guidance only after objective');
 }
 // Source guards: no airport fallback arrow, beacon/ALS/rings/tanker gated.
 const gameSrc=fs.readFileSync(path.join(root,'src/game.js'),'utf8');
 assert(!gameSrc.includes('objectiveTarget()||airport'),'radar never falls back to airport');
 assert(gameSrc.includes("beam.visible=!!landing")&&gameSrc.includes("ring.visible=!!landing"),'airport beacon+ring only in landing');
 assert(gameSrc.includes("tanker.group.visible=guidanceStep(mission)==='tanker'"),'tanker hidden until its step');
 assert(!gameSrc.includes("label:'Port'")&&!gameSrc.includes("step==='gates'")&&!gameSrc.includes("step==='ring'"),'no gate/ring marker ever');
 const cockpitSrc=fs.readFileSync(path.join(root,'src/cockpit.js'),'utf8');
 assert(!cockpitSrc.includes('wantsBridge'),'no bridge radar blip/arrow');
 report.scenarios.push('guidance sequencing: current step only, airport/tanker never leak early (all 12 levels)');
 report.scenarios.push('gates/bridges are bonus only; rings guided only on the rings mission where they are the objective');
 report.scenarios.push('guidance: every level has story + one objective label from start; level 8 tanker -> refuel only near tanker');
 m=createMission(4,0);startMission(m);takeoffSample(m,3.1);assert.equal(missionEvent(m,'bossDown'),null);assert.equal(m.progress,0);
 // autosave round-trip + death keeps same level
 const mem={v:null,getItem(){return this.v},setItem(k,v){this.v=v}};
 storeSave(mem,{level:7,completed:6,score:5000,done:false});
 assert.deepEqual(loadSave(mem),{level:7,completed:6,score:5000,done:false});
 assert.equal(loadSave({getItem:()=>'trasig'}).level,1);
 assert.deepEqual(resetSave(mem),{level:1,completed:0,score:0,done:false});
 assert.equal(loadSave(mem).level,1,'restart resets autosave to level 1');
 report.scenarios.push('12-level campaign: briefing->takeoff->mission->landing/refuel/carrier->debrief, crash rules, discreet assist, auto gear, autosave');
 const {alpsHeight,ALPS_ATTRIBUTION}=await load('dem-alps.js');
 assert(alpsHeight(16,248)>38,'Matterhorn peak from real DEM'); // ~4320 m in grid
 assert(alpsHeight(-36,44)<6,'Zermatt valley spawn low');
 assert(Math.abs(alpsHeight(16,248)-alpsHeight(16+1280,248))<.01,'mirrored tiling seamless');
 assert(ALPS_ATTRIBUTION.includes('AWS Terrain Tiles'));
 report.scenarios.push('real DEM Alperna: Matterhorn peak, valley spawn, mirrored tiling, attribution');
 const {AIRFIELDS,airfieldForStage,inAirfieldClear,FIELD_RX,FIELD_RZ}=await load('airport.js');
 // Fixed airfield per region: same coords at level start and after objective.
 for(let stage=0;stage<6;stage++){
  const a=airfieldForStage(stage),b=airfieldForStage(stage);
  assert.equal(a.x,b.x);assert.equal(a.z,b.z);assert.equal(a.name,AIRFIELDS[stage].name);
  assert(inAirfieldClear(a.x,a.z),'field centre is clear zone stage '+stage);
  // Terrain flattened inside the field ellipse (carrier = open sea).
  for(let dx=-FIELD_RX*.8;dx<=FIELD_RX*.8;dx+=16)for(let dz=-FIELD_RZ*.8;dz<=FIELD_RZ*.8;dz+=24){
   if(Math.hypot(dx/FIELD_RX,dz/FIELD_RZ)>.85)continue;
   const h=elevation(a.x+dx,a.z+dz);
   if(a.carrier)assert(h<-2,'carrier sea clear stage '+stage+' h='+h);
   else assert(Math.abs(h-a.elev)<.65,'flat field stage '+stage+' at '+dx+','+dz+' h='+h+' elev='+a.elev);
  }
  // Approach corridor from -z is height-capped on a glide slope.
  if(!a.carrier)for(const dz of [-160,-220,-280])
   assert(elevation(a.x,a.z+dz)<a.elev+3+(-dz-FIELD_RZ*.55)*.085+2.5,'approach clear stage '+stage+' dz='+dz);
 }
 // No props inside the airfield: stream tiles over Flodbasen, inspect instances.
 {
  const a=airfieldForStage(0),w=new T.Group(),tiles=new Map(),mm2=new T.MeshStandardMaterial();
  const probe={x:a.x,z:a.z,yaw:0,yawRate:0,speed:10,boostVisual:0};
  for(let i=0;i<40;i++)stream(probe,w,tiles,3,{land:mm2,water:mm2,pine:mm2,rock:mm2,snow:mm2,house:mm2},o=>o.removeFromParent());
  let checked=0;
  w.traverse(o=>{if(o.isInstancedMesh){const arr=o.instanceMatrix.array;
   for(let k=0;k<o.count;k++){const px=arr[k*16+12],pz=-arr[k*16+14];checked++;
    assert(!inAirfieldClear(px,pz,-6),'prop inside airfield at '+px+','+pz);}}});
  assert(checked>50,'props inspected around airfield: '+checked);
 }
 report.scenarios.push('fixed airfields: same place whole level, terrain flattened in ellipse, approach corridor capped, no props inside field, carrier sea clear');
 // Wow opening replaces the intro film entirely (Omid 2026-12-28):
 // game opens inside the hero scene, menu present, any press settles.
 {
  assert(!fs.existsSync(path.join(root,'src/intro.js')),'intro.js deleted');
  const tpl=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
  const gameSrc=fs.readFileSync(path.join(root,'src/game.js'),'utf8');
  assert(!tpl.includes('watchIntro')&&!tpl.includes('Se intro'),'no Se intro in menu');
  assert(!gameSrc.includes('playIntro')&&!gameSrc.includes('hasSeenIntro'),'no intro player in game');
  assert(gameSrc.includes('heroBackdrop')&&gameSrc.includes('openingT'),'living hero-scene opening sweep');
  assert(tpl.includes('#game.opening'),'opening title/menu styling');
  // Houses/bridge/world upgrades are present in the detail generators.
  const bp2=bridgeParts(32,7.6);
  assert(bp2.some(b=>b.c===0xffc978),'bridge lamps');
  assert(bp2.filter(b=>b.r!==0).length>10,'bridge stay cables + truss');
  const pass2=detailedPass(gate,2);
  assert(pass2.some(b=>b.c===0xffc978),'pass bridge lamps');
  assert(pass2.some(b=>b.c===0xffb34d),'pylon beacon');
  const village=detailedLandmark({x:3*21600-36,z:90,type:'city'},2);
  assert(village.length>60,'terraced alpine village density: '+village.length);
  assert(village.some(b=>b.c===0xffc978),'village warm windows');
  const colored=houseInstances([{m:new T.Matrix4(),c:0xf2e6cf},{m:new T.Matrix4(),c:0xc98d64}]);
  assert(colored.children[0].instanceColor,'house instance colours');
 }
 report.scenarios.push('wow opening: intro film deleted, opens in hero scene with menu, press settles; bridge lamps/stays/truss, terraced village, coloured houses');
 // Brake replaces roll; the loop maneuver is removed entirely (Omid 2026-12-27).
 {
  const a=startFlight('normal',1,false),b=startFlight('normal',1,false);
  for(let i=0;i<240;i++){fly(a,1/60,{});fly(b,1/60,{brake:true});}
  assert(b.speed<a.speed*.75,'brake slows: '+b.speed+' vs '+a.speed);
  assert(b.brakeVisual>.8&&b.braking);
  const tpl=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
  assert(!tpl.includes('roll-touch')&&tpl.includes('brake-touch'),'roll button gone, brake button present');
  assert(!tpl.includes('Håll ↑ = loop')&&!tpl.includes('Håll ↑ loop'),'no loop help text');
  for(const f of ['src/flight.js','src/game.js','src/audio.js']){
   const src=fs.readFileSync(path.join(root,f),'utf8');
   for(const gone of ['loopBonus','loopDone','loopAbort','loopStart','topGunSting','looping','loopAngle','loopCooldown'])
    assert(!src.includes(gone),f+' must not contain '+gone);
  }
  // Holding pitch-up at speed/altitude with an enemy ahead: plain climb only,
  // no loop, no +500, no loop events, altitude stays within the normal cap.
  const g=startFlight('normal',1,false);
  g.elapsed=30;g.alt=40;g.speed=22;g.peace=false;
  g.objects.push({id:9999,x:g.x+Math.sin(g.yaw)*55,d:g.z+Math.cos(g.yaw)*55,y:g.y,type:'fighter',variant:'',phase:0,flight:0,hp:1,maxHP:1,encounter:true,fired:false});
  const bonus0=g.bonus;let maxAlt=0,regionBonus=0;
  for(let i=0;i<60*8;i++){fly(g,1/60,{up:1});maxAlt=Math.max(maxAlt,g.alt);
   assert(!g.events.some(e=>String(e.type).startsWith('loop')),'no loop events');
   regionBonus+=250*g.events.filter(e=>e.type==='region').length;
   g.events.length=0;
   const o=g.objects.find(o=>o.id===9999);if(o){o.x=g.x+Math.sin(g.yaw)*55;o.d=g.z+Math.cos(g.yaw)*55;o.y=g.y;o.flight=0;}}
  assert.equal(g.bonus-bonus0,regionBonus,'bonus only from landmarks, no loop +500: '+(g.bonus-bonus0));
  assert(maxAlt<=85,'normal climb cap, no loop altitude curve: '+maxAlt);
  assert(g.looping===undefined&&g.loopAngle===undefined,'no loop state on flight');
 }
 const {lightRig,weatherForGame,fogColor}=await load('weather.js');
 const golden=lightRig({day:1,night:0,rain:0,dusk:.42,snow:0,dust:0});
 assert(Math.abs(Math.hypot(...golden.sun)-1)<1e-6);assert(golden.sun[1]>0&&golden.sun[2]<0);
 assert(golden.horizon[0]>golden.zenith[0]);assert(golden.cloudLit[0]>golden.cloudShade[0]);
 const stormRig=lightRig({day:0,night:.18,rain:.82,dusk:0,snow:0,dust:0});
 assert(stormRig.sunI<golden.sunI);assert(fogColor({day:1,night:0,rain:0,dusk:.42,snow:0,dust:0}).isColor);
 assert.equal(weatherForGame({startDistance:6000,missionLevel:4}).name,'Gyllene timme');
 assert.equal(weatherForGame({startDistance:6000,missionLevel:10}).name,'Storm');
 const {cloudField}=await load('atmosphere.js');
 const cloudGame={free:true,x:0,z:0,yaw:0,y:20,elapsed:5};
 assert(cloudField(cloudGame,0).length>0);assert(cloudField(cloudGame,4).length>cloudField(cloudGame,0).length);
 const {createBirds}=await load('film.js');const birds=createBirds(12);
 assert.equal(birds.points.geometry.attributes.position.count,12);
 report.scenarios.push('hero light rig: one sun drives sky/fog/clouds/water, Alps golden vs storm mission, volume cloud tiers, bird flock');
 {
  const {SOUND_PROFILES,rocketLaunch,gun}=await load('audio.js');
  assert.equal(typeof rocketLaunch,'function');assert.equal(typeof gun,'function');
  assert(SOUND_PROFILES.rocket.seconds>SOUND_PROFILES.cannon.seconds*8,'rocket whoosh far longer than cannon crack');
  assert.notEqual(SOUND_PROFILES.rocket.filter,SOUND_PROFILES.cannon.filter);
  assert.notEqual(SOUND_PROFILES.rocket.kind,SOUND_PROFILES.cannon.kind);
  const gameSrc=fs.readFileSync(path.join(root,'src/game.js'),'utf8');
  assert(gameSrc.includes("e.type==='rocket')rocketLaunch()"),'rocket event uses rocket sound');
  assert(/import \{[^}]*\brocketLaunch\b[^}]*\} from "@@audio\.js@@"/.test(gameSrc),'game.js must import rocketLaunch (missing import froze the game on rocket fire)');
  assert(gameSrc.includes('for(const e of game.events){try{'),'event/audio errors must not kill the frame loop');
  assert(gameSrc.includes('function frame(now){\n requestAnimationFrame(frame);'),'next frame scheduled first so the loop survives exceptions');
  assert(!gameSrc.includes("e.type==='rocket')gun"),'rocket must not reuse cannon sound');
  const tpl=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
  assert(tpl.includes('max-height:54dvh'),'compact mobile mission panel');
 }
 report.scenarios.push('cannon crack vs rocket whoosh-roar distinct profiles/functions; compact mobile briefing');
 {
  const gameSrc=fs.readFileSync(path.join(root,'src/game.js'),'utf8');
  const tpl=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
  assert(gameSrc.includes("screen.orientation?.lock?.('landscape')"),'landscape lock attempted after fullscreen');
  assert(gameSrc.includes("requestFullscreen({navigationUI:'hide'})"),'fullscreen requested on first tap');
  assert(gameSrc.includes("gameEl.addEventListener('pointerdown'"),'first tap anywhere enters immersive on touch');
  assert(gameSrc.includes('if(portraitPhone()){updateRotate();return;}'),'no takeoff in portrait');
  assert(gameSrc.includes('fsOptedOut=true'),'leaving fullscreen is respected, never forced back');
  assert(tpl.includes('id="rotate"')&&tpl.includes('Vrid telefonen'),'rotate overlay present');
  assert(tpl.includes('rel="manifest"'),'manifest linked');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
  assert.equal(manifest.display,'fullscreen');assert.equal(manifest.orientation,'landscape');
 }
 report.scenarios.push('landscape+fullscreen from first tap, portrait rotate overlay blocks takeoff, Esc respected, manifest fullscreen/landscape');
 {
  // Wind direction regression (Omid 2026-12-28): streaks must stream
  // toward the plane/camera (+z, spawning far ahead at z=-102), never
  // away from the viewer in the flight direction.
  const filmSrc=fs.readFileSync(path.join(root,'src/film.js'),'utf8');
  assert(filmSrc.includes('p.z=-102.+travel;'),'speed streaks spawn ahead and stream toward camera');
  assert(!filmSrc.includes('p.z=18.-travel'),'old reversed wind direction must not return');
  assert(filmSrc.includes('p.z-=aEnd*'),'streak tail trails behind the head (motion toward viewer)');
  const gameSrc=fs.readFileSync(path.join(root,'src/game.js'),'utf8');
  assert(gameSrc.includes('streaks.lines.rotation.y=0'),'streaks aligned to camera forward, not skewed by heading yaw');
  assert(gameSrc.includes('rumble.boost(mode===\'play\'&&!!game.boostActive&&cfg.vibrate,touchMode,now)'),'afterburner vibration wired to boost state + Vibrationer setting');
  const {feedback}=await load('feedback.js');
  const calls=[];const fb=feedback({vibrate:v=>{calls.push(v);return true}});
  fb.boost(true,true,1000);assert.deepEqual(calls,[28],'kick pulse when afterburner lights');
  fb.boost(true,true,1200);assert.deepEqual(calls,[28],'no pulse before interval');
  fb.boost(true,true,1500);assert.deepEqual(calls,[28,16],'gentle pulse while held');
  fb.boost(false,true,1600);assert.deepEqual(calls,[28,16,0],'vibration stops on release');
  fb.boost(false,true,2000);assert.deepEqual(calls,[28,16,0],'no repeat stop');
  const noVib=feedback({});noVib.boost(true,true,0);noVib.boost(true,true,1000);noVib.boost(false,true,2000); // iOS: no vibrate, no crash
  const boom=feedback({vibrate:()=>{throw new Error('nope')}});boom.boost(true,true,0);boom.boost(false,true,100); // throwing vibrate swallowed
 }
 report.scenarios.push('wind streaks stream toward plane/camera; afterburner phone vibration kick+pulses+stop, iOS-safe');
  // Omid 2026-12-29 fixes: no browser dialogs, desert clear sky, varied
 // missions, road deck above terrain, streaming hysteresis, fewer particles.
 {
  const srcAll=['game.js','missions.js','open-terrain.js','world-detail.js','atmosphere.js','weather.js']
   .map(f=>fs.readFileSync(path.join(root,'src',f),'utf8')).join('\n');
  assert(!/(^|[^\w.])confirm\s*\(|(^|[^\w.])alert\s*\(|(^|[^\w.])prompt\s*\(/.test(srcAll.replace(/\/\/.*$/gm,'')),'no confirm/alert/prompt dialogs anywhere');
  assert(srcAll.includes("T('erase')")&&fs.readFileSync(path.join(root,'src/i18n.js'),'utf8').includes('Radera framsteg? Tryck igen'),'restart is a two-step in-game button');
  const types=new Set(LEVELS.map((_,i)=>missionType(createMission(i+1,0))));
  assert.equal(types.size,12);for(const t of ['tanker','photo','rings','escort','duel','guard','exam','drop','orbit','deck','turnback','canyon'])assert(types.has(t),'campaign has mission type '+t);
  const {cloudCover,weatherForGame}=await load('weather.js');
  assert(cloudCover({dust:1,rain:0,night:0,snow:0})<.1,'desert nearly cloud-free');
  assert(cloudCover({dust:0,rain:.8,night:0,snow:0})===1,'storm keeps full cover');
  const desertW=weatherForGame({startDistance:5*2000,missionLevel:6});
  assert.equal(desertW.rain,0,'desert mission has no rain/sandstorm cloud');
  assert(srcAll.includes('Detail hysteresis')&&srcAll.includes('Unload hysteresis'),'streaming hysteresis present');
  assert(srcAll.includes('inRoadCorridor'),'road corridor cleared of props');
  assert(srcAll.includes('groundMax'),'approach deck draped above terrain');
  const filmSrc=fs.readFileSync(path.join(root,'src/film.js'),'utf8');
  assert(filmSrc.includes('createDust(count=130)')&&filmSrc.includes('createSpeedStreaks(count=64)'),'particle counts cut');
  report.scenarios.push('2026-12-29 fixes: no dialogs, desert clear, 7 mission types, road above terrain, hysteresis, fewer particles');
 }
 report.scenarios.push('brake replaces roll (button+speed), loop maneuver/bonus/sting/help removed, hold pitch-up = plain climb');
 console.log(JSON.stringify(report,null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
