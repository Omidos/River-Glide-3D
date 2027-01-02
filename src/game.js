import {spawnRegion as missionSpawn} from "@@biomes.js@@";
import {controlPose,vaporTrail,paintVapor} from "@@flight-detail.js@@";
import {bridgeParts} from "@@world-detail.js@@";
import {forestCards,forestLighting} from "@@vegetation.js@@";
import {spriteAsset,terrainRGB} from "@@environment-art.js@@";
import {model,pineGeometry} from "@@blender-assets.js@@";
import {cfg,setup,instruments} from "@@cockpit.js@@";
import {setVolume,flightAudio} from "@@audio.js@@";
import {palette,plume,debrisPool,cinematic,timeScale} from "@@blast.js@@";
const gpuVapor=vaporTrail();
let syncDebris,flashLight,slow=0,lastSlow=-100,finish=0;
import {cameraMotion,createClouds,createHorizon,origin} from "@@atmosphere.js@@";
let updateClouds,updateHorizon;
import {attachStick} from "@@stick.js@@";
import {feedback,readPad,controller} from "@@feedback.js@@";
const rumble=feedback(navigator);
let pad=null,padKeys={},usingPad=false,touchMode=matchMedia('(pointer:coarse)').matches;
import {startFlight,fly,local,elevation} from "@@flight.js@@";
import {stream} from "@@open-terrain.js@@";
import {pieces,advance,paint,bankHeight} from "@@fragments.js@@";
import {environment,splash} from "@@audio.js@@";
let fragments=[],lastSplash=-10;
import {shapes} from "@@boulder.js@@";
import {gpuTimer,Governor,resolution,tiers} from "@@quality.js@@";
import {riverMirror} from "@@reflections.js@@";
let timer,governor,quality=3,debugQuality=null,reflect,pressureObserver,restFrame=0;
const rainCounts=[22,34,48,70,90],flakeCounts=[16,26,38,58,75],burstScales=[.34,.46,.58,.72,.8]; // particle budget halved (heat)
import * as THREE from "@@vendor/three.module.min.js@@";
import {softwareRenderer} from "@@software-renderer.js@@";
import {createWaterMaterial,setWaterQuality} from "@@water.js@@";
import {weatherForGame,fogColor,createSkyMaterial,lightRig,applyRigToSky,cloudCover} from "@@weather.js@@";
import {effectStyle,particles} from "@@effects.js@@";
import {createFilm,createDust,createSunGlow,createSpeedStreaks,createBirds,addIridescence,filmStrength} from "@@film.js@@";
const filmUniforms={uTime:{value:0},uDusk:{value:0}};
let film,dust,sunGlow,streaks,birds;
import {missionAt,stageAt,landHeight,groundColor,treeDensity} from "@@campaign.js@@";
import {LEVELS,loadSave,storeSave,resetSave,createMission,startMission,briefingLines,debriefLines,missionBriefing,missionEvent,missionDistance,missionSample,missionType,takeoffSample,landingSample,missionLabel,objectiveLabel,guidanceStep} from "@@missions.js@@";
import {airfieldForStage} from "@@airport.js@@";
import {loadLang,storeLang,t} from "@@i18n.js@@";
import {levelDef} from "@@missions.js@@";
let lang=loadLang(localStorage);const T=k=>t(lang,k);const def=()=>levelDef(mission,lang);
let mission=null;
import {audioEnabled,gun,rocketLaunch,boom,signal,impact,ambient,resetMusic,celebrate} from "@@audio.js@@";
import {CHUNK,chunkDelta} from "@@streaming.js@@";
import {clamp,hash,riverCenter,riverWidth,banks,coastFactor,regionName,islandsForChunk,presets,createGame,stepGame} from "@@engine.js@@";
const $=id=>document.getElementById(id);
const view=$('viewport'), gameEl=$('game'), overlay=$('overlay');
let fallback=false,renderer,scene,camera,world,aircraft,planeShadow,shieldRing,skyMesh,skyMat,hemi,sun,rim,rainCanvas,rainCtx,glowTexture,game=createGame(),mode='ready',last=0,camX=0,records=new Map(),chunks=new Map(),shotRecords=new Map(),effects=[],noticeTimer=0,soundOn=true,ac;
const token=/^#(host|join)=([a-f0-9]{24})$/.exec(location.hash);
const lan=false;
let wingman,wingShield,action='',polling=false,round=0,awaiting=false;
// Hidden surprise: type MUSE (or OMID), or tap the score five times.
const egg={seq:'',taps:0,active:false,awarded:false,mesh:null};
function activateEgg(){
 if(egg.active)return;egg.active=true;
 if(!fallback&&aircraft){egg.mesh=aircraft.clone(true);egg.mesh.traverse(o=>{if(o.isMesh)o.material=new THREE.MeshStandardMaterial({color:0xffd76e,metalness:.85,roughness:.25,emissive:0xcc8800,emissiveIntensity:.45});});scene.add(egg.mesh);}
 if(!egg.awarded){egg.awarded=true;game.bonus+=1000;}
 notice('✦ Du hittade Muse! +1000 ✦');beep(1175,.25,'sine',.07);setTimeout(()=>beep(1568,.3,'sine',.06),140);
}
function controls(){
 const free=!lan&&$('route').value!=='river';
 for(const el of document.querySelectorAll('.axes'))el.textContent=free?T('height'):T('speedAxis');
 $('stick').setAttribute('aria-label',free?'Stick: course and height':'Stick: direction and speed');
 if(!lan&&mode!=='briefing')$('subtitle').textContent=free?($('route').value==='peace'?(lang==='sv'?'Utforska i egen takt.':'Explore at your own pace.'):(lang==='sv'?'Håll målet i sikte tills ringen sluts.':'Keep the target in sight until the ring closes.')):(lang==='sv'?'Följ floden och samla bränsle.':'Follow the river and collect fuel.');

}
if(!lan)game=startFlight('relaxed',1);
controls();$('route').onchange=controls;$('route').parentElement.hidden=true;$('startLevel').parentElement.hidden=true;
if(lan){
 $('route').parentElement.hidden=true;
 $('wifi').hidden=true;$('network').hidden=token[1]!=='host';
 if(token[1]==='join')for(const el of [$('difficulty'),$('startLevel')])el.parentElement.hidden=true;
 $('subtitle').textContent=(token[1]==='host'?'Spelare 1 · Välj spelläge. ':'Spelare 2 · Värden väljer spelläge. ')+'Du är vit. Det andra planet är blått. I duell styr upp och ner din position. Skjut framåt och träffa först fem gånger.';
}
function banner(text){$('connection').hidden=!text;$('connection').textContent=text}
async function poll(){
 if(polling||!lan)return;
 polling=true;
 try{
  const sent=action;
  const r=await Promise.reject('Offline',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:token[2],action:sent,kind:$('match').value,tempo:$('difficulty').value,level:$('startLevel').value,keys:mode==='play'?input():{}}),signal:AbortSignal.timeout(2500)});
  if(!r.ok)throw Error('wifi');
  const msg=await r.json();if(action===sent)action='';
  if(msg.state&&msg.round!==round){
   round=msg.round;awaiting=false;fragments=[];lastSplash=-10;
   for(const g of chunks.values())disposeGroup(g);chunks.clear();
   for(const a of records.values())disposeGroup(a);records.clear();
   for(const a of shotRecords.values())a.removeFromParent();shotRecords.clear();
   for(const e of effects)removeEffect(e);effects=[];camX=msg.state.x;resetMusic();
  }
  if(msg.state&&!awaiting){
   game=msg.state;terrain();syncObjects();events();hud();
   if(game.over&&mode!=='over'){banner('');showMenu('over');return}
  }
  banner(!msg.state||awaiting?'Väntar på den andra spelaren…':!msg.running?'Matchen är pausad':'');
 }catch{banner('Ingen kontakt med värddatorn. Försöker igen…')}
 finally{polling=false;if(mode!=='over'||action)setTimeout(poll,mode==='play'?22:250)}
}
const keys=new Set(), touchKeys=new Set(), heldPointers=new Map();
let high=0;try{high=Number(localStorage.getItem('river-glide-3d-best'))||0;}catch{}
let campaign=loadSave(localStorage);
// Wow opening (Omid 2026-12-28): no intro film. The game opens inside the
// real hero scene — golden Alps, low sweep over the valley water, his plane
// crossing the camera with afterburner — menu already present, any press
// settles the sweep. Reduced motion gets the living backdrop, no sweep.
let openingT=0,openingFrozen=false;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function heroBackdrop(){
 game=startFlight('relaxed',4,true);game.missionLevel=4;game.peace=true;
 game.x=3*21600-62;game.z=18;game.yaw=.30; // valley mouth: village, water, Matterhorn ahead
 game.speed=25;game.boostVisual=.9;game.bank=-.42;game.trail=-.42;game.climb=.12;
 game.y=Math.max(14,elevation(game.x,game.z)+11);game.alt=11;camX=game.x;
}
function finishOpening(){openingT=Math.max(openingT,5);gameEl.classList.remove('opening');}
function autosave(){storeSave(localStorage,campaign);}
function showBriefing(level){
 campaign.level=Math.max(1,Math.min(LEVELS.length,level));autosave();
 clearAirport();clearGuide();mission=createMission(campaign.level,0);
 try{if(!lan)heroBackdrop();ensureAirport();ensureGuide();}catch{}
 document.querySelector('.panel').scrollTop=0;mode='briefing';gameEl.classList.remove('playing');overlay.hidden=false;const tf=$('tapFly');if(tf)tf.hidden=true;
 $('headline').innerHTML='River Glide<span>3D</span>';
 $('subtitle').textContent=T('level')+' '+mission.level+' · '+def().region+' — '+def().name;
 $('briefing').textContent=[def().story,'🎯 '+def().brief,(mission.def.finish==='carrier'?'🚢':mission.def.finish==='refuel'?'⛽':'🛬')+' '+def().base+' · +'+mission.def.points+(innerWidth<640?'':' · '+def().weather)].join('\n');
 if(campaign.done){
  $('headline').textContent=T('missionDone');
  $('briefing').textContent=lang==='sv'?'Alla från Iris är hemma. 12 av 12 uppdrag klara.':'Everyone from Iris is home. All 12 missions complete.';
 }
 $('results').hidden=true;$('start').textContent=campaign.done?T('replay'):(campaign.level>1||campaign.completed>0?T('cont')+campaign.level:T('start'));$('pause').disabled=true;
}
function applyLang(){
 document.documentElement.lang=lang;
 const set=(id,key)=>{const e=$(id);if(e)e.textContent=T(key)};
 set('lblScore','score');set('lblBest','best');set('lblFuel','fuel');set('lblLives','lives');
 set('lblSpeed','speed');set('lblFlown','flown');set('lblFinalScore','score');set('lblFinalDist','distance');
 set('lblRoute','mode');set('lblTempo','tempo');set('lblStartLevel','startLevel');
 set('rotateTitle','rotate');set('rotateSub','rotateSub');set('configTitle','settings');set('back','back');
 set('tapFlyText','tapToFly');set('newFlight','newFlight');
 $('restartCampaign').textContent=T('restart');$('restartCampaign').title=T('restartTitle');
 $('tune').textContent=T('settings');
 for(const e of document.querySelectorAll('.i18n-steer'))e.textContent=T('steer');
 for(const e of document.querySelectorAll('.i18n-brake'))e.textContent=T('brake');
 for(const e of document.querySelectorAll('.i18n-boost'))e.textContent=T('boost');
 for(const e of document.querySelectorAll('.i18n-rocket'))e.textContent=T('rocket');
 for(const e of document.querySelectorAll('.i18n-pause'))e.textContent=T('pause');
 const opt=(id,i,key)=>{const e=$(id);if(e&&e.options[i])e.options[i].textContent=T(key)};
 opt('route',0,'modeOpen');opt('route',1,'modePeace');opt('route',2,'modeRiver');
 opt('difficulty',0,'calm');opt('difficulty',1,'normal');opt('difficulty',2,'fast');
 opt('match',0,'coop');opt('match',1,'vs');
 const regions=lang==='sv'?['Floddalen','Stilla havet','Nattattack','Alperna','Arktis','Öknen']:['River Valley','Calm Sea','Night Strike','The Alps','Arctic','Desert'];
 regions.forEach((r,i)=>{const e=$('startLevel');if(e&&e.options[i])e.options[i].textContent=(i+1)+' · '+r;});
 $('langSel').value=lang;
 if(mode==='briefing'&&mission)showBriefing(campaign.level);
 hud();
}
function fireworks(){
 for(let i=0;i<7;i++)setTimeout(()=>{if(mode==='play')explosion(game.x+(Math.random()-.5)*36,game.z+26+Math.random()*22,'boss',game.y+6+Math.random()*9);},i*380);
}
const p=(x,y,z)=>new THREE.Vector3(x,y,z);
const color=(hex)=>new THREE.Color(hex);
const mat=(hex,rest={})=>new THREE.MeshStandardMaterial({color:hex,roughness:.85,...rest});
const grass=mat(0x688848),sand=mat(0xb9a777),rock=mat(0x5f6a62,{roughness:.95}),pine=mat(0x315e48),pine2=mat(0x4d7952),trunk=mat(0x655441),white=mat(0xf4eadb),dark=mat(0x233d48),orange=mat(0xe88739),canopy=new THREE.MeshPhysicalMaterial({color:0x1d5f73,metalness:.55,roughness:.12,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.5}),gold=mat(0xffcd6e,{emissive:0xf9a52a,emissiveIntensity:.13}),red=mat(0xd7593c),steel=mat(0x78867a),wood=mat(0xb28c56),fighterMat=mat(0x9e4735),fighterWing=mat(0xc16c4a),hostileMat=mat(0xff8052,{emissive:0xff360d,emissiveIntensity:1.35}),boostMat=mat(0x55c4ef,{emissive:0x2d99ca,emissiveIntensity:.75});
addIridescence(canopy,filmUniforms,.55);
const unitBox=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,12,8),coneGeo=new THREE.ConeGeometry(1,1,7),cylGeo=new THREE.CylinderGeometry(1,1,1,10);
function box(w,h,d,x,y,z,m,parent){const a=new THREE.Mesh(unitBox,m);a.scale.set(w,h,d);a.position.set(x,y,z);parent.add(a);return a;}
function ball(rx,ry,rz,x,y,z,m,parent){const a=new THREE.Mesh(sphereGeo,m);a.scale.set(rx,ry,rz);a.position.set(x,y,z);parent.add(a);return a;}
function cylinder(r,h,x,y,z,m,parent){const a=new THREE.Mesh(cylGeo,m);a.scale.set(r,h,r);a.position.set(x,y,z);parent.add(a);return a;}
function wing(points,thickness,m,group,y=0){
  const shape=new THREE.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});
  const mesh=new THREE.Mesh(geo,m);mesh.rotation.x=Math.PI/2;mesh.position.y=y;group.add(mesh);return mesh;
}
function makeAircraft(){
 const g=new THREE.Group();
 const skin=mat(0x677a87,{metalness:.42,roughness:.48}),edge=mat(0x394857),steel=mat(0x9caab2);
 ball(.4,.36,2.1,0,.1,-.28,skin,g);
 ball(.25,.25,.69,0,.37,-.66,canopy,g);
 wing([[-.24,-1.3],[-2.35,.49],[-2.35,.78],[0,.49],[2.35,.78],[2.35,.49],[.24,-1.3]],.084,skin,g,.14);
 const hot=new THREE.MeshBasicMaterial({color:0xffae59});
 for(const d of [-1,1]){
  const fin=box(.068,.84,.64,d*.36,.56,1.05,edge,g);
  fin.rotation.z=-d*.24;fin.rotation.x=.45;
  wing([[.21*d,.54],[1.24*d,1.6],[1.17*d,1.8],[.22*d,1.45]],.07,skin,g,.07);
  ball(.058,.058,.49,d*2.31,.13,.55,steel,g);
  box(.08,.055,.18,d*2.31,.13,.9,d<0?orange:boostMat,g);
  ball(.26,.26,1.19,d*.265,.05,.33,edge,g);
  const nozzle=cylinder(.208,.4,d*.265,.055,1.43,dark,g);nozzle.rotation.x=Math.PI/2;
  ball(.159,.159,.055,d*.265,.055,1.64,hot,g);
  const flame=ball(.117,.117,.26,d*.265,.055,1.67,new THREE.MeshBasicMaterial({color:0xff882e,transparent:true,opacity:.57}),g);flame.name='jet';
 }
  const upgrade=!fallback&&model('aircraft');
 if(upgrade){
  for(const child of [...g.children])if(child.name!=='jet')g.remove(child);else{child.position.z=1.83;child.scale.x=.072;child.scale.y=.072;child.material.opacity=.29;child.material.color.set(0xff9859);}
  g.add(upgrade);
  for(const side of ['left','right'])for(const kind of ['aileron','elevator']){
   const surface=model(kind+'-'+side);if(!surface)continue;surface.name=kind+'-'+side;surface.position.set(0,kind==='aileron'?.13:.10,kind==='aileron'?.685:1.62);g.add(surface);
  }
 }
 if(!fallback){
  // Navigation strobes: red left, green right, blinking in the render loop.
  for(const d of [-1,1]){const nav=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({color:d<0?0xff3b30:0x2ee66b,transparent:true,opacity:.9}));nav.name=d<0?'nav-left':'nav-right';nav.position.set(d*2.35,.16,.62);g.add(nav);}
  // Stylized translucent exhaust sheets, purely a visual arcade boost effect.
  const geo=new THREE.PlaneGeometry(1,1);geo.rotateX(Math.PI/2);
  const flameMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{power:{value:0},time:{value:0}},vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vUV;uniform float power,time;void main(){float t=vUV.y;float u=abs(vUV.x-.5)*2.;float width=.8*pow(1.-t,.65)+.08;float a=1.-smoothstep(width*.18,width,u);float flicker=.84+.16*sin(time*43.+t*52.);vec3 c=mix(vec3(1.,.51,.13),vec3(.30,.38,1.),smoothstep(.10,.62,t));c=mix(c,vec3(1.,.94,.76),pow(max(0.,1.-u),5.)*(1.-t));gl_FragColor=vec4(c,a*pow(1.-t,.65)*power*flicker*.85);}`});
  for(const d of [-1,1]){const plume=new THREE.Group();plume.name='boost-jet';plume.position.set(d*.265,.055,2.4);for(const r of [0,Math.PI/2]){const m=new THREE.Mesh(geo,flameMat);m.rotation.z=r;plume.add(m);}plume.visible=false;g.add(plume);}
 }
 return g;
}

function makeFighter(boss=false,profile=null){
 const g=new THREE.Group(),scale=boss?2.45:.83;
 ball(.27,.29,1.52,0,.03,.10,fighterMat,g);
 wing([[-.20,-.57],[-2.08,-.28],[-2.00,.38],[-.35,.62],[.35,.62],[2,.38],[2.08,-.28],[.2,-.57]],.13,fighterWing,g,.08);
 wing([[-.12,.87],[-.85,1.01],[-.88,1.40],[.88,1.4],[.85,1.01],[.12,.87]],.10,fighterMat,g,.19);
 ball(.21,.21,.45,0,.26,-.43,canopy,g);
 for(const side of [-1,1]){box(.24,.18,.53,side*1.67,.02,.02,white,g);ball(.19,.20,.53,side*.73,.03,-.15,dark,g);const prop=cylinder(.12,.22,side*.73,.05,-.65,orange,g);prop.rotation.x=Math.PI/2;const blade=box(.78,.045,.045,side*.73,.05,-.78,dark,g);blade.name='propeller';}
 box(.1,.45,.53,0,.24,1.14,fighterWing,g);
 if(boss){for(const x of [-1.4,1.4])ball(.22,.24,.64,x,.03,.1,dark,g);ball(.39,.15,.39,0,.35,.3,orange,g);}
 if(profile){const material=mat(profile.color,{metalness:.22,roughness:.52});const accent=mat(profile.accent,{emissive:profile.accent,emissiveIntensity:.23});
  g.traverse(o=>{if(o.isMesh&&(o.material===fighterMat||o.material===fighterWing))o.material=material;});
  for(const side of [-1,1]){box(.26,.26,.27,side*1.86,.13,-.34,accent,g);
  if(profile.index%2===1)ball(.22,.24,.8,side*1.52,.04,.22,dark,g);
  if(profile.index>=3)wing([[side*.18,.62],[side*1.65,.85],[side*1.65,1.31],[side*.1,1.21]],.12,material,g,.13);}
  g.userData.customMaterials=[material,accent];}
 g.rotation.y=Math.PI;g.scale.setScalar(scale);return g;
}
function makePower(o){
 const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.10,8,32),boostMat);g.add(ring);
 const core=new THREE.Mesh(new THREE.OctahedronGeometry(.73),o.kind==='shield'?gold:boostMat);g.add(core);box(.6,.11,.06,0,.01,.67,white,g);if(o.kind==='shield')box(.11,.6,.06,0,.01,.67,white,g);return g;
}

function makeBoat(o){
 const g=new THREE.Group();
 ball(1.03,.43,1.88,0,.45,0,dark,g);
 box(1.51,.20,2.52,0,.77,0,red,g);
 box(.91,.49,1.07,0,1.05,.1,white,g);
 box(.76,.19,.1,0,1.14,-.48,canopy,g);
 cylinder(.064,.8,0,1.41,.4,steel,g);
 const upgrade=!fallback&&model('boat');
 if(upgrade){g.clear();g.add(upgrade);}
 const wake=new THREE.Mesh(new THREE.PlaneGeometry(3.2,5.6,1,1),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time:{value:0}},side:THREE.DoubleSide,
  vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vUV;uniform float time;void main(){float y=1.-vUV.y;float lane=abs(vUV.x-.5);float fork=abs(lane-(.07+.35*y));float foam=(1.-smoothstep(.012,.065,fork))*(.47+.53*sin((y*29.-time*9.)+lane*11.));float center=exp(-lane*lane*75.)*.23;float a=clamp((foam+center)*(1.-y)*.73,0.,.72);gl_FragColor=vec4(.76,.94,.91,a);}'
 }));wake.rotation.x=-Math.PI/2;wake.position.set(0,.045,4.1);wake.name='boatWake';g.add(wake);
 return g;
}
// Iris chapter props and objective checks. Flight physics stays in flight.js.
function makeGroundBot(){
 const g=new THREE.Group();
 box(4,2,3,0,-1,0,dark,g);box(3,1,2,0,.4,0,red,g);
 for(const side of [-1,1])box(.7,1.3,4,side*2,-1.45,0,steel,g);
 ball(.85,.85,.85,0,1.2,0,orange,g);return g;
}
function chapterTarget(m){
 const type=m.def.type,o=m.def.stage*21600;
 let x=o,z=0,label='',icon='◆';
 if(type==='exam'||type==='deck'){x=airport.x;z=airport.z;label=def().base;}
 else if(type==='canyon'){z=550;label=lang==='sv'?'Dalen':'Valley';}
 else if(type==='orbit'){x=o+36;z=205;label=lang==='sv'?'Flotten':'Raft';}
 else if(type==='drop'){x=o+12;z=330;label=lang==='sv'?'Lägret':'Camp';}
 else if(type==='turnback'){
  const a=game.elapsed*.065;x=o+22+Math.sin(a)*58;z=425-Math.cos(a)*58;
  label=lang==='sv'?'Piloten':'Pilot';icon='✈';
 }else return null;
 return {x,z,y:Math.max(0,elevation(x,z))+(type==='turnback'?15:6),label,icon,color:'#ffdb73'};
}
function chapterCheck(m,dt){
 const k=m.def.type,g=game;
 if(k==='duel'||k==='guard'){
  const ground=k==='duel'&&m.progress===1;
  if(!g.objects.length){
   const spawn=missionSpawn(m.def.stage+1);
   const count=k==='guard'?2-m.progress:1;
   for(let i=0;i<count;i++){
    let x=spawn.x+(k==='guard'?14+i*18:0),z=spawn.z+(ground?185:k==='guard'?108+i*55:92);
    if(ground){
     for(let j=0;j<90&&elevation(x,z)<.5;j++){x=spawn.x+Math.sin(j)*j*.5;z=spawn.z+185+j*.55;}
    }
    const y=Math.max(0,elevation(x,z))+(ground?2:12);
    g.objects.push({id:++g.serial,x,d:z,y,type:'enemy',variant:ground?'groundBot':'skyBot',phase:0,flight:0,hp:1,maxHP:1,iris:true});
   }
  }
  for(const bot of g.objects){
   if(bot.variant==='groundBot')continue;
   if(k==='guard'){
    const dx=airport.x-bot.x,dz=airport.z-bot.d,r=Math.hypot(dx,dz);
    if(r<20){g.over=true;return;}
    bot.x+=dx/r*dt*6;bot.d+=dz/r*dt*6;bot.phase=Math.atan2(dx,dz);
   }else bot.x+=Math.cos(g.elapsed*.8)*dt*3;
   bot.y=Math.max(0,elevation(bot.x,bot.d))+12;
  }
  return;
 }
 const p=chapterTarget(m);if(!p)return;
 const dx=g.x-p.x,dz=g.z-p.z,r=Math.hypot(dx,dz);
 let done=false;
 if(k==='exam'){
  if(m.progress===0&&g.bank<-.34)m.progress=1;
  else if(m.progress===1&&g.bank>.34)m.progress=2;
  else if(m.progress===2){m.objT=Math.abs(g.bank)<.14?m.objT+dt:0;done=m.objT>1;}
 }
 if(k==='canyon'){
  if(Math.abs(dx)<64&&g.alt<16&&g.z>250&&g.z<550)m.objT+=g.speed*dt;
  m.progress=Math.min(100,Math.floor(m.objT/1.6));done=m.objT>=160;
 }
 if(k==='orbit'){
  const a=Math.atan2(dx,dz);
  if(r>=25&&r<=105){
   if(m.lastBearing!=null){const delta=a-m.lastBearing;m.objT+=Math.atan2(Math.sin(delta),Math.cos(delta));}
   m.lastBearing=a;
  }else m.lastBearing=null;
  m.progress=Math.min(100,Math.floor(100*Math.abs(m.objT)/Math.PI));done=m.progress>=100;
 }
 if(k==='drop')done=r<39&&g.alt>=12&&g.alt<=30&&g.braking;
 if(k==='turnback'){
  if(g.shots.length)m.progress=0;
  else if(r<64&&g.boostActive&&!m.wasBoost)m.progress++;
  m.wasBoost=g.boostActive;done=m.progress>=2;
 }
 if(k==='deck')done=r<155&&Math.abs(dx)<33&&Math.abs(g.bank)<.32&&g.speed<20&&Math.abs(Math.cos(g.yaw))>.85;
 if(done&&missionEvent(m,'resolved')==='done'){endCombat();notice(landingNotice());beep(1175,.35,'triangle',.08);}
}

function makeDrone(){
 const g=new THREE.Group();
 box(1.85,.30,1.02,0,.06,0,dark,g);ball(.34,.28,.7,0,.26,-.1,red,g);
 for(const x of [-1.12,1.12]){box(.35,.25,1.0,x,0,0,steel,g);cylinder(.49,.065,x,.24,0,dark,g);cylinder(.25,.07,x,.28,0,red,g);}
 return g;
}
function makeFuel(){
 const g=new THREE.Group();
 const lightmat=new THREE.MeshBasicMaterial({color:0xb9f485,transparent:true,opacity:.52,side:THREE.DoubleSide});
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.45,1.64,40),lightmat);ring.rotation.x=-Math.PI/2;ring.position.y=.12;g.add(ring);
 box(2.35,.17,2.0,0,.13,0,steel,g);
 for(const x of [-.47,.47]){box(.79,1.24,.81,x,.83,0,gold,g);box(.45,.13,.30,x,1.52,0,dark,g);box(.52,.56,.035,x,.9,-.422,dark,g);}
 const c=document.createElement('canvas');c.width=256;c.height=64;const t=c.getContext('2d');t.fillStyle='#153e32';t.fillRect(0,0,256,64);t.fillStyle='#d9ffae';t.textAlign='center';t.font='bold 34px sans-serif';t.fillText('FUEL',128,44);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));label.position.y=2.30;label.scale.set(2.8,.7,1);g.add(label);return g;
}
function makeBridge(o){
 const g=new THREE.Group(),parts=bridgeParts(o.width,o.gap),material=new THREE.MeshStandardMaterial({roughness:.72}),mesh=new THREE.InstancedMesh(unitBox,material,parts.length),dummy=new THREE.Object3D(),col=new THREE.Color();
 parts.forEach((v,i)=>{dummy.position.set(v.x,v.y,-v.z);dummy.rotation.z=v.r;dummy.scale.set(v.w,v.h,v.l);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,col.set(v.c));});
 mesh.castShadow=true;mesh.receiveShadow=true;g.userData.customMaterials=[material];g.add(mesh);return g;
}
function meshFrom(vertices,colors,indices,m){
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 if(colors)geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));if(indices)geo.setIndex(indices);geo.computeVertexNormals();return new THREE.Mesh(geo,m);
}
const terrainDetail=new THREE.TextureLoader().load(spriteAsset('terrain-detail')||globalThis.rgAssets['./textures/terrain.webp']);terrainDetail.wrapS=terrainDetail.wrapT=THREE.RepeatWrapping;terrainDetail.colorSpace=THREE.SRGBColorSpace;terrainDetail.anisotropy=4;
const terrainMat=new THREE.MeshStandardMaterial({vertexColors:true,bumpMap:terrainDetail,roughness:.92,bumpScale:.30,side:THREE.DoubleSide,envMapIntensity:.3});
const terrainUniforms={uTime:{value:0},uCloudShadow:{value:.55}};
// A baked 3D canopy tile supplies distant forest micro-detail without adding trees.
const canopyURL=spriteAsset('forest-canopy');if(canopyURL){
 const canopyTex=new THREE.TextureLoader().load(canopyURL);canopyTex.wrapS=canopyTex.wrapT=THREE.RepeatWrapping;canopyTex.colorSpace=THREE.SRGBColorSpace;canopyTex.anisotropy=4;
 terrainMat.onBeforeCompile=shader=>{shader.uniforms.canopyTex={value:canopyTex};shader.uniforms.uTime=terrainUniforms.uTime;shader.uniforms.uCloudShadow=terrainUniforms.uCloudShadow;shader.fragmentShader='uniform sampler2D canopyTex;uniform float uTime,uCloudShadow;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 #if defined(USE_COLOR) && defined(USE_BUMPMAP)
   float forestMask=smoothstep(.01,.10,vColor.g-vColor.r)*smoothstep(.015,.05,vColor.g-vColor.b);
   vec3 crown=texture2D(canopyTex,vBumpMapUv*.275).rgb;
   diffuseColor.rgb=mix(diffuseColor.rgb,crown*vec3(.62,.78,.68),forestMask*.55);
   // Procedural micro-detail (Shopify uber-shader lesson): two-scale value
   // noise breaks up flat vertex colour without any extra texture.
   vec2 mp=vBumpMapUv*vec2(420.,420.);
   float mh=fract(sin(dot(floor(mp),vec2(127.1,311.7)))*43758.5453);
   float mh2=fract(sin(dot(floor(mp*.13),vec2(269.5,183.3)))*28001.8384);
   diffuseColor.rgb*=0.82+mh*.24+mh2*.16;
   float patchiness=fract(sin(dot(floor(mp*.021),vec2(41.3,289.1)))*24634.6);
   diffuseColor.rgb*=mix(vec3(.86,.98,.82),vec3(1.10,1.04,.86),patchiness);
   // Snow sparkle (Ski the Alps): sun glints on bright snowfields.
   float snowLum=dot(diffuseColor.rgb,vec3(.333));
   float glint=step(.9965,fract(sin(dot(floor(mp*2.7)+floor(uTime*2.5),vec2(127.1,311.7)))*43758.5453));
   diffuseColor.rgb+=glint*smoothstep(.62,.92,snowLum)*vec3(.55,.58,.60);
   vec2 cp=vBumpMapUv*vec2(3.1,3.1)+vec2(uTime*.004,uTime*.0016);
   vec2 ci=floor(cp),cf=fract(cp);vec2 cu=cf*cf*(3.-2.*cf);
   float ch00=fract(sin(dot(ci,vec2(127.1,311.7)))*43758.5453);
   float ch10=fract(sin(dot(ci+vec2(1.,0.),vec2(127.1,311.7)))*43758.5453);
   float ch01=fract(sin(dot(ci+vec2(0.,1.),vec2(127.1,311.7)))*43758.5453);
   float ch11=fract(sin(dot(ci+vec2(1.,1.),vec2(127.1,311.7)))*43758.5453);
   float cn=mix(mix(ch00,ch10,cu.x),mix(ch01,ch11,cu.x),cu.y);
   float cloudShade=smoothstep(.55,.9,cn);
   diffuseColor.rgb*=1.-cloudShade*.38*uCloudShadow;
 #endif`);};
 terrainMat.customProgramCacheKey=()=> 'forest-canopy-v7-hero';
}
const snowMat=mat(0xc9e1eb),iceMat=mat(0xbbd8e6,{roughness:.33,metalness:.12}),buildingMat=mat(0x5d707c,{metalness:.28,roughness:.55,envMapIntensity:.9}),windowMat=mat(0xffd9a0,{emissive:0xffb34d,emissiveIntensity:2.1,metalness:.4,roughness:.25});
const leafMaterial=mat(0xffffff);
const waterMat=createWaterMaterial();
function makeChunk(index,lod="near"){
 const STEP=lod==="near"?[4,3,2,1.5,1][quality]:quality>=3?4:6;
 const start=index*CHUNK,g=new THREE.Group();g.userData.lod=lod;g.userData.q=quality;const n=CHUNK/STEP, offsets=[0,.75,2,4,7,10,14,20,28,37,48,62,80,100,124];
 for(const side of [-1,1]){
  const v=[],c=[],idx=[],uv=[];
  for(let j=0;j<=n;j++){
   const d=start+j*STEP,edge=riverCenter(d)+side*riverWidth(d)/2;
   for(let i=0;i<offsets.length;i++){
    const a=offsets[i];v.push(edge+side*a,landHeight(d,a,side,game.scenerySeed),-d);uv.push((edge+side*a)/9,d/9);
    const legacy=color(groundColor(d,a,side,game.scenerySeed)),st=stageAt(d),rgb=terrainRGB(edge+side*a,d,landHeight(d,a,side,game.scenerySeed),.25,+(st===4),+(st===5));const base=legacy.lerp(new THREE.Color().setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,THREE.SRGBColorSpace),.53);c.push(base.r,base.g,base.b);
    if(j<n&&i<offsets.length-1){const k=j*offsets.length+i;idx.push(k,k+1,k+offsets.length+1,k,k+offsets.length+1,k+offsets.length);}
   }
  }
  const land=meshFrom(v,c,idx,terrainMat);land.receiveShadow=true;land.castShadow=true;land.geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.add(land);
 }
 // Continuous water mesh, including the shallow turquoise edges.
 const v=[],c=[],idx=[],edge=[],sea=[],rows=Array.from({length:33},(_,i)=>i/16-1);
 for(let j=0;j<=n;j++){
  const d=start+j*STEP,w=riverWidth(d)/2;
  for(let i=0;i<rows.length;i++){
   const a=rows[i];v.push(riverCenter(d)+w*a,0,-d);edge.push(a);sea.push(coastFactor(d));
   const base=color(0x166c80).lerp(color(0x45b9a2),Math.pow(Math.abs(a),5)).lerp(color(0x175c8d),coastFactor(d)*.8);c.push(base.r,base.g,base.b);
   if(j<n&&i<rows.length-1){const k=j*rows.length+i;idx.push(k,k+1,k+rows.length+1,k,k+rows.length+1,k+rows.length);}
  }
 }
 const waterMesh=meshFrom(v,c,idx,waterMat);
 waterMesh.geometry.setAttribute('aEdge',new THREE.Float32BufferAttribute(edge,1));
 waterMesh.geometry.setAttribute('aSea',new THREE.Float32BufferAttribute(sea,1));
 g.add(waterMesh);
 // Low-poly fir trees and rocks, all anchored in the terrain.
 const dummy=new THREE.Object3D(),trees=[],stones=[];
 for(const side of [-1,1]){
  for(let i=0;i<(lod==="near"?[24,36,64,100,150][quality]:[8,12,16,24,32][quality]);i++){
   const seed=index*461+i*17+side*113+game.scenerySeed,d=start+hash(seed)*CHUNK,off=4+hash(seed+1)*23;
   if(hash(seed+77)>treeDensity(d))continue;
   const x=riverCenter(d)+side*(riverWidth(d)/2+off),y=landHeight(d,off,side,game.scenerySeed),s=.72+hash(seed+2)*1.35;
   trees.push({x,y,z:-d,s,rot:hash(seed+4)*6.28,variant:hash(seed+5)>.5});
  }
  for(let i=0;i<(lod==="near"?[6,10,14,24,35][quality]:5);i++){
   const seed=index*521+i*23+side*11,d=start+hash(seed)*CHUNK,off=1.6+hash(seed+7)*14;
   stones.push({x:riverCenter(d)+side*(riverWidth(d)/2+off),y:landHeight(d,off,side,game.scenerySeed),z:-d,s:.4+hash(seed+12)*1.0,rot:hash(seed+5)*6.28});
  }
 }
 if(stageAt(start)===1&&trees.length){const palms=model('palm');if(palms){for(const m of palms.children){const batch=new THREE.InstancedMesh(m.geometry,m.material,trees.length);trees.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.setScalar(v.s*.85);dummy.rotation.set(0,v.rot,0);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)});batch.castShadow=quality>=2;g.add(batch);}trees.length=0;}}
 const cards=stageAt(start)!==4?forestCards(lod==="near"?quality:Math.min(1,quality)):null;
 const pineGeo=cards?.geometry||pineGeometry(lod==="near"?quality:Math.min(1,quality));
 const trunks=new THREE.InstancedMesh(cylGeo,trunk,trees.length),cones=new THREE.InstancedMesh(pineGeo||coneGeo,cards?.material||leafMaterial,trees.length*(pineGeo?1:2));
 trees.forEach((t,i)=>{
  dummy.position.set(t.x,t.y+t.s*.4,t.z);dummy.scale.set(t.s*.11,t.s*.8,t.s*.11);dummy.rotation.set(0,t.rot,0);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
  const cc=color(t.variant?0x5c865b:0x315e48);
  if(pineGeo){dummy.position.y=t.y+t.s*(cards?1.52:1.67);dummy.scale.set(t.s*.83,t.s*(cards?3.04:2.88),t.s*.83);dummy.updateMatrix();cones.setMatrixAt(i,dummy.matrix);cones.setColorAt(i,cc);}
  else{dummy.position.y=t.y+t.s*1.32;dummy.scale.set(t.s*.87,t.s*2.05,t.s*.87);dummy.updateMatrix();cones.setMatrixAt(i*2,dummy.matrix);
  dummy.position.y=t.y+t.s*2.05;dummy.scale.set(t.s*.6,t.s*1.64,t.s*.6);dummy.updateMatrix();cones.setMatrixAt(i*2+1,dummy.matrix);
  cones.setColorAt(i*2,cc);cones.setColorAt(i*2+1,cc.clone().multiplyScalar(1.12));}
 });
 const [vertices,faces]=shapes[lod==='near'?Math.max(0,quality-2):0];
 const stone=new THREE.BufferGeometry();
 stone.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 stone.setIndex(faces);stone.computeVertexNormals();
 const rocks=new THREE.InstancedMesh(stone,rock,stones.length);
 stones.forEach((t,i)=>{dummy.position.set(t.x,t.y+t.s*.24,t.z);dummy.scale.set(t.s,t.s*.65,t.s*.85);dummy.rotation.set(.16,t.rot,.1);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);});
 cones.castShadow=rocks.castShadow=lod==="near"&&quality>=2;cones.receiveShadow=rocks.receiveShadow=true;
 if(!cards)g.add(trunks);g.add(cones,rocks);
 if(quality>=2&&trees.length){
  const shrubs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),leafMaterial,trees.length);
  trees.forEach((v,i)=>{dummy.position.set(v.x+.6,v.y+.36,v.z+.2);dummy.scale.set(v.s*.86,v.s*.6,v.s*.72);dummy.rotation.set(.15,v.rot,.1);dummy.updateMatrix();shrubs.setMatrixAt(i,dummy.matrix);shrubs.setColorAt(i,color(v.variant?0x5e9248:0x32715a));});
  shrubs.castShadow=lod==="near"&&quality>=3;shrubs.receiveShadow=true;g.add(shrubs);
 }
 for(const side of [-1,1])for(let i=0;i<(lod==="near"?7:3);i++){
  const seed=index*137+side*89+i*17+game.scenerySeed,d=start+hash(seed)*CHUNK,stage=stageAt(d),off=4+hash(seed+2)*17,x=riverCenter(d)+side*(riverWidth(d)/2+off),y=landHeight(d,off,side,game.scenerySeed);
  if(stage===2){const h=2+hash(seed+6)*8,w=1.5+hash(seed+3)*1.8;box(w,h,w,x,y+h/2,-d,buildingMat,g);for(let z=0;z<3;z++)for(const u of [-.24,.24])box(w*.12,.3,.04,x+w*u,y+h*(.30+z*.22),-d+w*.51,windowMat,g);}
  if(stage===4){const icebergX=riverCenter(d)+side*(riverWidth(d)/2-4);if(Math.abs(icebergX-riverCenter(d))>29){const a=model('iceberg')||new THREE.Mesh(coneGeo,iceMat);a.scale.setScalar(1.0+hash(seed));a.position.set(icebergX,.02,-d);a.rotation.z=(hash(seed+6)-.5)*.27;g.add(a);}}
  if(stage===5&&i%3===0){const mesa=model('mesa');if(mesa){mesa.position.set(x,y,-d);mesa.scale.setScalar(.9+hash(seed));g.add(mesa)}else box(2.2,1.4,2.2,x,y+.7,-d,rock,g);}
 }

 for(const o of islandsForChunk(index)){
   const stage=stageAt(o.d);
   ball(o.r,.45,o.r*1.25,o.x,.12,-o.d,stage===4?iceMat:sand,g);
   ball(o.r*.78,o.h,o.r*.92,o.x,.3,-o.d,stage===4?snowMat:stage===5?sand:grass,g);
   if(stage!==4&&stage!==5){const tree=new THREE.Mesh(coneGeo,pine);tree.position.set(o.x,o.h+1,-o.d);tree.scale.set(.9,2.4,.9);g.add(tree);}
 }
 // Offshore carriers are landmarks alongside the combat corridor.
 const cd=start+CHUNK*.5;
 if(stageAt(cd)===1&&index%3===0&&riverWidth(cd)>110){
  const x=riverCenter(cd)+(index%2?1:-1)*36;
  ball(3.2,.72,12,x,.50,-cd,dark,g);box(5.5,.18,21,x,1.30,-cd,steel,g);
  box(1.2,1.5,3.8,x+1.75,2.05,-cd+2.7,dark,g);
  for(let i=0;i<8;i++)box(.14,.04,.68,x,1.42,-cd-8+i*2.35,white,g);
  for(const off of [-2.5,2.5])for(let i=0;i<4;i++)box(.19,.09,.19,x+off,1.43,-cd-8+i*5,gold,g);
 }

 world.add(g);return g;
}
function disposeGroup(g){
 if(g.userData.customMaterials)g.userData.customMaterials.forEach(m=>m.dispose());
 g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.geometry.userData.sharedAsset&&o.geometry!==unitBox&&o.geometry!==sphereGeo&&o.geometry!==coneGeo&&o.geometry!==cylGeo)o.geometry.dispose();if(o.material===terrainMat||o.material===waterMat||o.material?.userData.sharedAsset)return;if(o.material?.map&&o.material.isSpriteMaterial)o.material.map.dispose();if(o.material?.isSpriteMaterial||o.isLineSegments||o.material?.isMeshBasicMaterial||o.material?.isShaderMaterial)o.material.dispose();});g.removeFromParent();
}
function terrain(){
 if(fallback)return;
 if(game.free)return stream(game,world,chunks,quality,{land:terrainMat,water:waterMat,pine,rock,snow:snowMat,house:buildingMat},disposeGroup);
 const existing=new Map([...chunks].map(([i,g])=>[i,g.userData.q===quality?g.userData.lod:null]));
 const delta=chunkDelta(game.d,existing),initial=chunks.size===0;
 for(const i of delta.remove){disposeGroup(chunks.get(i));chunks.delete(i);}
 // Fill empty near tiles immediately, prepare at most two other tiles each frame.
 let budget=initial?20:1;
 for(const tile of delta.build){
  const old=chunks.get(tile.index),essential=!old&&tile.lod==='near';
  if(!essential&&budget<=0)continue;
  const next=makeChunk(tile.index,tile.lod);
  if(old)disposeGroup(old);
  chunks.set(tile.index,next);if(!essential)budget--;
 }
}
function syncObjects(){
 if(fallback)return;
 const alive=new Set();
 for(const o of game.objects){
  alive.add(o.id);let a=records.get(o.id);
  if(!a){a=o.type==='bridge'?makeBridge(o):o.type==='fuel'?makeFuel():o.type==='power'?makePower(o):o.type==='boss'?makeFighter(true,o.boss):o.type==='fighter'?makeFighter():o.variant==='boat'?makeBoat(o):o.variant==='groundBot'?makeGroundBot():makeDrone();world.add(a);records.set(o.id,a);}
  a.position.set(o.x,o.type==='boss'?3.0:o.type==='fighter'?2.8+.16*Math.sin(game.elapsed*3+o.phase):o.type==='power'?2.4+.22*Math.sin(game.elapsed*3):o.variant==='drone'?2.15+.16*Math.sin(game.elapsed*4+o.phase):0,-o.d);
  if(game.free){a.position.y=o.y;a.rotation.y=Math.PI-o.phase;a.rotation.z=o.bank||0;}
  if(!game.free&&o.type==='fighter')a.rotation.z=Math.sin(o.flight*2+o.phase)*.18;
  if(o.type==='boss')a.rotation.z=Math.sin(o.flight*.53)*.09;
  for(const prop of a.children)if(prop.name==='propeller')prop.rotation.z=game.elapsed*27+o.phase;
  if(o.type==='power')a.rotation.y=game.elapsed*1.9;
  const wake=a.getObjectByName('boatWake');if(wake){wake.material.uniforms.time.value=game.elapsed;wake.visible=quality>0;}
  if(o.variant==='drone')a.rotation.y=.12*Math.sin(game.elapsed*2+o.phase);
 }
 for(const [id,a] of records)if(!alive.has(id)){disposeGroup(a);records.delete(id);}
 const active=new Set();for(const s of [...game.shots,...game.hostile]){active.add(s.id);let a=shotRecords.get(s.id);const hostile=!!s.speed;if(!a){if(s.rocket){a=new THREE.Group();ball(.15,.15,.46,0,0,0,white,a);const z=game.free?-1:1;ball(.09,.09,.57,0,0,z*.60,gold,a);ball(.06,.06,.64,0,0,z*1.06,boostMat,a);}else{a=new THREE.Mesh(unitBox,hostile?hostileMat:gold);a.scale.set(hostile?.28:.13,hostile?.28:.13,hostile?1.6:1.3);}world.add(a);shotRecords.set(s.id,a);}a.position.set(s.x,s.y??2.65,-s.d);if(game.free)a.lookAt(a.position.clone().applyMatrix4(world.matrixWorld).add(p(s.vx,s.vy,-s.vd).transformDirection(world.matrixWorld)));}
 for(const [id,a] of shotRecords)if(!active.has(id)){a.removeFromParent();shotRecords.delete(id);}
}

// Real airport for the landing phase: runway with markings, edge + approach
// lights, tower, hangars, terminal, windsock and a light beacon visible far.
let airport=null;
function clearAirport(){if(airport){disposeGroup(airport.group);airport=null;}}
function ensureAirport(){
 if(airport||!world)return airport;
 if(!mission||mission.def.finish==='refuel')return null;
 const field=airfieldForStage(mission.def.stage);
 const carrier=field.carrier;
 const ax=field.x,az=field.z;
 const gy=carrier?0:field.elev;
 const g=new THREE.Group();g.position.set(ax,gy+.15,-az);g.rotation.y=0; // runway along z, approach from -z
 const asphalt=mat(0x2b3138,{roughness:.95}),concrete=mat(0x8d9296,{roughness:.9});
 const paint=new THREE.MeshBasicMaterial({color:0xf5f7f2});
 const edgeLight=new THREE.MeshBasicMaterial({color:0xffe9a8});
 const greenLight=new THREE.MeshBasicMaterial({color:0x51ff8a});
 const redLight=new THREE.MeshBasicMaterial({color:0xff5040});
 if(carrier){box(30,3,170,0,-1.6,0,mat(0x3c4652,{metalness:.4,roughness:.6}),g);
  const deckYellow=new THREE.MeshBasicMaterial({color:0xffd85c});
  for(const side of [-1,1])box(.45,.33,164,side*13.8,.12,0,deckYellow,g);
  for(const azOff of [-42,-30,-18,-6])box(24,.36,.38,0,.14,azOff,dark,g); // arresting cables
 }
 else box(90,.25,190,0,-.05,0,concrete,g); // apron
 box(16,.3,150,0,.1,0,asphalt,g); // runway
 for(let i=0;i<10;i++)box(1.1,.34,7,0,.12,-66+i*14.5,paint,g); // centreline
 for(const end of [-70,70])for(let i=-2;i<=2;i++)box(1.6,.34,9,i*3,.12,end,paint,g); // thresholds
 for(const side of [-1,1]){box(.5,.34,150,side*7.6,.12,0,paint,g);
  for(let i=0;i<12;i++){const l=ball(.32,.32,.32,side*8.6,.45,-72+i*13,edgeLight,g);l.name='edge-light';}}
 for(let i=0;i<7;i++){const l=ball(.44,.44,.44,0,.6,-(82+i*11),new THREE.MeshBasicMaterial({color:0x51ff8a}),g);l.name='als-'+i;l.visible=false;} // sequenced rabbit approach lights
 for(let i=0;i<4;i++)ball(.35,.35,.35,-11,.5,-(58+i*4),i<2?redLight:greenLight,g); // PAPI
 // Tower with lit cab
 cylinder(1.6,17,26,8.5,20,concrete,g);
 box(6,3,6,26,18.5,20,mat(0x9fd8e8,{emissive:0x66ccee,emissiveIntensity:.8,metalness:.3,roughness:.2}),g);
 box(7,.6,7,26,20.3,20,dark,g);
 ball(.4,.4,.4,26,21.2,20,greenLight,g);
 // Hangars + terminal with lit windows
 for(const [hx,hz] of [[30,-28],[30,-52],[-30,34]]){
  box(16,6,20,hx,3,hz,mat(0x6d7c86,{metalness:.35,roughness:.55}),g);
  const roof=box(17,.7,21,hx,6.3,hz,mat(0x46525c),g);roof.rotation.z=.06;
  box(12,4.6,.4,hx,2.4,hz+(hx>0?-10.1:10.1),dark,g);
 }
 box(22,5,10,-28,2.5,-6,mat(0xb8b0a0),g);
 box(20,1.6,.4,-28,3.4,-11.1,mat(0xffd9a0,{emissive:0xffb34d,emissiveIntensity:1.6}),g);
 // Windsock
 cylinder(.12,7,14,3.5,-64,steel,g);
 const sock=new THREE.Mesh(coneGeo,orange);sock.scale.set(.8,3.4,.8);sock.rotation.z=Math.PI/2.3;sock.position.set(15.6,6.6,-64);sock.name='windsock';g.add(sock);
 // Parked plane silhouettes
 for(const [px,pz] of [[24,44],[-24,-34]]){
  ball(.5,.5,3,px,1.1,pz,white,g);box(7,.25,1.4,px,1.2,pz+.4,white,g);box(.25,1.6,1.2,px,1.9,pz+2.6,red,g);
 }
 // Beacon pillar + ring so the field is visible from far
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.6,3.2,90,16,1,true),
  new THREE.MeshBasicMaterial({color:0x7dffb0,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
 beam.position.y=45;beam.name='beacon';beam.visible=false;g.add(beam);
 const ring=new THREE.Mesh(new THREE.RingGeometry(20,23,48),
  new THREE.MeshBasicMaterial({color:0x7dffb0,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.6;ring.name='beacon-ring';ring.visible=false;g.add(ring);
 world.add(g);
 airport={group:g,x:ax,z:az,y:gy,carrier,name:field.name};
 return airport;
}
// Objective complete: no more enemies, clear the sky, show the airport.
function endCombat(){
 // No new enemies after the objective. The airport already exists at its
 // fixed place since takeoff — nothing spawns here.
 game.peace=true;game.objects=[];game.hostile=[];game.lock=null;game.tracking=null;
}

// ---- Mission guidance: tanker only. Gates/bridges are bonus in the
// world (points on fly-through) with NO marker/arrow/radar guidance. ----
let tanker=null,wrongT=0,wrongHintAt=-99,objective=null,radarWarned=new Set();
function clearGuide(){
 if(tanker){disposeGroup(tanker.group);tanker=null;}
 if(objective){disposeGroup(objective.group);objective=null;}
 radarWarned=new Set();
 wrongT=0;
}
// Varied objectives (Omid 2026-12-29): rings/photo/low/escort/radar.
// Points are fixed in the world from briefing; only the current one is
// guided. Visual first: glowing ring, camera point, wingman, red domes.
function objectivePoints(stage,type){
 const o=stage*21600;
 if(mission.def.route.length)return mission.def.route.map(([dx,z])=>{
  const x=o+dx;
  return {x,z,y:Math.max(0,elevation(x,z))+ (mission.level===1?9:13)};
 });
 if(type==='low')return [{x:o+28,z:780,y:16}];
 if(type==='radar')return [{x:o,z:640,y:22}];
 return [];
}
function ensureObjective(){
 if(objective||!world||!mission)return;
 const type=missionType(mission);
 if(!['rings','photo','low','escort','radar','orbit','turnback','drop'].includes(type))return;
 const stage=mission.def.stage,origin=stage*21600;
 const group=new THREE.Group();world.add(group);
 const pts=objectivePoints(stage,type),meshes=[];
 if(type==='rings')for(const pt of pts){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(9,.55,10,40),
   new THREE.MeshBasicMaterial({color:0xffd85c,transparent:true,opacity:.95}));
  ring.position.set(pt.x,pt.y,-pt.z);group.add(ring);meshes.push(ring);
  const inner=new THREE.Mesh(new THREE.TorusGeometry(9,.18,8,40),
   new THREE.MeshBasicMaterial({color:0xfff3c4,transparent:true,opacity:.9}));
  inner.position.copy(ring.position);group.add(inner);meshes.push(inner);
 }
 if(type==='photo')for(const pt of pts){
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(2.6),
   new THREE.MeshBasicMaterial({color:0x7dd8ff}));
  gem.position.set(pt.x,pt.y,-pt.z);group.add(gem);meshes.push(gem);
  const ring=new THREE.Mesh(new THREE.RingGeometry(7,8.2,40),
   new THREE.MeshBasicMaterial({color:0x7dd8ff,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.set(pt.x,Math.max(1,elevation(pt.x,pt.z))+.4,-pt.z);group.add(ring);meshes.push(ring);
 }
 if(type==='low'||type==='radar'){
  const pt=pts[0];
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(2.2,4.5,80,16,1,true),
   new THREE.MeshBasicMaterial({color:type==='low'?0x7dffb0:0xffd85c,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  beam.position.set(pt.x,40,-pt.z);group.add(beam);meshes.push(beam);
 }
 if(['orbit','turnback','drop'].includes(type)){
  const prop=type==='turnback'?makeAircraft():new THREE.Group();
  if(type==='orbit'){box(7,1,4,0,0,0,red,prop);ball(1,1,1,0,2,0,orange,prop);}
  if(type==='drop'){box(8,3,5,0,0,0,steel,prop);box(9,.5,6,0,1.6,0,orange,prop);}
  prop.name='storyProp';group.add(prop);
 }
 let zones=[],wingmanObj=null;
 if(type==='radar'){
  zones=[[-32,270,52],[38,430,58],[-16,545,46]].map(([dx,z,r])=>({x:origin+dx,z,r}));
  for(const zn of zones){
   const dome=new THREE.Mesh(new THREE.SphereGeometry(zn.r,24,12,0,Math.PI*2,0,Math.PI/2),
    new THREE.MeshBasicMaterial({color:0xff4030,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));
   dome.position.set(zn.x,Math.max(0,elevation(zn.x,zn.z)),-zn.z);group.add(dome);meshes.push(dome);
   const rim=new THREE.Mesh(new THREE.RingGeometry(zn.r-1.6,zn.r,48),
    new THREE.MeshBasicMaterial({color:0xff5040,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));
   rim.rotation.x=-Math.PI/2;rim.position.set(zn.x,Math.max(0,elevation(zn.x,zn.z))+.5,-zn.z);group.add(rim);meshes.push(rim);
  }
 }
 if(type==='escort'){
  wingmanObj=makeAircraft();wingmanObj.scale.setScalar(1.15);group.add(wingmanObj);
 }
 const spawn=missionSpawn(stage+1);
 objective={group,pts,meshes,zones,wingman:wingmanObj,type,
  startX:spawn.x+12,startZ:spawn.z+54,y:14,x:spawn.x+12,z:spawn.z+54};
}
function ensureGuide(){
 if(!world||!mission)return;
 ensureObjective();
 const stage=mission.def.stage,origin=stage*21600;
 if(mission.def.finish==='refuel'&&!tanker){
  const cx=origin+(stage===1?65:-20),cz=stage===1?880:780;
  const g=makeAircraft();g.scale.setScalar(2.3);
  const hose=box(.16,.16,7,0,-.4,5.2,orange,g);hose.rotation.x=.5;
  ball(.5,.5,.5,0,-1.9,8.4,orange,g); // drogue basket behind the tanker
  g.visible=false;world.add(g);
  tanker={group:g,cx,cz,r:55,y:26,x:cx,z:cz+55,angle:0};
 }
}
function updateGuide(){
 // Future steps stay invisible: tanker only when refuel/tanker is the
 // current step.
 if(tanker)tanker.group.visible=guidanceStep(mission)==='tanker';
 if(objective){
  objective.group.visible=!!mission&&mission.phase==='mission';
  const t=game.elapsed;
  if(objective.type==='rings'||objective.type==='photo'){
   objective.meshes.forEach((mesh,i)=>{
    const idx=Math.floor(i/2),current=mission&&idx===mission.objIndex,done=mission&&idx<mission.objIndex;
    mesh.visible=!done;
    if(mesh.material&&'opacity' in mesh.material)mesh.material.opacity=current?.95:.32;
    if(current)mesh.scale.setScalar(1+.07*Math.sin(t*3.4));
   });
  }
  const prop=objective.group.getObjectByName('storyProp');
  if(prop){const pt=chapterTarget(mission);prop.position.set(pt.x,pt.y-(objective.type==='turnback'?0:5),-pt.z);if(objective.type==='turnback')prop.rotation.y=game.elapsed*.065-Math.PI/2;}
  if(objective.wingman){
   const f=mission.escortFraction;
   objective.x=objective.startX+(airport.x-objective.startX)*f;
   objective.z=objective.startZ+(airport.z-objective.startZ)*f;
   objective.y=Math.max(0,elevation(objective.x,objective.z))+14-6*f;
   objective.wingman.position.set(objective.x,objective.y,-objective.z);
   objective.wingman.rotation.y=Math.atan2(airport.x-objective.startX,airport.z-objective.startZ)+Math.PI;

  }
 }
 if(tanker){
  const a=game.elapsed*.075;tanker.angle=a;
  tanker.x=tanker.cx+Math.sin(a)*tanker.r;
  tanker.z=tanker.cz+Math.cos(a)*tanker.r;
  tanker.group.position.set(tanker.x,tanker.y,-tanker.z);
  tanker.group.rotation.y=Math.atan2(Math.cos(a),-Math.sin(a))+Math.PI;
  tanker.group.rotation.z=.18;
 }
}
// The one current objective: always a marker + distance, never a guess.
// Sequenced by guidanceStep(): only the active step gets an arrow. The
// airport/tanker never leak in early; gates never get guidance at all.
function objectiveTarget(){
 if(!mission||!game.free)return null;
 const step=guidanceStep(mission);
 if(step==='airport'&&airport)
  return {x:airport.x,z:airport.z,y:airport.y+10,icon:airport.carrier?'🚢':'🛬',label:def().base,color:'#8dffb4'};
 if(step==='tanker'&&tanker)
  return {x:tanker.x,z:tanker.z,y:tanker.y,icon:'⛽',label:lang==='sv'?(mission.phase==='refuel'?'Tankern':'Tankflyget'):'Tanker',color:'#ffd85c'};
 if(step==='objective'&&mission.def.task)return chapterTarget(mission);
 if(step==='objective'&&objective){
  const type=objective.type;
  if(type==='escort')return {x:objective.x,z:objective.z,y:objective.y+5,icon:'✈️',label:'Mira',color:'#8dd5ff'};
  const pt=objective.pts[Math.min(mission.objIndex,objective.pts.length-1)];
  if(pt)return {x:pt.x,z:pt.z,y:pt.y+5,icon:type==='rings'?'⭕':type==='photo'?'📸':type==='low'?'🌊':'📡',
   label:type==='rings'?'Ring '+(mission.objIndex+1):type==='photo'?(lang==='sv'?'Fotopunkt ':'Photo ')+(mission.objIndex+1):type==='low'?(lang==='sv'?'Lågt över fjorden':'Low over the fjord'):(lang==='sv'?'Punkten':'The point'),color:'#ffd85c'};
 }
 if(step==='enemies'){
  let best=null,bd=1e9;
  for(const o of game.objects){
   if(o.dead)continue;
   const d=Math.hypot(o.x-game.x,o.d-game.z);
   if(d<bd){bd=d;best={x:o.x,z:o.d,y:(o.y||3)+4,icon:o.type==='boss'?'👑':'🎯',label:o.type==='boss'?'Boss':(lang==='sv'?'Mål':'Target'),color:'#ff9a7a'};}
  }
  return best; // no enemies yet -> no arrow, never the airport
 }
 return null;
}
function guideCheck(dt){
 updateGuide();
 if(mode!=='play'||!mission)return;
 if(mission.phase==='mission'&&mission.def.events.includes('tanker')&&tanker){
  if(Math.hypot(game.x-tanker.x,game.z-tanker.z)<85){
   if(missionEvent(mission,'tanker')==='done'){endCombat();notice(landingNotice());beep(1046,.25,'triangle',.08);}
  }
 }
 // Varied objective sampling: proximity / altitude / formation.
 if(mission.phase==='mission'&&mission.def.task)chapterCheck(mission,dt);
 if(mission.phase==='mission'&&objective){
  const type=objective.type;
  let sample=null;
  if(type==='rings'||type==='photo'){
   const pt=objective.pts[mission.objIndex];
   if(pt&&Math.hypot(game.x-pt.x,game.z-pt.z,game.y-pt.y)<(type==='rings'?11:17))sample={near:true};
  }else if(type==='low')sample={low:game.alt<22};
  else if(type==='escort'){
   const formation=Math.hypot(game.x-objective.x,game.z-objective.z,game.y-objective.y)<58;
   const length=Math.hypot(airport.x-objective.startX,airport.z-objective.startZ);
   if(formation)mission.escortFraction=Math.min(1,mission.escortFraction+game.speed*dt/length);
   sample={formation};
  }
  else if(type==='radar'){
   const pt=objective.pts[0];
   objective.zones.forEach((zn,i)=>{
    if(Math.hypot(game.x-zn.x,game.z-zn.z)<zn.r&&!radarWarned.has(i)){
     radarWarned.add(i);game.bonus=Math.max(0,game.bonus-100);
     notice(lang==='sv'?'📡 SEDD AV RADARN! −100 — ut ur kupolen!':'📡 SPOTTED BY RADAR! −100 — get out of the dome!');beep(220,.3,'square',.06);
    }
   });
   if(pt&&Math.hypot(game.x-pt.x,game.z-pt.z)<46)sample={atWaypoint:true};
  }
  if(sample){
   const r=missionSample(mission,dt,sample);
   if(r==='done'){endCombat();notice(landingNotice());beep(1175,.35,'triangle',.08);}
   else if(r==='step'){
    notice(type==='photo'?(lang==='sv'?'📸 Bild tagen! ':'📸 Photo taken! ')+mission.progress+'/'+mission.def.goal:'⭕ Ring '+mission.progress+'/'+mission.def.goal+'!');
    beep(990,.16,'triangle',.07);game.bonus+=150;
   }
  }
 }
 // Wrong-way hint: objective far behind for a while -> one discreet nudge.
 const t=objectiveTarget();
 if(t&&(mission.phase==='mission'||mission.phase==='landing'||mission.phase==='refuel')){
  const [,f]=local(game,t.x,t.z);
  wrongT=f<-25?wrongT+dt:0;
  if(wrongT>4&&game.elapsed-wrongHintAt>9){
   wrongHintAt=game.elapsed;wrongT=0;
   notice((lang==='sv'?'↩ Markören är bakom dig — vänd mot pilen ':'↩ The marker is behind you — turn toward the arrow ')+t.icon);
  }
 }
}

function landingNotice(){
 return mission.def.finish==='refuel'
  ?(lang==='sv'?'✈ Uppdrag klart! ⛽ Följ markören till tankern och lägg dig plant bakom den':'✈ Objective done! ⛽ Follow the marker to the tanker and settle level behind it')
  :(lang==='sv'?'✈ Uppdrag klart! 🛬 Landa på ':'✈ Objective done! 🛬 Land at ')+def().base+(lang==='sv'?' — följ markören':' — follow the marker');
}

function makeShadow(){
 const g=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:0x0c4343,transparent:true,opacity:.30,depthWrite:false}));g.rotation.x=-Math.PI/2;g.scale.set(1.9,1.4,1);scene.add(g);return g;
}
function glowMap(){
 if(glowTexture)return glowTexture;const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');const gr=q.createRadialGradient(32,32,1,32,32,31);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.21,'rgba(255,255,255,.92)');gr.addColorStop(.48,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);glowTexture=new THREE.CanvasTexture(c);return glowTexture;
}
function explosion(x,d,kind='fighter',height){
 if(fallback&&game.free)return;
 if(fallback){renderer.burst(x,d,game.elapsed,kind);return;}
 const style=palette(kind,weatherForGame(game)),allParticles=particles(kind==='crash'?'boss':kind,Math.floor(Math.random()*1e6)),data=allParticles.slice(0,Math.ceil(allParticles.length*burstScales[quality]));
 flashLight.position.set(x,(height??2)+1,-d);flashLight.color.set(style.hot);flashLight.intensity=style.radius*72;const g=new THREE.Group(),pos=new Float32Array(data.length*6),col=new Float32Array(data.length*6);
 for(let i=0;i<data.length;i++){const cc=color(data[i].shade).lerp(color(style.secondary),.25);for(let j=0;j<2;j++){col[i*6+j*3]=cc.r;col[i*6+j*3+1]=cc.g;col[i*6+j*3+2]=cc.b;}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));const lines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));lines.frustumCulled=false;g.add(lines);
 const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap(),color:style.core,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));flash.scale.setScalar(style.radius*.95);g.add(flash);
 const halo=new THREE.Mesh(new THREE.RingGeometry(.92,1,48),new THREE.MeshBasicMaterial({color:style.hot,transparent:true,opacity:.85,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));halo.rotation.x=-Math.PI/2;g.add(halo);
 g.position.set(x,height??(kind==='boat'||kind==='bridge'?1.0:2.8),-d);world.add(g);effects.push({g,smoke:plume(g,style,glowMap(),quality),t:0,style,data,pos,geo,lines,flash,halo});
}
function removeEffect(e){e.smoke.dispose();e.g.removeFromParent();e.geo.dispose();e.lines.material.dispose();e.flash.material.dispose();e.halo.geometry.dispose();e.halo.material.dispose();}
function updateEffects(dt){
 if(flashLight)flashLight.intensity*=Math.exp(-dt*12);
 if(advance(fragments,dt,game.free?elevation:bankHeight)&&game.elapsed-lastSplash>.12){splash();lastSplash=game.elapsed}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.t+=dt;const age=e.t/e.style.time;e.smoke.tick(age);
  for(let n=0;n<e.data.length;n++){const q=e.data[n],a=Math.min(1,age/q.life),tail=Math.max(0,a-.15*(1-age));const k=n*6;
   e.pos[k]=q.x*a;e.pos[k+1]=q.y*a-(e.style.shape==='splash'?3*a*a:.45*a*a);e.pos[k+2]=q.z*a;
   e.pos[k+3]=q.x*tail;e.pos[k+4]=q.y*tail-(e.style.shape==='splash'?3*tail*tail:.45*tail*tail);e.pos[k+5]=q.z*tail;
  }
  e.geo.attributes.position.needsUpdate=true;e.lines.material.opacity=Math.max(0,1-age);
  e.flash.scale.setScalar(e.style.radius*(.65+age*.9));e.flash.material.opacity=Math.max(0,1-age*4.5);
  e.halo.scale.setScalar(.2+e.style.radius*age);e.halo.material.opacity=Math.max(0,(1-age)*.46);
  if(age>=1){removeEffect(e);effects.splice(i,1);}
 }
}
function drawRain(w){
 if(!rainCtx)return;const width=rainCanvas.width,height=rainCanvas.height;rainCtx.clearRect(0,0,width,height);
 const t=game.elapsed;
 if(w.rain>.03){rainCtx.strokeStyle='rgba(210,235,244,'+(.34*w.rain*(1-w.dust))+')';rainCtx.lineWidth=1.15;
 rainCtx.beginPath();for(let i=0;i<rainCounts[quality];i++){const x=((hash(i*57)*width+t*(30+hash(i+3)*60))%width);const y=((hash(i*97)*height+t*(380+hash(i+5)*330))%height);const len=11+hash(i*71)*31;rainCtx.moveTo(x,y);rainCtx.lineTo(x-7,y+len);}rainCtx.stroke();}
 if(w.snow>.03||w.dust>.03){
  rainCtx.fillStyle=w.snow>w.dust?'rgba(234,250,255,'+.65*w.snow+')':'rgba(237,188,119,'+.28*w.dust+')';
  for(let i=0;i<flakeCounts[quality];i++){const x=(hash(i*57)*width+t*(w.dust*155+13+hash(i+3)*25)+Math.sin(t+i)*12)%width,y=(hash(i*97)*height+t*(w.snow*42+w.dust*20+8))%height;rainCtx.beginPath();rainCtx.arc(x,y,.6+hash(i*71)*1.8,0,Math.PI*2);rainCtx.fill();}
 }
 if(w.rain>.6){const phase=t%11;if(phase>8.0&&phase<8.18){rainCtx.fillStyle='rgba(220,237,255,'+(.22*Math.sin((phase-8)*Math.PI/.18)*w.rain)+')';rainCtx.fillRect(0,0,width,height);}}

}
function applyQuality(){
 quality=Math.min(governor.level,cfg.tier);
 if(fallback)renderer.setQuality(quality);
 else{waterMat.uniforms.uQuality.value=quality;setWaterQuality(waterMat,quality);const bump=quality>=1?terrainDetail:null;if(terrainMat.bumpMap!==bump){terrainMat.bumpMap=bump;terrainMat.needsUpdate=true;}renderer.shadowMap.enabled=cfg.shadow&&quality>=1;sun.castShadow=cfg.shadow&&quality>=1;
 const n=Math.min(touchMode?1024:2048,[512,640,1024,1536,2048][quality]);
 if(sun.shadow.mapSize.x!==n){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(n,n);}
 }
 resize();
}
function resize(){
 if(!renderer)return;
 const w=view.clientWidth||innerWidth,h=view.clientHeight||innerHeight;
 renderer.setPixelRatio(Math.min(touchMode?1.3:2.2,cfg.scale/100*(governor?.drs||1)*resolution(quality,w,h,devicePixelRatio||1,fallback))); // mobile heat cap
 renderer.setSize(w,h,false);if(rainCanvas){rainCanvas.width=w;rainCanvas.height=h;}camera.aspect=w/h;
 // On narrow screens, increase the vertical field of view to keep the river wide enough.
 camera.fov=camera.aspect<.8?cfg.fov+14:cfg.fov;camera.updateProjectionMatrix();
}
function preferences(key){
 setVolume(cfg.volume);
 renderer.domElement.style.filter=cfg.post?'contrast('+cfg.contrast+'%) saturate('+cfg.sat+'%) brightness('+cfg.light+'%)':'none';
 if(['tier','scale','shadow','fov'].includes(key))applyQuality();
}
function makeEnvironment(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');const grad=ctx.createLinearGradient(0,0,0,128);
 grad.addColorStop(0,'#527ba8');grad.addColorStop(.30,'#9cc8e7');grad.addColorStop(.47,'#e1e9da');grad.addColorStop(.53,'#959e90');grad.addColorStop(1,'#344e46');ctx.fillStyle=grad;ctx.fillRect(0,0,256,128);
 const sun=ctx.createRadialGradient(74,38,1,74,38,35);sun.addColorStop(0,'#fff8dd');sun.addColorStop(.2,'#ffeaba99');sun.addColorStop(1,'#fff4d400');ctx.fillStyle=sun;ctx.fillRect(39,3,70,70);
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;return texture;
}
function init(){
 scene=new THREE.Scene();scene.background=color(0xb3d6c6);scene.fog=new THREE.FogExp2(0xb3d6c6,.009);
 camera=new THREE.PerspectiveCamera(62,1,.1,560);
 try{renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,stencil:false,depth:true,powerPreference:'high-performance'});}catch(e){fallback=true;renderer=softwareRenderer(view,camera,()=>game); console.info('WebGL saknas. Three.js perspektiv med CPU-rendering används.');}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 if(!fallback){view.append(renderer.domElement);try{scene.environment=makeEnvironment();scene.environmentIntensity=.78;}catch{}}
 hemi=new THREE.HemisphereLight(0xcfe6ff,0x4a6b4a,1.35);scene.add(hemi);
 sun=new THREE.DirectionalLight(0xffe2ae,3.4);sun.position.set(-37,57,-63);scene.add(sun);
 rim=new THREE.DirectionalLight(0xbfe0ff,.85);rim.position.set(46,26,58);scene.add(rim);
 if(!fallback){updateClouds=createClouds(scene,THREE);updateHorizon=createHorizon(scene,THREE);skyMat=createSkyMaterial();skyMesh=new THREE.Mesh(new THREE.SphereGeometry(470,32,18),skyMat);skyMesh.frustumCulled=false;skyMesh.renderOrder=-10;scene.add(skyMesh);}
 if(!fallback){film=createFilm(renderer);dust=createDust();scene.add(dust.points);sunGlow=createSunGlow();scene.add(sunGlow.group);streaks=createSpeedStreaks();scene.add(streaks.lines);birds=createBirds();scene.add(birds.points);}
 rainCanvas=document.createElement('canvas');rainCanvas.className='weather-layer';rainCtx=rainCanvas.getContext('2d');view.append(rainCanvas);
 world=new THREE.Group();scene.add(world);
 if(!fallback){
  syncDebris=debrisPool(world);
  flashLight=new THREE.PointLight(0xff9f43,0,38);world.add(flashLight);
 }
 aircraft=makeAircraft();scene.add(aircraft);planeShadow=makeShadow();
 if(lan){wingman=makeAircraft();wingman.traverse(o=>{if(o.isMesh&&(o.material===white||o.material===orange))o.material=boostMat});wingman.visible=false;scene.add(wingman)}
 shieldRing=new THREE.Mesh(new THREE.TorusGeometry(2.55,.055,8,48),boostMat);shieldRing.rotation.x=Math.PI/2;scene.add(shieldRing);if(lan){wingShield=shieldRing.clone();wingShield.visible=false;scene.add(wingShield)}
 let integrated=false;try{const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');const name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';integrated=/intel|iris|uhd|hd graphics|apple m|adreno|mali|powervr/i.test(name);}catch{}
 governor=new Governor(fallback,{memory:navigator.deviceMemory,cores:navigator.hardwareConcurrency,mobile:matchMedia("(pointer:coarse)").matches,integrated,pixels:innerWidth*innerHeight*(devicePixelRatio||1)**2});if(!fallback)timer=gpuTimer(renderer.getContext());
 if(!fallback){
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:.5,far:190});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.07;sun.shadow.bias=-.0002;
  scene.add(sun.target);sun.target.position.set(0,0,-34);
  reflect=riverMirror(renderer,scene,camera,waterMat,skyMesh,planeShadow);
 }
 applyQuality();
 try{if(window.PressureObserver){pressureObserver=new PressureObserver(entries=>{if(entries.length){governor.pressure(entries.at(-1).state);if(quality!==Math.min(governor.level,cfg.tier))applyQuality()}},{sampleInterval:1500});pressureObserver.observe('cpu').catch(()=>{});}}catch{}
 terrain();syncObjects();resize();new ResizeObserver(resize).observe(view);
 $('game').append($('config'));
 setup(fallback,preferences,()=>[fallback?'Canvas':'WebGL',tiers[quality],governor.fps?governor.fps+' FPS':'',timer?.ms?timer.ms.toFixed(1)+' ms GPU':''].filter(Boolean).join(' · '));
 preferences();
 $('start').disabled=false;$('start').textContent=T('startFlight');hud();render(1/60);
 requestAnimationFrame(frame);
}
function pollController(){
 const next=controller(navigator,pad);
 if(pad&&next?.index!==pad.index){rumble.stop();usingPad=false;padKeys={}}
 pad=next;
 const old=padKeys;
 padKeys=readPad(pad);
 if(!pad||document.hidden||$('config').open)return;
 if(Object.values(padKeys).some(Boolean))usingPad=true;
 if(padKeys.pause&&!old.pause){
  if(mode==='play')showMenu('pause');
  else if(['ready','pause','over'].includes(mode))startGame();
 }
}
const stick=attachStick($('stick'));
window.addEventListener('resize',stick.reset);
function input(){const v=rawInput();if(cfg.invert)[v.up,v.down]=[v.down,v.up];return v}
function rawInput(){
 const pressed=(...a)=>a.some(x=>keys.has(x)||touchKeys.has(x));
 const x=clamp(stick.state.x*cfg.stick/100,-1,1),y=clamp(stick.state.y*cfg.stick/100,-1,1);
 return {
  left:padKeys.left||pressed('ArrowLeft','KeyA')||Math.max(0,-x),
  right:padKeys.right||pressed('ArrowRight','KeyD')||Math.max(0,x),
  up:padKeys.up||pressed('ArrowUp','KeyW')||Math.max(0,y),
  down:padKeys.down||pressed('ArrowDown','KeyS')||Math.max(0,-y),
  fire:padKeys.fire||pressed('Space'),brake:padKeys.brake||pressed('ShiftLeft','ShiftRight','KeyC'),boost:padKeys.boost||pressed('KeyB'),rocket:padKeys.rocket||pressed('KeyR')
 };
}
function render(dt){
 if(game.free){
  const [x,z]=local(game,0,0);
  world.rotation.y=game.yaw;world.position.set(x,0,-z);
 }else{world.rotation.y=0;world.position.set(0,0,game.d)}
 const w=weatherForGame(game),fog=fogColor(w),rig=lightRig(w);forestLighting(w);
 waterMat.uniforms.uTime.value=game.elapsed;waterMat.uniforms.uNight.value=w.night;waterMat.uniforms.uRain.value=w.rain;waterMat.uniforms.fogColor.value.copy(fog);for(const [k,v] of [["uDusk",w.dusk],["uSnow",w.snow],["uDust",w.dust]])waterMat.uniforms[k].value=v;
 waterMat.uniforms.uSunDir.value.set(...rig.sun);waterMat.uniforms.uSunColor.value.setRGB(...rig.sunColor);waterMat.uniforms.uHorizon.value.setRGB(...rig.horizon);waterMat.uniforms.uZenith.value.setRGB(...rig.zenith);
 scene.fog.color.copy(fog);scene.background.copy(fog);scene.fog.density=(.00255+w.rain*.0060+w.night*.0016+w.dust*.0038)*cfg.mist/100; // longer sight: world feels bigger, horizon still dissolvesterrainUniforms.uTime.value=game.elapsed;terrainUniforms.uCloudShadow.value=(1-w.night)*(1-w.rain*.75);waterMat.uniforms.uMist.value=cfg.mist/100;
 hemi.intensity=rig.hemiI;hemi.color.setRGB(...rig.hemiSky);hemi.groundColor.setRGB(...rig.hemiGround);
 if(scene.environment)scene.environmentIntensity=.55-w.night*.3-w.rain*.18;
 if(rim){rim.intensity=.95+w.dusk*.8+w.night*.35;rim.color.setRGB(1,.78,.58);}
 sun.intensity=rig.sunI;sun.color.setRGB(...rig.sunColor);sun.position.y=rig.sun[1]*95;
 if(!fallback)renderer.toneMappingExposure=rig.exposure;
 const follow=.30+coastFactor(game.d)*.50;const targetX=riverCenter(game.d)*(1-follow)+game.x*follow;
 camX+=(targetX-camX)*Math.min(1,dt*4);
 const narrow=camera.aspect<.8;const fov=cfg.fov+(narrow?14:0)+9*(game.boostVisual||0)+Math.min(7,Math.max(0,(game.speed-16)*.28));if(Math.abs(camera.fov-fov)>.02){camera.fov=fov;camera.updateProjectionMatrix();}
 const motion=cameraMotion(game,camera.aspect);motion.roll*=cfg.tilt/100;
 const [east,north,yaw]=origin(game);
 waterMat.uniforms.uHeading.value=yaw;
 waterMat.uniforms.uOrigin.value.set(east,-north);
 sun.position.x=(rig.sun[0]*Math.cos(yaw)+rig.sun[2]*Math.sin(yaw))*95;
 sun.position.z=(-rig.sun[0]*Math.sin(yaw)+rig.sun[2]*Math.cos(yaw))*95;
 if(skyMesh){
  skyMesh.rotation.y=yaw;
  skyMat.uniforms.uOrigin.value.set(east,-north);
  updateClouds(game,quality,w,motion.roll,cfg.cloud?cfg.cover/100*cloudCover(w):0,rig,fog);
 }
 if(game.other){camX=(game.x+game.other.x)/2;const span=Math.abs(game.x-game.other.x)+8;
 const back=Math.max(21,span/(2*Math.tan(camera.fov*Math.PI/360)*camera.aspect));
 camera.position.set(camX,back*.78,back);camera.far=Math.max(560,back+420);camera.updateProjectionMatrix();}
 if(!game.other)camera.position.set(camX,narrow?22:14.6+Math.sin(game.elapsed*.48)*.24,narrow?26:17.2);
 if(game.free){
  const back=Math.max(narrow?14:7.1,4.7/(.69*Math.tan(camera.fov*Math.PI/360)*camera.aspect))*cfg.zoom/100+Math.abs(game.trail)*1.25;
  const rise=Math.min(8,back*.46);

  const offset=motion.side;
  const rear=elevation(game.x-back*Math.sin(yaw)+offset*Math.cos(yaw),game.z-back*Math.cos(yaw)-offset*Math.sin(yaw));
  const portal=game.gates?.find(p=>Math.abs(p.z-game.z)<p.length/2+back+14&&Math.abs(p.x-game.x)<p.half+2&&game.y<p.top);
  const ceiling=portal?portal.top-1+Math.max(0,Math.abs(portal.z-game.z)-portal.length/2-back-3)*.65:Infinity;
  camera.position.set(offset,Math.min(ceiling,Math.max(rear+2.6,game.y+rise+.5*game.trail**2)),back);
  camera.lookAt(motion.lead,game.y+rise-(back+34)*.203+game.climb*4,-34);
 }else camera.lookAt(camX+.12*(riverCenter(game.d+44)-camX),0,-29);
 camera.rotateZ(motion.roll);
 if(mode==='briefing'&&!lan&&game.free){
  // Low sweep over the valley toward Matterhorn, easing into the menu view.
  const t=reducedMotion?1:Math.min(1,openingT/5),e=1-Math.pow(1-t,3);
  camera.fov=cfg.fov+7*(1-e);camera.updateProjectionMatrix();
  camera.position.set(-8+10*e,game.y-4+6*e,13-8*e);
  camera.lookAt(10,game.y+6-e*2,-80);camera.rotateZ(-.045*(1-e));
 }
 updateHorizon?.(game,w,camera,fog);
 if(skyMesh){skyMesh.position.copy(camera.position);applyRigToSky(skyMat,rig,w);skyMat.uniforms.uTime.value=game.elapsed;skyMat.uniforms.uNight.value=w.night;skyMat.uniforms.uRain.value=w.rain;for(const [k,v] of [["uDusk",w.dusk],["uSnow",w.snow],["uDust",w.dust]])skyMat.uniforms[k].value=v;}
 aircraft.position.set(game.x,2.8,-(game.lead||0));
 if(wingman){const b=game.other;wingman.visible=!!b;wingShield.visible=!!(b&&b.shield);if(b){
 wingman.position.set(b.x,2.8,-b.lead);wingShield.position.copy(wingman.position);wingman.rotation.z=-b.vx*.036;}}
 aircraft.rotation.z=-motion.bank;
 aircraft.rotation.y=game.free?-game.turn*.055:-game.vx*.018;
 aircraft.rotation.x=0.025;
 const pose=controlPose(game);
 for(const part of aircraft.children){
  if(part.name==='jet')part.scale.z=.1+game.speed*.009+.045*Math.sin(game.elapsed*43);
  else if(part.name.startsWith('nav-'))part.material.opacity=(game.elapsed%1.15)<.09?1:.28;
  else if(part.name==='boost-jet'){const v=game.boostVisual||0,length=.5+2.6*v;part.visible=v>.015;part.position.z=1.81+length/2;part.scale.set(.37+.20*v,.37+.20*v,length);for(const f of part.children){f.material.uniforms.power.value=v;f.material.uniforms.time.value=game.elapsed;}}
  else if(part.name.startsWith('aileron-')||part.name.startsWith('elevator-')){
   const roll=part.name.endsWith('left')?pose.bank:-pose.bank,target=part.name.startsWith('aileron')?roll*.66:pose.pitch*.66;
   part.rotation.x+=(target-part.rotation.x)*Math.min(1,dt*11);
  }
 }
 aircraft.visible=!game.crashTime;planeShadow.visible=aircraft.visible;
 shieldRing.visible=!game.crashTime&&game.shield>0;shieldRing.position.set(game.x,2.5,-(game.lead||0));
 planeShadow.position.set(game.x,.09,.75-(game.lead||0));
 if(game.free){
  aircraft.position.set(0,game.y,0);aircraft.rotation.x=game.climb*.23+.065*game.bank**2;
  planeShadow.position.set(0,Math.max(0,elevation(game.x,game.z))+.14,.45);
  shieldRing.position.copy(aircraft.position);
 }
 if(mode==='briefing'&&!lan&&game.free){
  const t=reducedMotion?1:Math.min(1,openingT/5),e=1-Math.pow(1-t,2);
  if(t<1){ // his plane crosses the camera, afterburner lit
   aircraft.position.set(-15+29*e,game.y+.5+2.5*e,-30+15*e);
   aircraft.rotation.set(-.06,-.85+.35*e,-.55+.25*e);aircraft.scale.setScalar(1.45);
  }else{ // then a distant slow circle over the valley, world stays alive
   const a=game.elapsed*.14;
   aircraft.position.set(Math.sin(a)*24,game.y+5+Math.sin(game.elapsed*.5)*1.2,-46+Math.cos(a)*10);aircraft.scale.setScalar(1.25);
   aircraft.rotation.set(0,-a,-.38);
  }
  aircraft.visible=true;planeShadow.visible=false;shieldRing.visible=false;if(t>=1)aircraft.scale.setScalar(1);
 }
 updateGuide();
 if(airport){const t=game.elapsed,landing=mission&&mission.phase==='landing';
  // Airport guidance (beacon pillar, ring, approach lights) appears only
  // when landing is the current step — the field itself always exists.
  const ring=airport.group.getObjectByName('beacon-ring');if(ring){ring.visible=!!landing;const sc=1+.16*Math.sin(t*2.4);ring.scale.set(sc,sc,1);ring.material.opacity=.38+.22*Math.sin(t*2.4);}
  const beam=airport.group.getObjectByName('beacon');if(beam){beam.visible=!!landing;beam.material.opacity=.16+.05*Math.sin(t*2.4);}
  const sock=airport.group.getObjectByName('windsock');if(sock)sock.rotation.z=Math.PI/2.3+Math.sin(t*4.2)*.14;
  const activeAls=Math.floor(t*6)%7;for(let i=0;i<7;i++){const l=airport.group.getObjectByName('als-'+i);if(l){l.visible=!!landing;const on=(6-i)===activeAls;l.scale.setScalar(on?1.65:1);l.material.color.setHex(on?0xffffff:0x51ff8a);}}
 }
 if(egg.mesh){egg.mesh.visible=aircraft.visible;egg.mesh.position.copy(aircraft.position).add(p(3.4,.55+Math.sin(game.elapsed*2.1)*.22,.9));egg.mesh.rotation.copy(aircraft.rotation);}
 syncDebris?.(fragments);timer?.begin();reflect?.(cfg.mirror?quality:Math.min(2,quality),game.elapsed);
 filmUniforms.uTime.value=game.elapsed;filmUniforms.uDusk.value=w.dusk;
 if(dust){dust.points.position.copy(camera.position);dust.uniforms.uTime.value=game.elapsed;dust.uniforms.uPixelRatio.value=renderer.getPixelRatio();dust.uniforms.uAlpha.value=(quality===0?.05:.08+.20*w.dusk+.08*w.dust)*(1-w.rain*.7)*(1-w.night*.55);}
 if(sunGlow){const dir=sun.position.clone().normalize();sunGlow.group.position.copy(camera.position).addScaledVector(dir,410);const glow=(.16+Math.max(0,w.dusk)*.8)*(1-w.rain*.85)*(1-w.night);sunGlow.halo.material.opacity=glow*.34;sunGlow.streak.material.opacity=glow*.16;} // tamed: sunset blew out yellow/pink
 if(birds){birds.points.position.copy(camera.position);birds.points.rotation.y=yaw;birds.uniforms.uTime.value=game.elapsed;birds.uniforms.uPixelRatio.value=renderer.getPixelRatio();birds.uniforms.uAlpha.value=.75*(1-w.night*.7)*(1-w.rain*.6);birds.points.geometry.setDrawRange(0,[10,18,28,40,48][quality]);}
 if(streaks){streaks.lines.position.copy(camera.position);streaks.lines.rotation.y=0; // wind along camera forward; yaw would skew it sideways
  streaks.uniforms.uTime.value=game.elapsed;streaks.uniforms.uSpeed.value=game.speed||0;streaks.uniforms.uAlpha.value=(mode==='play'?1:0)*Math.min(.5,Math.max(0,((game.speed||0)-13)*.022)+(game.boostVisual||0)*.34)*(quality===0?.55:1)*(1-(game.brakeVisual||0)*.85);}
 if(film&&cfg.post)film.render(scene,camera,filmStrength[quality],game.elapsed,w.dusk,w.night,quality);else renderer.render(scene,camera);
 timer?.end();drawRain(w);drawFlight();
}
function drawFlight(){
 const g=game,c=rainCtx,W=rainCanvas.width,H=rainCanvas.height;
 const v=p(0,0,0);
 function project(x,y,d){
  const [u,f]=g.free?local(g,x,d):[x,d-g.d];
  v.set(u,y,-f).project(camera);
  if(v.z<0||v.z>=1)return null;
  return [(v.x+1)*W/2,(1-v.y)*H/2,H/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(1,camera.position.z+f))];
 }
 if(!fallback&&mode==='play')paintVapor(c,gpuVapor(g,weatherForGame(g)),g.elapsed,project,quality);
 paint(c,fragments,project,!fallback);
 if(mode==='play')instruments(c,g,W,H,governor.fps,objectiveTarget(),mission);
 if(!g.free)return;
 if(mode==='play'&&mission){
  const t=objectiveTarget();
  // Next-step chip: icon + short imperative + progress, always visible.
  const chip=objectiveLabel(mission,lang);
  c.save();c.font='bold '+Math.max(15,Math.round(H*.027))+'px system-ui,sans-serif';c.textAlign='center';
  const tw=c.measureText(chip).width+34,cx0=W/2-tw/2,cy0=W<640?Math.max(118,H*.13):Math.max(10,H*.015);
  c.fillStyle='rgba(6,24,18,.62)';c.beginPath();c.roundRect(cx0,cy0,tw,Math.max(34,H*.052),16);c.fill();
  c.strokeStyle='rgba(141,255,180,.75)';c.lineWidth=1.6;c.stroke();
  c.fillStyle='#eafff1';c.shadowColor='#03241a';c.shadowBlur=4;
  c.fillText(chip,W/2,cy0+Math.max(34,H*.052)*.68);
  c.restore();
  if(t){
   const dist=Math.round(Math.hypot(g.x-t.x,g.z-t.z));
   const label=t.icon+' '+t.label+' · '+dist+' m';
   const pt=project(t.x,t.y,t.z);
   c.save();c.font='bold '+Math.max(12,Math.round(H*.021))+'px system-ui,sans-serif';c.textAlign='center';
   c.shadowColor='#06281a';c.shadowBlur=4;c.globalAlpha=.88;c.fillStyle=t.color;c.strokeStyle=t.color;c.lineWidth=1.6;
   if(pt&&pt[0]>40&&pt[0]<W-40&&pt[1]>40&&pt[1]<H-40){
    const pulse=1+.1*Math.sin(g.elapsed*3.4);
    c.beginPath();c.moveTo(pt[0],pt[1]-9*pulse);c.lineTo(pt[0]+7*pulse,pt[1]);c.lineTo(pt[0],pt[1]+9*pulse);c.lineTo(pt[0]-7*pulse,pt[1]);c.closePath();c.stroke();
    c.fillText(label,pt[0],pt[1]-16);
   }else{
    const [u,f]=local(g,t.x,t.z),ang=Math.atan2(u,f);
    const ex=W/2+Math.sin(ang)*Math.min(W*.38,320),ey=H*.42-Math.cos(ang)*H*.18;
    c.translate(ex,ey);c.rotate(ang);c.beginPath();c.moveTo(0,-10);c.lineTo(6,5);c.lineTo(-6,5);c.closePath();c.fill();c.rotate(-ang);
    c.fillText(label,0,20);
   }
   c.restore();
  }
  // Refuel guidance: distance, then steady hint, then countdown bar.
  if(mission.phase==='refuel'&&tanker){
   const d=Math.hypot(g.x-tanker.x,g.z-tanker.z,g.y-tanker.y);
   const steady=d<34&&Math.abs(g.climb)<.35&&Math.abs(g.bank)<.5&&g.speed<=30;
   const hint=d>=34?(lang==='sv'?'⛽ Flyg till tankern — följ markören':'⛽ Fly to the tanker — follow the marker'):steady?(lang==='sv'?'✅ Plant och stadigt — håll kvar!':'✅ Level and steady — hold it!'):(lang==='sv'?'✈ Nära! Flyg plant, lugnt och rakt':'✈ Close! Fly level, calm and straight');
   c.save();c.font='bold '+Math.max(16,Math.round(H*.03))+'px system-ui,sans-serif';c.textAlign='center';
   c.shadowColor='#241a03';c.shadowBlur=6;c.fillStyle=steady?'#8dffb4':'#ffd85c';
   c.fillText(hint,W/2,H*.80);
   const bw=Math.min(W*.5,340),bx=W/2-bw/2,by=H*.825;
   c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.roundRect(bx,by,bw,16,8);c.fill();
   c.fillStyle='#51ff8a';c.beginPath();c.roundRect(bx,by,bw*Math.min(1,(mission.refuelT||0)/3),16,8);c.fill();
   c.restore();
  }
 }
 const target=guidanceStep(mission)==='enemies'?g.objects.find(o=>o.id===g.tracking):null;
 if(!target&&guidanceStep(mission)==='enemies'){
  const next=g.objects.map(o=>local(g,o.x,o.d)).find(([x,f])=>f>10&&f<128&&Math.abs(x)>f*.3);
  if(next){
   const side=Math.sign(next[0]);c.save();c.translate(W/2+side*Math.min(W*.32,180),H*.46);
   c.scale(side,1);c.beginPath();c.moveTo(-3,-4);c.lineTo(2,0);c.lineTo(-3,4);
   c.strokeStyle='#ffcb70';c.lineWidth=2;c.shadowBlur=4;c.shadowColor='#17232a';c.stroke();c.restore();
  }
 }
 if(target){
  const pt=project(target.x,target.y||1,target.d);
  if(pt){c.save();c.strokeStyle=g.lock===target.id?'#dfff84':'#ffd78b';c.shadowColor='#122d34';c.shadowBlur=3;c.lineWidth=2;
   for(let i=0;i<4;i++){c.beginPath();c.arc(pt[0],pt[1],clamp(pt[2]*2.7,14,42)+(1-g.focus)*11,i*1.571+.06,i*1.571+.34+g.focus*1.17);c.stroke()}c.restore()}
 }
 if(fallback)for(const e of fragments.filter(a=>a.flash)){
  const pt=project(e.x,e.y,e.d);if(!pt)continue;
  const r=pt[2]*(2+e.age*10),glow=c.createRadialGradient(pt[0],pt[1],0,pt[0],pt[1],r);
  glow.addColorStop(0,'white');glow.addColorStop(.4,e.style.hot);glow.addColorStop(1,e.style.edge+'00');
  c.save();c.globalAlpha=Math.max(0,1-e.age*1.9);c.fillStyle=glow;c.fillRect(pt[0]-r,pt[1]-r,2*r,2*r);c.restore();
 }
}
function clearInputs(){stick.reset();keys.clear();touchKeys.clear();for(const held of heldPointers.values())held.clear();document.querySelectorAll('.held').forEach(e=>e.classList.remove('held'));}
function hud(){
 gameEl.classList.toggle('open',!!game.free);

 gameEl.classList.toggle('braking',!!game.braking);gameEl.classList.toggle('boosting',!!game.boostActive);gameEl.classList.toggle('rocket-cooling',game.rocketCooldown>0);$('boostFill').style.width=(game.boostCharge??100)+'%';$('boostReadout').textContent=game.boostActive?'BOOST':Math.round(game.boostCharge??100)+'%';$('boostTrack').setAttribute('aria-valuenow',String(Math.round(game.boostCharge??100)));$('rocketReadout').textContent=game.rocketCooldown>0?game.rocketCooldown.toFixed(1)+' s':T('ready');

 $('score').textContent=String(game.score).padStart(5,'0');$('best').textContent=String(Math.max(high,game.score)).padStart(5,'0');
 $('fuelText').textContent=Math.ceil(game.fuel)+'%';$('fuelFill').style.width=game.fuel+'%';$('fuelFill').style.background=game.fuel<24?'#ff8b6a':'#d8f6a0';
 $('lives').textContent='♥ '.repeat(game.lives)+'♡ '.repeat(3-game.lives);$('lives').setAttribute('aria-label',game.lives+' '+T('lives').toLowerCase());
 $('speed').textContent=Math.round(game.speed*3.6);$('distance').textContent=Math.floor(game.d-game.startDistance);
 if(!governor.fps)$('zone').textContent=fallback?'Canvas':'WebGL';const w=weatherForGame(game);$('levelName').textContent=mission?missionLabel(mission,lang):T('level')+' '+game.level+' · '+w.name;$('levelFill').style.width=(mission?Math.min(100,mission.progress/mission.def.goal*100):w.progress*100)+'%';
 $('region').textContent=lang==='sv'?regionName(game.d):({Floddalen:'River Valley','Stilla havet':'Calm Sea',Nattattack:'Night Strike',Alperna:'The Alps',Arktis:'Arctic','Öknen':'Desert'}[regionName(game.d)]||regionName(game.d));$('brakeStatus').textContent=game.braking?(lang==='sv'?'🛑 Bromsar · ':'🛑 Braking · ')+Math.round(game.speed*3.6)+' km/h':T('brakeHint');
 $('weaponStatus').hidden=game.weapon<=0;$('weaponStatus').textContent=(lang==='sv'?'Dubbelskott ':'Twin shot ')+Math.ceil(game.weapon)+' s';
 if(lan&&game.kind==='coop'){
  $('score').previousElementSibling.textContent=T('score');$('best').parentElement.style.display='none';
  $('fuelFill').closest('.fuel').hidden=false;$('lives').parentElement.style.display='';
 }
 if(game.kind==='vs'){
  $('score').textContent=game.hits[game.player-1];$('best').textContent=game.hits[2-game.player];
  $('score').previousElementSibling.textContent=lang==='sv'?'DU':'YOU';$('best').previousElementSibling.textContent=lang==='sv'?'MOTSTÅNDARE':'OPPONENT';
  $('best').parentElement.style.display='block';$('fuelFill').closest('.fuel').hidden=true;$('lives').parentElement.style.display='none';
  $('region').textContent=T('vs');
 }
 if(game.free){
  $('lives').parentElement.hidden=game.peace;
  $('region').textContent=(lang==='sv'?['N','NO','Ö','SO','S','SV','V','NV']:['N','NE','E','SE','S','SW','W','NW'])[((Math.round(game.yaw*4/Math.PI)%8)+8)%8]+'';
  $('fuelFill').closest('.fuel').hidden=true;
 }else if(!lan){$('lives').parentElement.hidden=false;$('fuelFill').closest('.fuel').hidden=false;}
 const boss=game.objects.find(o=>o.type==='boss'&&o.encounter&&!o.passed&&!o.dead);$('bossHUD').hidden=!boss;if(boss){$('bossName').textContent=boss.boss?.name||'Boss';$('bossHP').textContent=boss.hp+' / '+boss.maxHP;$('bossFill').style.width=(boss.hp/boss.maxHP*100)+'%';}
}
function notice(s){$('notice').textContent=s;$('notice').classList.add('visible');noticeTimer=2;}
function beep(freq=420,duration=.08,type='sine',volume=.04){signal(freq,duration,volume);}
function events(){
 if(game.events.length)try{environment(weatherForGame(game),game.free?elevation(game.x,game.z)<0:coastFactor(game.d)>.5,game.inside)}catch{}
 for(const e of game.events){try{
  if(e.type==='hit'||e.type==='bossDown'||e.type==='crash'){
   if(!lan&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const duration=cfg.slow&&cinematic(e,game.elapsed,lastSlow);
    if(duration){slow=duration;lastSlow=game.elapsed}
   }
   if(e.type==='crash'){
    e.vx=Math.sin(game.yaw)*game.speed*.38;e.vd=Math.cos(game.yaw)*game.speed*.38;
    explosion(e.x,e.d,'crash',e.y);boom('boss');impact();
   }
   fragments.push(...pieces(e));if(fallback&&game.free)fragments.push({...e,style:palette(e.kind,weatherForGame(game)),flash:true,age:0});
   fragments=fragments.slice(-85);
  }
  if(mode==='play'&&(e.type!=='fire'||!lan||(e.player??1)===game.player))
   if(cfg.vibrate)rumble.pulse(e,usingPad?pad:null,touchMode,performance.now());
  if(e.type==='locked')beep(800,.055,'sine',.032);
  if(e.type==='clear'){notice(T('bonus')+e.points);beep(900,.13)}
  if(e.type==='fire')gun(game.weapon>0);if(e.type==='rocket')rocketLaunch();
  if(e.type==='hit'){explosion(e.x,e.d,e.kind,e.y);boom(e.kind);}
  if(e.type==='fuel'){notice(T('fuelUp'));beep(880,.2,'sine',.065);}
  if(e.type==='bridge'){notice(T('bonus')+'150');beep(650,.13);}
  if(e.type==='region'&&!(touchMode&&e.label.includes('Shift')))notice(e.label);if(e.type==='level'){notice(e.label+' · +200');beep(760,.3,'triangle',.065);}
  if(e.type==='boss'){notice(e.label);beep(260,.35,'triangle',.08);}
  if(e.type==='bossHit')beep(210,.07,'triangle',.035);
  if(e.type==='bossDown'){explosion(e.x,e.d,'boss'+e.boss,e.y);notice(T('bossDown'));boom('boss');}
  if(e.type==='bossEscape')notice(T('bossEscape'));
  if(e.type==='power'){notice(e.label);beep(980,.2,'sine',.065);}
  if(e.type==='damage'){notice((lang==='sv'?'Träffad':'Hit')+' · −1 '+(lang==='sv'?'liv':'life'));impact();}
  const before=mission?mission.progress:0;
  if(missionEvent(mission,e.type)==='done'){endCombat();notice(landingNotice());beep(1175,.35,'triangle',.08);}
  else if(mission&&mission.progress>before){notice(mission.level===1&&before===0?T('firstKill'):'✅ '+mission.progress+'/'+mission.def.goal+T('nextTarget'));beep(880,.18,'triangle',.07);}
 }catch{}}game.events.length=0;
}
function saveRecord(){if(lan)return;if(game.score>high){high=game.score;try{localStorage.setItem('river-glide-3d-best',String(high));}catch{}}}
$('newFlight').onclick=()=>{
 if(lan||mode!=='pause')return;
 $('newFlight').hidden=true;showBriefing(campaign.level);
};
function showMenu(next){
 if(next==='pause'&&mission?.phase==='debrief')next='debrief';
 rumble.stop();
 $('newFlight').hidden=lan||next!=='pause';
 if(lan&&next==="pause"){action="pause";poll()}mode=next;flightAudio(game,false);gameEl.classList.remove('playing');clearInputs();saveRecord();overlay.hidden=false;$('pause').disabled=true;$('results').hidden=next!=='over';
 $('route').disabled=next==='pause';$('match').disabled=next==='pause';$('difficulty').disabled=next==='pause';$('startLevel').disabled=next==='pause';
 if(next==='pause'){$('headline').textContent=T('paused');$('subtitle').textContent=T('pausedSub');$('start').textContent=T('continueBtn');}
 if(next==='debrief'){$('headline').textContent=T('missionDone');$('subtitle').textContent=def().name;$('briefing').textContent=debriefLines(mission,campaign.completed,lang).join('\n');$('start').textContent=campaign.done?T('replay'):T('briefingBtn')+campaign.level;}
 if(next==='over'){$('headline').textContent=T('crash');$('subtitle').textContent=T('crashSub')+campaign.level+' · '+(lang==='sv'?LEVELS[campaign.level-1].name:levelDef({def:LEVELS[campaign.level-1],index:campaign.level-1},lang).name);$('briefing').textContent='';$('start').textContent=T('retry')+campaign.level;$('finalScore').textContent=game.score;$('finalDistance').textContent=Math.floor(game.d-game.startDistance)+' m';
 if(lan){$('subtitle').textContent=game.kind==='vs'?'Duell · '+game.hits.join(' – '):'Gemensam poäng · '+game.score;if(game.kind==='vs'){$('headline').textContent=game.winner===game.player?'Du vann!':'Du förlorade';$('results').hidden=true}}
 }
}
function startGame(){
 if(mode==='play')return;
 if(portraitPhone()){updateRotate();return;} // landscape-first: no takeoff in portrait
 if(mode==='debrief'||(mode==='briefing'&&campaign.done)){if(campaign.done){campaign={level:1,completed:0,score:0,done:false};}showBriefing(campaign.level);return;}
 if(mode==='over'){showBriefing(campaign.level);return;}
 if(lan){action=mode==='pause'?'resume':'ready';awaiting=action==='ready';poll()}
 else if(mode!=='pause'){
  slow=finish=0;lastSlow=-100;if(flashLight)flashLight.intensity=0;
  for(const a of records.values())disposeGroup(a);records.clear();
  for(const a of shotRecords.values())a.removeFromParent();shotRecords.clear();
  for(const e of effects)removeEffect(e);effects=[];
  const reuse=false;
  if(!reuse){for(const g of chunks.values())disposeGroup(g);chunks.clear()}
  resetMusic();fragments=[];lastSplash=-10;
  game=startFlight($('difficulty').value,mission?mission.def.stage+1:1,false);game.missionLevel=mission?mission.level:0;if(mission?.def.task||mission&&['refuel'].includes(mission.def.finish)||mission&&['photo','low','rings','escort','radar'].includes(missionType(mission)))game.peace=true;camX=riverCenter(game.d);terrain();syncObjects();ensureAirport();ensureGuide();world.position.z=game.d;
 }
 if(mode!=='pause'){if(!mission||mission.phase!=='briefing')mission=createMission(campaign.level,game.d);mission.startDistance=game.d;startMission(mission);}governor.reset();clearInputs();if(soundOn)audioEnabled(true);mode='play';gameEl.classList.add('playing');overlay.hidden=true;$('tapFly').hidden=true;$('pause').disabled=false;$('notice').classList.remove('visible');noticeTimer=0;hud();
 if(mission&&!mission.announced){mission.announced=true;notice(def().name);}view.focus({preventScroll:true});last=performance.now();
}
function real0(now){return last?Math.min(.12,Math.max(0,(now-last)/1000)):0}
function frame(now){
 requestAnimationFrame(frame);
 pollController();
 if(mode!=='play'&&mode!=='briefing'&&now-restFrame<150){return}
 restFrame=now;
 if((mode==='ready'||mode==='briefing')&&game.free)terrain();
 if(mode==='briefing'&&!lan&&game.free){
  if(!openingFrozen)openingT+=real0(now);
  game.elapsed+=real0(now);game.z+=real0(now)*6.5;game.yaw=.18+Math.sin(game.elapsed*.07)*.05;
  game.y=Math.max(14,elevation(game.x,game.z)+11)+Math.sin(game.elapsed*.4)*.5;
  if(openingT>=5)gameEl.classList.remove('opening');
 }
 if(mode==='play'&&last&&debugQuality===null&&governor.sample((now-last)/1000,timer?.ms)){
   if(quality!==Math.min(governor.level,cfg.tier)||governor.drsChanged)applyQuality();
   $('zone').textContent=(fallback?'Canvas':'WebGL')+' · '+governor.fps+' FPS · '+tiers[quality]+' · '+Math.round(governor.drs*100)+'%';
 }
 const real=last?Math.min(.12,Math.max(0,(now-last)/1000)):0;last=now;
 const dt=real*timeScale(slow);
 if(mode==='play')slow=Math.max(0,slow-real);
 if(mode==='play'&&dt>0){
  // Substeps make collision checks and speed independent of monitor refresh rate.
  if(lan){updateEffects(dt);if(game.other)ambient(game.elapsed,missionAt(game.d));}else{const steps=Math.max(1,Math.ceil(dt/(1/90)));for(let i=0;i<steps;i++)(game.free?fly:stepGame)(game,dt/steps,input());
  terrain();syncObjects();events();guideCheck(dt);
  if(takeoffSample(mission,dt)==='mission')notice(objectiveLabel(mission,lang));
  if(missionDistance(mission,game.d)==='done'){endCombat();notice(landingNotice());}
  if(mission&&(mission.phase==='landing'||mission.phase==='refuel')){
   if(!game.peace)endCombat();
   const apDist=airport?Math.hypot(game.x-airport.x,game.z-airport.z):0;
   const tkDist=tanker?Math.hypot(game.x-tanker.x,game.z-tanker.z,game.y-tanker.y):999;
   const r=landingSample(mission,dt,{alt:game.alt,speed:game.speed,climb:game.climb,bank:game.bank,nearAirport:apDist<90,nearTanker:tkDist<34});
   if(r==='assist'){game.bank*=.92;game.climb*=.92;} // discreet help, never announced
   else if(r&&r.startsWith('crash:')){notice('💥 '+({fast:lang==='sv'?'För snabb inflygning':'Too fast on approach',wobble:lang==='sv'?'Vingel vid landning':'Wobbling at landing',steep:lang==='sv'?'För brant sjunkning':'Too steep descent'}[r.slice(6)]||r.slice(6))+T('crashBang'));explosion(game.x,game.z,'crash',game.y);boom('boss');game.over=true;}
   else if(r==='landed'){
    game.bonus+=mission.def.points+(mission.grade?mission.grade.points:300);
    campaign.completed++;campaign.score+=mission.def.points+(mission.grade?mission.grade.points:300);
    if(campaign.level>=LEVELS.length){campaign.done=true;}else campaign.level++;
    autosave();celebrate();fireworks();
    notice(T('missionComplete')+def().name+' +'+mission.def.points);
    const completedMission=mission;
    setTimeout(()=>{if(mode==='play'&&mission===completedMission)showMenu('debrief');},2600);
   }
  }
  ambient(game.elapsed,missionAt(game.startDistance));updateEffects(dt);hud();

  if(game.over){finish+=real;if(!game.crashTime||finish>1.3)showMenu('over');}}
  if(noticeTimer>0){noticeTimer-=dt;if(noticeTimer<=0)$('notice').classList.remove('visible');}
 }
 try{rumble.boost(mode==='play'&&!!game.boostActive&&cfg.vibrate,touchMode,now)}catch{}
 try{flightAudio(game,mode==='play')}catch{} render(Math.max(dt,.001));
}
$('score').addEventListener('click',()=>{if(++egg.taps>=5)activateEgg();});
$('start').addEventListener('click',startGame);
$('langSel').addEventListener('change',e=>{lang=storeLang(localStorage,e.target.value);applyLang();});
// Restart confirm INSIDE the game (Omid 2026-12-29): a browser confirm()
// throws Android out of fullscreen/landscape. Two-step button instead:
// first tap arms it (red, warning), second tap within 4 s restarts.
// Fullscreen and landscape are never left.
let restartArmUntil=0;
$('restartCampaign').addEventListener('click',()=>{
 const btn=$('restartCampaign');
 if(performance.now()>restartArmUntil){
  restartArmUntil=performance.now()+4000;
  btn.dataset.orig=btn.textContent;btn.textContent=T('erase');
  btn.style.background='#8c2f22';btn.style.color='#ffe9e2';
  setTimeout(()=>{if(performance.now()>restartArmUntil){btn.textContent=btn.dataset.orig;btn.style.background='';btn.style.color='';}},4100);
  return;
 }
 restartArmUntil=0;btn.textContent=btn.dataset.orig||btn.textContent;btn.style.background='';btn.style.color='';
 campaign=resetSave(localStorage);openingT=0;gameEl.classList.add('opening');
 showBriefing(1);$('start').focus({preventScroll:true});
});
for(const ev of ['pointerdown','keydown'])window.addEventListener(ev,()=>{if(mode==='briefing'&&openingT<5)finishOpening();},true);$('pause').addEventListener('click',()=>{if(mode==='play')showMenu('pause')});
$('difficulty').addEventListener('change',()=>{if(mode!=='play'&&mode!=='pause'){$('speed').textContent=Math.round(presets[$('difficulty').value].initial*3.6);}});
$('sound').addEventListener('click',()=>{soundOn=!soundOn;audioEnabled(soundOn);$('sound').textContent=soundOn?'♫':'♪';$('sound').style.opacity=soundOn?'1':'.62';$('sound').setAttribute('aria-label',soundOn?T('soundOff'):T('soundOn'));$('sound').title=soundOn?T('soundOn'):T('soundOff');if(soundOn)beep();});$('sound').style.opacity='1';$('sound').textContent='♫';$('sound').setAttribute('aria-label',T('soundOff'));$('sound').title=T('soundOn');
// ---- Landscape + fullscreen from the first tap (Omid 2026-12-28) ----
// Browsers require a user gesture for fullscreen, so the earliest possible
// moment is the first tap anywhere (menu/start). Android Chrome then allows
// screen.orientation.lock('landscape'); iOS Safari has neither for pages, so
// there the rotate overlay guides the player and the game runs windowed.
// If the player leaves fullscreen (Esc/swipe), we never force it back during
// this session — only the fullscreen button re-enters, on their say-so.
let fsOptedOut=false,fsWasImmersive=false;
function touchDevice(){return matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<820);}
function portraitPhone(){return location.search.includes('rotate=1')||(touchDevice()&&innerHeight>innerWidth);}
async function enterImmersive(){
 if(document.fullscreenElement||!gameEl.requestFullscreen)return;
 try{await gameEl.requestFullscreen({navigationUI:'hide'});}catch{try{await gameEl.requestFullscreen();}catch{return;}}
 try{await screen.orientation?.lock?.('landscape');}catch{} // unsupported (iOS/desktop): rotate overlay covers it
}
function updateRotate(){
 const show=portraitPhone();
 $('rotate').hidden=!show;
 if(show&&mode==='play')showMenu('pause'); // rotated mid-flight: pause behind the prompt
}
gameEl.addEventListener('pointerdown',()=>{if(touchDevice()&&!fsOptedOut)enterImmersive();},true);
document.addEventListener('fullscreenchange',()=>{
 if(document.fullscreenElement)fsWasImmersive=true;
 else if(fsWasImmersive){fsWasImmersive=false;fsOptedOut=true;try{screen.orientation?.unlock?.();}catch{}}
 updateRotate();
});
for(const ev of ['resize','orientationchange'])window.addEventListener(ev,updateRotate);
updateRotate();
$('full').addEventListener('click',async()=>{try{
 if(document.fullscreenElement){fsOptedOut=true;await document.exitFullscreen();}
 else{fsOptedOut=false;await enterImmersive();if(!document.fullscreenElement)notice(lang==='sv'?'Helskärm stöds inte här':'Fullscreen is not supported here');}
}catch{notice(lang==='sv'?'Helskärm stöds inte här':'Fullscreen is not supported here');}});
const handled=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space','ShiftLeft','ShiftRight','KeyX','KeyB','KeyR','KeyP','Escape','Enter']);
window.addEventListener('keydown',e=>{if(/^[a-z]$/i.test(e.key)){egg.seq=(egg.seq+e.key.toUpperCase()).slice(-4);if(egg.seq==='MUSE'||egg.seq==='OMID')activateEgg();}
 if($('config').open||!handled.has(e.code))return;usingPad=false;if(e.target.tagName==='SELECT'&&mode!=='play')return;
 if(mode==='play'||e.code==='KeyP'||e.code==='Escape')e.preventDefault();

 if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat){if(mode==='play')showMenu('pause');else if(mode==='pause'&&e.code==='KeyP')startGame();}return;}
 if((e.code==='Enter'||e.code==='Space')&&mode!=='play'&&e.target.tagName!=='BUTTON'&&mode!=='loading'&&!e.repeat){e.preventDefault();startGame();return;}
 if(mode==='play')keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{clearInputs();if(mode==='play')showMenu('pause')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')showMenu('pause');});
gameEl.addEventListener('pointerdown',e=>{
 usingPad=false;
 if(e.pointerType==='touch')touchMode=true;
},true);
for(const event of ['contextmenu','selectstart','dragstart']){
 gameEl.addEventListener(event,e=>{if(mode==='play')e.preventDefault()},true);
}
for(const button of document.querySelectorAll('[data-key]')){
 const k=button.dataset.key,held=new Set();heldPointers.set(k,held);
 button.addEventListener('pointerdown',e=>{if(mode!=='play')return;e.preventDefault();button.setPointerCapture(e.pointerId);held.add(e.pointerId);touchKeys.add(k);button.classList.add('held')});
 const release=e=>{held.delete(e.pointerId);if(held.size)return;touchKeys.delete(k);button.classList.remove('held');};
 button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
}
try{init();showBriefing(campaign.level);applyLang();
 const qs=new URLSearchParams(location.search);
 if(qs.get('lang')==='sv'||qs.get('lang')==='en'){lang=storeLang(localStorage,qs.get('lang'));applyLang();}
 // First 20 seconds ARE the game: a brand-new player gets no menu and no
 // briefing wall — hero scene full-bleed, one tap, flying. Returning
 // players keep the menu (Continue / Restart / Settings / language).
 const newPlayer=campaign.level===1&&campaign.completed===0&&!campaign.done&&!lan;
 if(newPlayer&&!qs.has('level')&&!qs.has('shot')){overlay.hidden=true;$('tapFly').hidden=false;$('irisIntro').textContent=(lang==='sv'?'Ny grafik och nya uppdrag':'New graphics and new missions')+' · '+def().story;}
 $('tapFly').addEventListener('click',()=>{$('tapFly').hidden=true;startGame();});
 gameEl.classList.add('opening');$('start').focus({preventScroll:true});
 if(qs.has('quality')){debugQuality=Math.max(0,Math.min(4,Number(qs.get('quality'))||0));governor.level=debugQuality;governor.limit=debugQuality;cfg.tier=5;applyQuality();}
 if(qs.has('level')){campaign.level=Math.max(1,Math.min(12,Number(qs.get('level'))||1));showBriefing(campaign.level);startGame();if(qs.has('phase'))mission.phase=qs.get('phase');if(qs.has('debug'))setTimeout(()=>notice('DEBUG tanker='+!!tanker+' t='+JSON.stringify(objectiveTarget())+' pos='+Math.round(game.x)+','+Math.round(game.z)),600);}
 if(qs.has('shot')){
  const shot=qs.get('shot'),origin=3*21600;
  if(shot==='meny'){openingT=2.3;openingFrozen=true;}
  else if(shot==='oken'||shot==='ringar'){campaign.level=6;showBriefing(6);startGame();mission.phase='mission';
   game.x=5*21600-6;game.z=270;game.yaw=.06;game.y=Math.max(20,elevation(game.x,game.z)+17);
   game.alt=game.y-elevation(game.x,game.z);game.speed=18;terrain();}
  else if(shot==='vag'){campaign.level=4;showBriefing(4);startGame();mission.phase='mission';
   const p=game.gates?.find(q=>!q.tunnel)||{x:origin,z:142,width:47};
   game.x=p.x+p.width+38;game.z=p.z-95;game.yaw=.5;game.y=elevation(game.x,game.z)+26;
   game.alt=game.y-elevation(game.x,game.z);game.speed=18;terrain();}
  else{campaign.level=4;showBriefing(4);startGame();mission.phase='mission';
   if(shot==='by'){game.x=origin-58;game.z=44;game.yaw=.34;game.y=elevation(game.x,game.z)+17;}
   else if(shot==='bro'){game.x=origin-20;game.z=82;game.yaw=0;game.y=24;}
   else if(shot==='varld'){game.x=origin-78;game.z=26;game.yaw=.30;game.y=58;}
   game.alt=game.y-elevation(game.x,game.z);game.speed=18;terrain();}
 }
 if(qs.has('autolanding')){startGame();mission.phase='landing';mission.done=true;endCombat();
  if(airport){game.x=airport.x;game.z=airport.z-125;game.yaw=0;game.alt=14;game.y=airport.y+17;}}
}catch(e){console.error(e);mode='loading';$('headline').textContent=T('webglFail');$('subtitle').textContent=T('webglSub');$('start').textContent=T('reload');$('start').disabled=false;$('start').onclick=()=>location.reload();}
