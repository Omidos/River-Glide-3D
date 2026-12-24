// F/A-18 Interceptor-inspired mission layer on Omid's campaign base:
// a briefing at takeoff, one clear objective at a time, bonus on completion.
// Pure logic fed by existing game events (hit/bridge/fuel/bossDown/clear),
// so both river and free-flight modes share it without engine changes.
export const MISSIONS=[
 {id:'intercept',name:'Intercept',brief:'Okända flygplan över floden. Skjut ner 3 mål!',goal:3,points:600,events:['hit','bossDown']},
 {id:'low',name:'Lågt över vattnet',brief:'Håll dig lågt: passera 2 broar/portar utan att krascha.',goal:2,points:500,events:['bridge','clear']},
 {id:'escort',name:'Eskort',brief:'Eskortera konvojen: flyg 800 m och ta bränsle på vägen.',goal:2,points:700,events:['fuel'],distance:800},
 {id:'city',name:'Stadsloppet',brief:'Lågt över staden: klara 3 portar/broar i rad.',goal:3,points:800,events:['bridge','clear']},
 {id:'boss',name:'Bossjakt',brief:'Fiendens ess är i luften. Sänk bossen eller 5 mål!',goal:5,points:1200,events:['hit'],bossInstant:true},
 {id:'home',name:'Hemkomst',brief:'Uppdraget klart — ta bränsle och flyg hem 600 m.',goal:2,points:600,events:['fuel'],distance:600},
];
export function createMission(level=1,startDistance=0){
 const index=((level-1)%MISSIONS.length+MISSIONS.length)%MISSIONS.length;
 return {index,def:MISSIONS[index],progress:0,startDistance,done:false,announced:false};
}
export function missionBriefing(m){return '✈ UPPDRAG: '+m.def.name+' — '+m.def.brief;}
// Feed one game event; returns 'done' once when the objective completes.
export function missionEvent(m,type){
 if(!m||m.done)return null;
 if(m.def.bossInstant&&type==='bossDown'){m.progress=m.def.goal;m.done=true;return 'done';}
 if(m.def.events.includes(type)){
  m.progress++;
  if(m.progress>=m.def.goal&&!m.def.distance){m.done=true;return 'done';}
 }
 return null;
}
// Distance-based part (escort/home): call with current game distance.
export function missionDistance(m,d){
 if(!m||m.done||!m.def.distance)return null;
 if(d-m.startDistance>=m.def.distance&&m.progress>=1){m.done=true;return 'done';}
 return null;
}
export function missionLabel(m){
 if(!m)return '';
 if(m.done)return '✈ '+m.def.name+' ✓ +'+m.def.points;
 const dist=m.def.distance?' + '+m.def.distance+' m':'';
 return '✈ '+m.def.name+' '+Math.min(m.progress,m.def.goal)+'/'+m.def.goal+dist;
}
