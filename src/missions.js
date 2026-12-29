// River Glide campaign: 12 levels, no free choice at start. Each level is
// briefing -> takeoff -> mission -> landing / air-refuel / carrier trap ->
// debrief + next briefing. Progress autosaves; death restarts the same level.
// Pure logic fed by existing game events + flight samples.
export const SAVE_KEY='river-glide-3d-campaign-v1';
export const LEVELS=[
 {stage:0,region:'Floddalen',name:'Första interceptet',base:'Flodbasen',callsign:'HÖKEN 1',weather:'Dag, god sikt',threat:'Okända drönare lågt över floden',story:'📻 Skuggvingen har börjat skicka drönare över floden. Du är HÖKEN 1 — första linjen.',brief:'1) Följ markören 🎯 2) Skjut ner 3 drönare 3) Landa på Flodbasen 🛬',goal:3,points:600,events:['hit','bossDown'],finish:'land',wow:'Solen över floddalen — ditt första uppdrag, pilot.'},
 {stage:1,region:'Stilla havet',name:'Tankern väntar',base:'Tankflyget',callsign:'HÖKEN 2',weather:'Solnedgång, lugn sjö',threat:'Inga fiender — lär dig tanka',story:'📻 Bränslet räcker inte hem. Tankflyget cirklar över havet och väntar på dig.',brief:'1) Följ markören till tankern ⛽ 2) Lägg dig plant bakom den — tankningen sköter sig själv',goal:1,points:700,events:['tanker'],finish:'refuel',wow:'Gyllene hav och tankflyget som väntar på dig.'},
 {stage:2,region:'Nattattack',name:'Neonspaning',base:'Stadsflygplatsen',callsign:'NATTUGGLAN',weather:'Natt, neon och dimma',threat:'Spaning — bli inte sedd',story:'📻 Vi behöver bilder på Skuggvingens baser i staden. Flyg till de tre fotopunkterna, kameran sköter resten.',brief:'1) Följ markören 📸 2) Fotografera 3 mål över staden 3) Landa på Stadsflygplatsen 🛬',goal:3,points:800,events:[],type:'photo',finish:'land',wow:'Staden lyser under dig. Lågt, snabbt, tyst.'},
 {stage:3,region:'Alperna',name:'Matterhorn-rundan',base:'Zermatt dalbana',callsign:'ALPHÖKEN',weather:'Klart, tunn luft',threat:'Boss-esset Åskvingen patrullerar dalen',story:'📻 Åskvingen, Skuggvingens ess, väntar vid Matterhorn. Det här är personligt nu.',brief:'1) Följ markören mot Matterhorn 🎯 2) Sänk bossen eller 5 mål 3) Landa i dalen 🛬',goal:5,points:1200,events:['hit'],bossInstant:true,finish:'land',wow:'Matterhorn rakt framför nosen — riktig terräng, riktig wow.'},
 {stage:4,region:'Arktis',name:'Polarpatrull',base:'Nordhamnen',callsign:'ISFALKEN',weather:'Snöbyar, isvind',threat:'Radar på isen — flyg lågt',story:'📻 Skuggvingens radar ser allt högt. Stryk lågt över Isfjorden under radarn, hela vägen.',brief:'1) Följ markören lågt över fjorden 🌊 2) Håll dig under 22 m i 20 sekunder 3) Landa mjukt på Nordhamnen 🛬',goal:20,points:900,events:[],type:'low',finish:'land',wow:'Norrsken, is och tystnad — tills radion knastrar.'},
 {stage:5,region:'Öknen',name:'Desert Storm: Kanjonsvepet',base:'Ökenflygfältet',callsign:'SANDVARGEN',weather:'Klar ökenhimmel',threat:'Trång kanjon, hårda svängar',story:'📻 Konvojen ska genom kanjonen i gryningen. Visa vägen genom ringarna — exakt, lågt, snabbt.',brief:'1) Följ markören ⭕ 2) Flyg genom 5 ringar i kanjonen 3) Landa på Ökenflygfältet 🛬',goal:5,points:900,events:[],type:'rings',finish:'land',wow:'Klar ökenhimmel, kanjonen under dig. Inga moln — bara sten och sol.'},
 {stage:0,region:'Floddalen',name:'Gryningsräden',base:'Flodbasen',callsign:'HÖKEN 1',weather:'Gryning, dimma över vattnet',threat:'Snabba mål i dimman',story:'📻 De kommer tillbaka i gryningen, fler än förut. Flodbasen litar på dig.',brief:'1) Följ markören i dimman 🎯 2) Skjut ner 4 mål 3) Landa på Flodbasen 🛬',goal:4,points:1000,events:['hit','bossDown'],finish:'land',wow:'Dimman lyfter över floden och målen kommer lågt.'},
 {stage:1,region:'Stilla havet',name:'Formation över havet',base:'Hangarfartyget',callsign:'HÖKEN 2',weather:'Kväll, vågor',threat:'Wingman behöver eskort hem',story:'📻 Din wingman är skadad och ska hem till däcket. Håll dig nära honom hela vägen — formation är skydd.',brief:'1) Följ markören ✈️ 2) Håll formation med din wingman i 18 sekunder 3) Landa på hangarfartyget 🚢',goal:18,points:1300,events:[],type:'escort',finish:'carrier',wow:'Däcket gungar där nere. Top Gun-känsla, på riktigt.'},
 {stage:2,region:'Nattattack',name:'Midnight Hammer',base:'Stadsflygplatsen',callsign:'HAMMAREN',weather:'Midnatt, klart',threat:'Radarkupoler över centrum',story:'📻 Midnatt. Radarn täcker centrum — smyg mellan kupolerna till punkten. Inne i en zon är du sedd.',brief:'1) Följ markören 📡 2) Nå punkten utanför radarzonerna (röda kupoler) 3) Landa på Stadsflygplatsen 🛬',goal:1,points:1300,events:[],type:'radar',finish:'land',wow:'Midnatt. Hammaren faller — och du är hammaren.'},
 {stage:3,region:'Alperna',name:'Alpräddningen',base:'Tankflyget',callsign:'ALPHÖKEN',weather:'Stormbyar i dalen',threat:'Bränslet räcker inte hem',story:'📻 Storm i dalen och tanken nästan tom. Tankflyget väntar ovan molnen — nå det.',brief:'1) Följ markören till tankern ⛽ 2) Lägg dig plant bakom den — tankningen sköter sig själv',goal:1,points:1200,events:['tanker'],finish:'refuel',wow:'Storm i Alperna och tankflyget väntar ovan molnen.'},
 {stage:4,region:'Arktis',name:'Isfalken',base:'Nordhamnen',callsign:'ISFALKEN',weather:'Snöstorm',threat:'Boss-esset Isfalken',story:'📻 Isfalken själv leder basen på isen. Sänk esset så faller basen.',brief:'1) Följ markören i snöstormen 🎯 2) Sänk Isfalken eller 5 mål 3) Landa på Nordhamnen 🛬',goal:5,points:1500,events:['hit'],bossInstant:true,finish:'land',wow:'Snöstormen sluter sig. Isfalken jagar dig — eller tvärtom.'},
 {stage:1,region:'Stilla havet',name:'Finalen: Hemkomst',base:'Hangarfartyget',callsign:'ESS 1',weather:'Solnedgång, klart',threat:'Skuggvingens sista ess över havet',story:'📻 Sista esset, sista solnedgången. Avsluta det — och kom hem till däcket.',brief:'1) Följ markören 🎯 2) Sänk esset eller 6 mål 3) Landa på hangarfartyget 🚢',goal:6,points:2000,events:['hit'],bossInstant:true,finish:'carrier',wow:'Sista uppdraget. Solnedgång, hav och ett däck som väntar.'},
];
export const MISSIONS=LEVELS; // back-compat name
export const RANKS=['Kadett','Fänrik','Löjtnant','Kapten','Major','Överste','Ess'];
export const rankFor=completed=>RANKS[Math.min(RANKS.length-1,Math.floor(Math.max(0,completed||0)/2))];
export function loadSave(storage){
 try{const s=JSON.parse(storage?.getItem(SAVE_KEY)||'null');
  if(s&&Number.isFinite(s.level))return {level:Math.max(1,Math.min(LEVELS.length,s.level|0)),completed:Math.max(0,s.completed|0),score:Math.max(0,s.score|0),done:!!s.done};
 }catch{}
 return {level:1,completed:0,score:0,done:false};
}
export function storeSave(storage,save){
 try{storage?.setItem(SAVE_KEY,JSON.stringify(save));}catch{}
 return save;
}
export function resetSave(storage){
 const save={level:1,completed:0,score:0,done:false};storeSave(storage,save);return save;
}
export function createMission(level=1,startDistance=0){
 const index=Math.max(0,Math.min(LEVELS.length-1,(level|0)-1));
 return {level:index+1,index,def:LEVELS[index],progress:0,startDistance,done:false,announced:false,
  phase:'briefing',phaseT:0,landingT:0,grade:null,landed:false,gear:false,crashed:false,refuelT:0,objIndex:0,objT:0};
}
export function startMission(m){if(m&&m.phase==='briefing'){m.phase='takeoff';m.phaseT=0;}return m;}
export function missionBriefing(m){return '✈ NIVÅ '+m.level+' · '+m.def.callsign+' · '+m.def.region+': '+m.def.name+' — '+m.def.brief;}
export function briefingLines(m,completed=0){
 return [
  m.def.story,
  m.def.wow,
  'UPPDRAG: '+m.def.name+' ('+m.def.region+')',
  'Anropssignal: '+m.def.callsign+' · Start: '+m.def.base,
  'Väder: '+m.def.weather,
  'Hot: '+m.def.threat,
  'Mål: '+m.def.brief,
  'Avslut: '+(m.def.finish==='carrier'?'Landning på hangarfartyg':m.def.finish==='refuel'?'Lufttankning':'Landning')+' · Belöning: +'+m.def.points,
  'Rang: '+rankFor(completed)+' ('+completed+' uppdrag klara) · Sparas automatiskt',
 ];
}
export function debriefLines(m,completed=0){
 const next=LEVELS[m.level]; // level is 1-based; next def or undefined
 return [
  'UPPDRAG KLART: '+m.def.name+' +'+m.def.points,
  m.grade?('Landning '+m.grade.grade+' — '+m.grade.label+' (+'+m.grade.points+')'):'Lufttankning klar — snyggt kopplat!',
  'Rang: '+rankFor(completed)+' ('+completed+' uppdrag klara)',
  next?('NÄSTA: Nivå '+(m.level+1)+' · '+next.region+': '+next.name+'\n'+next.story):'Du har klarat alla 12 nivåer, Ess! 🏆',
 ];
}
function finishObjective(m){m.done=true;m.phase=m.def.finish==='refuel'?'refuel':'landing';m.phaseT=0;m.landingT=0;return 'done';}
export function missionEvent(m,type){
 if(!m||m.done||m.phase!=='mission')return null;
 if(type==='bridge'||type==='clear')return null; // bonus only, never progression
 if(type==='ring'&&m.def.type!=='rings')return null; // rings count only when they ARE the mission
 if(m.def.bossInstant&&type==='bossDown'){m.progress=m.def.goal;return finishObjective(m);}
 if(m.def.events.includes(type)){
  m.progress++;
  if(m.progress>=m.def.goal&&!m.def.distance)return finishObjective(m);
 }
 return null;
}
export function missionDistance(m,d){
 if(!m||m.done||m.phase!=='mission'||!m.def.distance)return null;
 if(d-m.startDistance>=m.def.distance&&m.progress>=1)return finishObjective(m);
 return null;
}
// Varied objective types (Omid 2026-12-29: not the same shoot-3 every time).
// Pure sampling fed by game.js proximity/altitude checks. Returns
// 'step' when a sub-goal counts, 'done' when the objective completes.
export const OBJECTIVE_TYPES=['intercept','tanker','photo','low','rings','escort','radar'];
export function missionType(m){return m?.def.type||(m?.def.events.includes('tanker')?'tanker':'intercept');}
export function missionSample(m,dt,{near=false,low=false,formation=false,atWaypoint=false}={}){
 if(!m||m.done||m.phase!=='mission')return null;
 const type=missionType(m);
 if(type==='photo'||type==='rings'){
  if(!near)return null;
  m.objIndex++;m.progress=m.objIndex;
  if(m.progress>=m.def.goal)return finishObjective(m);
  return 'step';
 }
 if(type==='low'||type==='escort'){
  const ok=type==='low'?low:formation;
  m.objT=ok?m.objT+dt:Math.max(0,m.objT-dt*.5); // brief excursions decay, never hard-reset
  m.progress=Math.min(m.def.goal,Math.floor(m.objT));
  if(m.objT>=m.def.goal)return finishObjective(m);
  return null;
 }
 if(type==='radar'){
  if(!atWaypoint)return null;
  m.progress=1;return finishObjective(m);
 }
 return null;
}
// Takeoff phase: brief runway roll, then mission. Returns 'mission' once.
export function takeoffSample(m,dt){
 if(!m||m.phase!=='takeoff')return null;
 m.phaseT+=dt;
 if(m.phaseT>=3){m.phase='mission';m.phaseT=0;return 'mission';}
 return null;
}
// Landing judgement. Fast, steep or wobbling (bank) at low altitude = crash.
// Slow + level = discreet assist (returned factor, never announced in game).
export function landingAssessment({speed=20,climb=0,bank=0,alt=8}={}){
 const carrier=false;
 if(alt<12&&speed>31)return {crash:true,reason:'För snabb inflygning'};
 if(alt<12&&Math.abs(bank)>.78)return {crash:true,reason:'Vingel vid landning'};
 if(alt<9&&climb<-.72)return {crash:true,reason:'För brant sjunkning'};
 const assist=speed<=25&&alt<16?Math.min(1,(16-alt)/10):0;
 return {crash:false,assist,gear:alt<15};
}
export function landingGrade({speed=20,climb=0,alt=6,bank=0}={}){
 let score=100;
 score-=Math.max(0,speed-18)*2.4;
 score-=Math.abs(climb)*34;
 score-=Math.abs(bank)*26;
 score-=Math.max(0,alt-7)*3;
 score=Math.max(0,Math.round(score));
 const grade=score>=90?'S':score>=75?'A':score>=55?'B':score>=35?'C':'D';
 const label={S:'Perfekt landning — som på hangarfartyg!',A:'Mjuk och säker landning',B:'Godkänd landning',C:'Hård landning, planet håller',D:'Bumpig hemkomst — öva mer'}[grade];
 return {grade,score,points:Math.round(score*4),label};
}
// Sample during landing/refuel phase.
// land/carrier: stay low+level+slow 2 s. refuel: stay level mid-altitude 3 s.
export function landingSample(m,dt,{alt=20,speed=20,climb=0,bank=0,nearAirport=true,nearTanker=true}={}){
 if(!m||(m.phase!=='landing'&&m.phase!=='refuel'))return null;
 m.phaseT+=dt;
 if(m.phase==='refuel'){
  const steady=nearTanker&&Math.abs(climb)<.35&&Math.abs(bank)<.5&&speed<=30;
  m.refuelT=steady?m.refuelT+dt:0;
  if(m.refuelT>=3){m.phase='debrief';m.landed=true;return 'landed';}
  return null;
 }
 const a=landingAssessment({speed,climb,bank,alt});
 m.gear=a.gear||m.gear;
 if(a.crash&&m.phaseT>.5){m.crashed=true;m.phase='crashed';return 'crash:'+a.reason;}
 const low=nearAirport&&alt<10&&Math.abs(climb)<.5&&Math.abs(bank)<.65&&speed<=29;
 m.landingT=low?m.landingT+dt:0;
 if(m.landingT>=2){
  m.grade=landingGrade({speed,climb,alt,bank});
  m.phase='debrief';m.landed=true;
  return 'landed';
 }
 return a.assist>0?'assist':null;
}

// The ONE guidance step allowed to show markers/arrows right now.
// Future steps never leak: no airport arrow before the objective is done.
// Gates/rings/bridges are bonus only and NEVER get guidance — only the
// enemy and the goal (Omid 2026-12-28). Briefing/takeoff: no marker.
export function guidanceStep(m){
 if(!m)return 'none';
 if(m.phase==='landing')return 'airport';
 if(m.phase==='refuel')return 'tanker';
 if(m.phase!=='mission')return 'none';
 if(m.def.events.includes('tanker'))return 'tanker';
 if(['photo','low','rings','escort','radar'].includes(missionType(m)))return 'objective';
 if(m.def.events.includes('hit')||m.def.events.includes('bossDown'))return 'enemies';
 return 'none';
}

// One objective at a time, always: icon + short imperative + progress.
// The HUD marker points at it; the player never has to guess the next step.
export function objectiveLabel(m){
 if(!m)return '';
 if(m.phase==='briefing'||m.phase==='takeoff')return '🛫 Starta — följ sedan markören 🎯';
 if(m.phase==='landing')return (m.def.finish==='carrier'?'🚢 Landa på hangarfartyget':'🛬 Landa på '+m.def.base)+' — följ markören';
 if(m.phase==='refuel')return '⛽ Lägg dig plant bakom tankern';
 if(m.phase==='debrief')return '🎆 Uppdrag klart!';
 if(m.def.events.includes('tanker'))return '⛽ Flyg till tankflyget — följ markören';
 const type=missionType(m);
 if(type==='photo')return '📸 Fotografera mål '+Math.min(m.progress+1,m.def.goal)+'/'+m.def.goal+' — följ markören';
 if(type==='rings')return '⭕ Flyg genom ring '+Math.min(m.progress+1,m.def.goal)+'/'+m.def.goal+' — följ markören';
 if(type==='low')return '🌊 Lågt under radarn '+Math.floor(m.objT||0)+'/'+m.def.goal+' s — under 22 m';
 if(type==='escort')return '✈️ Håll formation '+Math.floor(m.objT||0)+'/'+m.def.goal+' s — nära wingman';
 if(type==='radar')return '📡 Smyg till punkten — undvik de röda kupolerna';
 return '🎯 Skjut ner målet '+Math.min(m.progress+1,m.def.goal)+'/'+m.def.goal+' — följ markören';
}
export function missionLabel(m){
 if(!m)return '';
 if(m.phase==='briefing')return '📋 Briefing · Nivå '+m.level;
 if(m.phase==='takeoff')return '🛫 Start · '+m.def.base;
 if(m.phase==='landing')return '🛬 Landa på '+m.def.base+' — följ markören'+(m.gear?' · hjul ute':'');
 if(m.phase==='refuel')return '⛽ Lufttankning: flyg plant och stadigt';
 if(m.phase==='debrief')return '✈ '+m.def.name+' ✓'+(m.grade?' landning '+m.grade.grade:'');
 if(m.done)return '✈ '+m.def.name+' ✓ +'+m.def.points;
 const dist=m.def.distance?' + '+m.def.distance+' m':'';
 return '✈ Nivå '+m.level+' · '+m.def.name+' '+Math.min(m.progress,m.def.goal)+'/'+m.def.goal+dist;
}
