// River Glide campaign: 12 levels, no free choice at start. Each level is
// briefing -> takeoff -> mission -> landing / air-refuel / carrier trap ->
// debrief + next briefing. Progress autosaves; death restarts the same level.
// Pure logic fed by existing game events + flight samples.
export const SAVE_KEY='river-glide-3d-iris-r3';
export const LEVELS=[
 {"region": "Floddalen", "base": "Flodbasen", "callsign": "HÖKEN 1", "weather": "Dag, god sikt", "name": "Första vingen", "story": "Mira, din flyglärare, vinkar från bryggan. Följ hennes tre guldringar hem till Flodbasen.", "brief": "Flyg genom 3 ringar och landa", "threat": "—", "wow": "Iris", "stage": 0, "type": "rings", "goal": 3, "route": [[0, 78], [5, 192], [22, 330]], "events": [], "points": 600, "finish": "land"},
 {"region": "Stilla havet", "base": "Hangarfartyget", "callsign": "HÖKEN 2", "weather": "Solnedgång, lugn sjö", "name": "Examen", "story": "Mira lämnar över spaken. Ett nödanrop från färjan Iris avbryter provet.", "brief": "Sväng vänster, höger och räta upp", "threat": "—", "wow": "Iris", "stage": 1, "type": "exam", "goal": 3, "route": [], "events": ["resolved"], "points": 700, "finish": "carrier", "task": true},
 {"region": "Storstaden", "base": "Stadsflygplatsen", "callsign": "NATTUGGLAN", "weather": "Natt, neon och dimma", "name": "Hamnen under anfall", "story": "Skuggvingens robotar stör Iris nödsignal. Frigör hamnens radiokanal.", "brief": "Skjut luftdrönaren och sedan markroboten", "threat": "—", "wow": "Iris", "stage": 2, "type": "duel", "goal": 2, "route": [], "events": ["hit"], "points": 800, "finish": "land", "task": true},
 {"region": "Alperna", "base": "Zermatt dalbana", "callsign": "ALPHÖKEN", "weather": "Klart, tunn luft", "name": "Skydda basen", "story": "Hamnen sänder igen. Två robotar är på väg mot bergsbasen. Utan tornet tappar vi kontakten med Iris.", "brief": "Stoppa båda drönarna innan de når basen", "threat": "—", "wow": "Iris", "stage": 3, "type": "guard", "goal": 2, "route": [], "events": ["hit"], "points": 900, "finish": "land", "task": true},
 {"region": "Storstaden", "base": "Stadsflygplatsen", "callsign": "HAMMAREN", "weather": "Midnatt, klart", "name": "Natt över storstaden", "story": "Tornet fångar ett svagt anrop från en röd flotte. Cirkla runt ljuset för att hitta signalens ursprung.", "brief": "Flyg ett halvt varv runt ljuset på 25–105 m avstånd", "threat": "—", "wow": "Iris", "stage": 2, "type": "orbit", "goal": 100, "route": [], "events": ["resolved"], "points": 1400, "finish": "land", "task": true},
 {"region": "Arktis", "base": "Nordhamnen", "callsign": "ISFALKEN", "weather": "Snöbyar, isvind", "name": "Spår i isen", "story": "Anropet kom från isstationen. Följ spåren från livbåtarna och skicka bilder till Mira.", "brief": "Passera nära tre blå markörer", "threat": "—", "wow": "Iris", "stage": 4, "type": "photo", "goal": 3, "route": [[45, 315], [7, 376], [30, 436]], "events": [], "points": 1000, "finish": "land"},
 {"region": "Öknen", "base": "Ökenflygfältet", "callsign": "SANDVARGEN", "weather": "Klar ökenhimmel", "name": "Genom kanjonen", "story": "På bilderna syns en karta över kanjonen. Följ ekot längs den torra flodbädden för att hitta kaptenen.", "brief": "Flyg 160 m lågt i dalen, under 16 m höjd", "threat": "—", "wow": "Iris", "stage": 5, "type": "canyon", "goal": 100, "route": [], "events": ["resolved"], "points": 1100, "finish": "land", "task": true},
 {"region": "Stilla havet", "base": "Tankflyget", "callsign": "HÖKEN 2", "weather": "Kväll, vågor", "name": "En plats för lite", "story": "Kaptenen är hittad, men en passagerare saknas. Tanka över havet medan Mira hämtar kaptenen.", "brief": "Möt tankflyget och håll planet plant", "threat": "—", "wow": "Iris", "stage": 1, "type": "tanker", "goal": 1, "route": [], "events": ["tanker"], "points": 1300, "finish": "refuel"},
 {"region": "Floddalen", "base": "Flodbasen", "callsign": "HÖKEN 1", "weather": "Gryning, dimma över vattnet", "name": "Livlinan", "story": "Mira har kaptenen ombord men radion har tystnat. Följ dem hela vägen till Flodbasen.", "brief": "Håll dig nära Mira hela vägen och landa", "threat": "—", "wow": "Iris", "stage": 0, "type": "escort", "goal": 100, "route": [], "events": [], "points": 1200, "finish": "land"},
 {"region": "Alperna", "base": "Zermatt dalbana", "callsign": "ALPHÖKEN", "weather": "Stormbyar i dalen", "name": "Paket i stormen", "story": "Kaptenen lämnade en lapp från fyrvaktaren. Bergsteamet kan tyda den om du levererar en radio.", "brief": "Bromsa över lägret på 12–30 m för att släppa radion", "threat": "—", "wow": "Iris", "stage": 3, "type": "drop", "goal": 100, "route": [], "events": ["resolved"], "points": 1500, "finish": "land", "task": true},
 {"region": "Arktis", "base": "Nordhamnen", "callsign": "ISFALKEN", "weather": "Snöstorm", "name": "Den okända piloten", "story": "En vilseflugen pilot cirklar vid fyren. Få kontakt utan att skjuta så visar piloten var fyrvaktaren finns.", "brief": "Kom nära och blinka två gånger med boost utan att skjuta", "threat": "—", "wow": "Iris", "stage": 4, "type": "turnback", "goal": 2, "route": [], "events": ["resolved"], "points": 1600, "finish": "land", "task": true},
 {"region": "Stilla havet", "base": "Hangarfartyget", "callsign": "ESS 1", "weather": "Solnedgång, klart", "name": "Alla ombord", "story": "Fyrvaktaren är ombord hos dig. Mira tänder däcksljusen. En sista mjuk landning så är alla hemma.", "brief": "Rikta in planet mot däcket och bromsa under 20", "threat": "—", "wow": "Iris", "stage": 1, "type": "deck", "goal": 100, "route": [], "events": ["resolved"], "points": 1700, "finish": "carrier", "task": true}
];
export const MISSIONS=LEVELS;
// English first (Omid 2026-12-29). Swedish defs above stay as the 'sv'
// translation; these override text fields only, never logic.
export const LEVELS_EN=[
 {"region": "River Valley", "base": "River Base", "callsign": "HAWK 1", "weather": "Day, clear", "name": "First wings", "story": "Your instructor Mira waves from the pier. Follow her three gold rings home to River Base.", "brief": "Fly through 3 rings and land", "threat": "—", "wow": "Iris"},
 {"region": "Calm Sea", "base": "Carrier", "callsign": "HAWK 2", "weather": "Sunset, calm sea", "name": "Final exam", "story": "Mira hands over control. A distress call from the ferry Iris interrupts the exam.", "brief": "Bank left, right, then level out", "threat": "—", "wow": "Iris"},
 {"region": "The City", "base": "City Airport", "callsign": "NIGHT OWL", "weather": "Night, neon and fog", "name": "Harbour under siege", "story": "Shadow Wing bots are jamming Iris. Free the harbour radio channel.", "brief": "Shoot the air drone, then the ground bot", "threat": "—", "wow": "Iris"},
 {"region": "The Alps", "base": "Zermatt Valley Strip", "callsign": "ALP HAWK", "weather": "Clear, thin air", "name": "Protect the base", "story": "The harbour is transmitting again. Two bots are heading for the mountain base. Lose the tower and we lose Iris.", "brief": "Stop both drones before they reach base", "threat": "—", "wow": "Iris"},
 {"region": "The City", "base": "City Airport", "callsign": "HAMMER", "weather": "Midnight, clear", "name": "Night over the city", "story": "The tower picks up a faint call from a red raft. Circle its light to trace the signal.", "brief": "Circle the light halfway at 25–105 m range", "threat": "—", "wow": "Iris"},
 {"region": "Arctic", "base": "North Harbour", "callsign": "ICE FALCON", "weather": "Snow showers, ice wind", "name": "Tracks in ice", "story": "The call came from the ice station. Trace the lifeboat trails and send pictures to Mira.", "brief": "Fly close to three blue markers", "threat": "—", "wow": "Iris"},
 {"region": "Desert", "base": "Desert Airfield", "callsign": "SAND WOLF", "weather": "Clear desert sky", "name": "Canyon run", "story": "The pictures reveal a canyon map. Follow the echo along the dry river to find the captain.", "brief": "Fly 160 m along the valley below 16 m", "threat": "—", "wow": "Iris"},
 {"region": "Calm Sea", "base": "Tanker", "callsign": "HAWK 2", "weather": "Evening, waves", "name": "One seat short", "story": "The captain is safe but one passenger is missing. Refuel over the sea while Mira picks up the captain.", "brief": "Meet the tanker and hold level", "threat": "—", "wow": "Iris"},
 {"region": "River Valley", "base": "River Base", "callsign": "HAWK 1", "weather": "Dawn, fog over the water", "name": "Lifeline", "story": "Mira has the captain aboard but her radio has gone silent. Stay with them all the way to River Base.", "brief": "Stay with Mira to the runway and land", "threat": "—", "wow": "Iris"},
 {"region": "The Alps", "base": "Zermatt Valley Strip", "callsign": "ALP HAWK", "weather": "Storm gusts in the valley", "name": "Storm delivery", "story": "The captain brought a note from the keeper. Deliver a radio so the mountain crew can decode it.", "brief": "Brake over camp at 12–30 m to drop the radio", "threat": "—", "wow": "Iris"},
 {"region": "Arctic", "base": "North Harbour", "callsign": "ICE FALCON", "weather": "Snowstorm", "name": "The unknown pilot", "story": "A lost pilot circles the beacon. Make peaceful contact to learn where the keeper is.", "brief": "Get close and pulse boost twice without firing", "threat": "—", "wow": "Iris"},
 {"region": "Calm Sea", "base": "Carrier", "callsign": "ACE 1", "weather": "Sunset, clear", "name": "All aboard", "story": "The keeper is aboard your plane. Mira lights the deck. One gentle landing brings everyone home.", "brief": "Line up with the deck and brake below 20", "threat": "—", "wow": "Iris"}
];
export function levelDef(m,lang){return lang==='sv'?m.def:{...m.def,...LEVELS_EN[m.index]};}
export const RANKS_EN=['Cadet','Ensign','Lieutenant','Captain','Major','Colonel','Ace'];
 // back-compat name
export const RANKS=['Kadett','Fänrik','Löjtnant','Kapten','Major','Överste','Ess'];
export const rankFor=(completed,lang)=> (lang==='sv'?RANKS:RANKS_EN)[Math.min(RANKS.length-1,Math.floor(Math.max(0,completed||0)/2))];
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
  phase:'briefing',phaseT:0,landingT:0,grade:null,landed:false,gear:false,crashed:false,refuelT:0,escortFraction:0,objIndex:0,objT:0};
}
export function startMission(m){if(m&&m.phase==='briefing'){m.phase='takeoff';m.phaseT=0;}return m;}
export function missionBriefing(m,lang='en'){const d=levelDef(m,lang);return lang==='sv'
 ?'✈ NIVÅ '+m.level+' · '+d.callsign+' · '+d.region+': '+d.name+' — '+d.brief
 :'✈ LEVEL '+m.level+' · '+d.callsign+' · '+d.region+': '+d.name+' — '+d.brief;}
export function briefingLines(m,completed=0,lang='en'){
 const d=levelDef(m,lang),sv=lang==='sv';
 return [
  d.story,
  d.wow,
  (sv?'UPPDRAG: ':'MISSION: ')+d.name+' ('+d.region+')',
  (sv?'Anropssignal: ':'Callsign: ')+d.callsign+' · '+(sv?'Start: ':'Start: ')+d.base,
  (sv?'Väder: ':'Weather: ')+d.weather,
  (sv?'Hot: ':'Threat: ')+d.threat,
  (sv?'Mål: ':'Goal: ')+d.brief,
  (sv?'Avslut: ':'Finish: ')+(d.finish==='carrier'?(sv?'Landning på hangarfartyg':'Carrier landing'):d.finish==='refuel'?(sv?'Lufttankning':'Air refuelling'):(sv?'Landning':'Landing'))+' · '+(sv?'Belöning: ':'Reward: ')+'+'+d.points,
  (sv?'Rang: ':'Rank: ')+rankFor(completed,lang)+' ('+completed+(sv?' uppdrag klara) · Sparas automatiskt':' missions done) · Autosaved'),
 ];
}
export function debriefLines(m,completed=0,lang='en'){
 const d=levelDef(m,lang),sv=lang==='sv';
 const next=LEVELS[m.level];
 const nextName=next?(sv?next:{...next,...LEVELS_EN[m.level]}):null;
 return [
  ...(next?[]:[sv?'Alla från Iris är hemma.':'Everyone from Iris is home.']),
  (sv?'UPPDRAG KLART: ':'MISSION COMPLETE: ')+d.name+' +'+d.points,
  m.grade?((sv?'Landning ':'Landing ')+m.grade.grade+' — '+landingLabel(m.grade.grade,lang)+' (+'+m.grade.points+')'):(sv?'Lufttankning klar — snyggt kopplat!':'Refuelling done — smooth hookup!'),
  (sv?'Rang: ':'Rank: ')+rankFor(completed,lang)+' ('+completed+(sv?' uppdrag klara)':' missions done)'),
  nextName?((sv?'NÄSTA: Nivå ':'NEXT: Level ')+(m.level+1)+' · '+nextName.region+': '+nextName.name+'\n'+nextName.story):(sv?'Du har klarat alla 12 nivåer, Ess! 🏆':'You cleared all 12 levels, Ace! 🏆'),
 ];
}
export function landingLabel(grade,lang='en'){
 const en={S:'Perfect landing — carrier style!',A:'Soft and safe landing',B:'Good landing',C:'Hard landing, the plane holds',D:'Bumpy homecoming — practise more'};
 const sv={S:'Perfekt landning — som på hangarfartyg!',A:'Mjuk och säker landning',B:'Godkänd landning',C:'Hård landning, planet håller',D:'Bumpig hemkomst — öva mer'};
 return (lang==='sv'?sv:en)[grade]||'';
}
function finishObjective(m){m.done=true;m.phase=m.def.finish==='refuel'?'refuel':'landing';m.phaseT=0;m.landingT=0;return 'done';}
export function missionEvent(m,type){
 if(!m||m.done||m.phase!=='mission')return null;
 if(type==='bridge'||type==='clear')return null; // bonus only, never progression
 if(type==='ring'&&m.def.type!=='rings')return null; // rings count only when they ARE the mission
 if(m.def.bossInstant&&type==='bossDown'){m.progress=m.def.goal;return finishObjective(m);}
 if(type==='resolved'&&m.def.events.includes(type)){m.progress=m.def.goal;return finishObjective(m);}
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
 if(type==='escort'){
  if(!formation)return null;
  m.progress=Math.min(100,Math.floor(m.escortFraction*100));
  if(m.escortFraction>=1)return finishObjective(m);
  return null;
 }
 if(type==='low'){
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
 if(alt<12&&speed>31)return {crash:true,reason:'fast'};
 if(alt<12&&Math.abs(bank)>.78)return {crash:true,reason:'wobble'};
 if(alt<9&&climb<-.72)return {crash:true,reason:'steep'};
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
 const label=landingLabel(grade);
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
 if(!nearAirport){m.landingT=0;m.phaseT=0;return null;}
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
 if(m.def.events.includes('resolved'))return 'objective';
 if(m.def.events.includes('tanker'))return 'tanker';
 if(['photo','low','rings','escort','radar'].includes(missionType(m)))return 'objective';
 if(m.def.events.includes('hit')||m.def.events.includes('bossDown'))return 'enemies';
 return 'none';
}

// One objective at a time, always: icon + short imperative + progress.
// The HUD marker points at it; the player never has to guess the next step.
export function objectiveLabel(m,lang='en'){
 if(!m)return '';
 const d=levelDef(m,lang),sv=lang==='sv';
 if(m.phase==='briefing'||m.phase==='takeoff')return sv?'Följ markören':'Follow the marker';
 if(m.phase==='landing')return (d.finish==='carrier'?(sv?'🚢 Landa på hangarfartyget':'🚢 Land on the carrier'):(sv?'🛬 Landa på ':'🛬 Land at ')+d.base)+(sv?' — följ markören':' — follow the marker');
 if(m.phase==='refuel')return sv?'⛽ Lägg dig plant bakom tankern':'⛽ Settle level behind the tanker';
 if(m.phase==='debrief')return sv?'🎆 Uppdrag klart!':'🎆 Mission complete!';
 if(d.task){
  const pair={
   exam:[['Sväng vänster','Sväng höger','Räta upp'],['Bank left','Bank right','Level out']][sv?0:1][m.progress],
   duel:m.progress?(sv?'Skjut markroboten':'Shoot ground bot'):(sv?'Skjut luftdrönaren':'Shoot air drone'),
   guard:(sv?'Skydda basen ':'Protect base ')+m.progress+'/2',
   canyon:(sv?'Under 16 m · ':'Below 16 m · ')+m.progress+'%',
   orbit:(sv?'Halvvarv · 25–105 m · ':'Half orbit · 25–105 m · ')+m.progress+'%',
   drop:sv?'Bromsa vid lägret · 12–30 m':'Brake at camp · 12–30 m',
   turnback:(sv?'Nära planet · boost ':'Near plane · boost ')+m.progress+'/2',
   deck:sv?'Mot däcket · bromsa under 20':'Line up · brake below 20'
  };return pair[d.type];
 }
 if(d.events.includes('tanker'))return sv?'⛽ Flyg till tankflyget — följ markören':'⛽ Fly to the tanker — follow the marker';
 const type=missionType(m);
 if(type==='photo')return (sv?'📸 Fotografera mål ':'📸 Photograph target ')+Math.min(m.progress+1,d.goal)+'/'+d.goal+(sv?' — följ markören':' — follow the marker');
 if(type==='rings')return (sv?'⭕ Flyg genom ring ':'⭕ Fly through ring ')+Math.min(m.progress+1,d.goal)+'/'+d.goal+(sv?' — följ markören':' — follow the marker');
 if(type==='low')return (sv?'🌊 Lågt under radarn ':'🌊 Low under the radar ')+Math.floor(m.objT||0)+'/'+d.goal+(sv?' s — under 22 m':' s — under 22 m');
 if(type==='escort')return (sv?'Följ Mira ':'Stay with Mira ')+m.progress+'%';
 if(type==='radar')return sv?'📡 Smyg till punkten — undvik de röda kupolerna':'📡 Slip to the point — avoid the red domes';
 return (sv?'🎯 Skjut ner målet ':'🎯 Shoot down target ')+Math.min(m.progress+1,d.goal)+'/'+d.goal+(sv?' — följ markören':' — follow the marker');
}
export function missionLabel(m,lang='en'){
 if(!m)return '';
 const d=levelDef(m,lang),sv=lang==='sv';
 if(m.phase==='briefing')return (sv?'📋 Briefing · Nivå ':'📋 Briefing · Level ')+m.level;
 if(m.phase==='takeoff')return (sv?'🛫 Start · ':'🛫 Takeoff · ')+d.base;
 if(m.phase==='landing')return (sv?'🛬 Landa på ':'🛬 Land at ')+d.base+(sv?' — följ markören':' — follow the marker')+(m.gear?(sv?' · hjul ute':' · gear down'):'');
 if(m.phase==='refuel')return sv?'⛽ Lufttankning: flyg plant och stadigt':'⛽ Refuelling: fly level and steady';
 if(m.phase==='debrief')return '✈ '+d.name+' ✓'+(m.grade?(sv?' landning ':' landing ')+m.grade.grade:'');
 if(m.done)return '✈ '+d.name+' ✓ +'+d.points;
 const dist=d.distance?' + '+d.distance+' m':'';
 return (sv?'✈ Nivå ':'✈ Level ')+m.level+' · '+d.name+' '+Math.min(m.progress,d.goal)+'/'+d.goal+dist;
}
