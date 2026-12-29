// English first (Omid 2026-12-29): new players meet English, Swedish is a
// setting. Default 'en' unless the player chose otherwise; choice persists.
export const LANG_KEY='river-glide-lang';
export function loadLang(storage){
 try{const v=storage?.getItem(LANG_KEY);if(v==='en'||v==='sv')return v;}catch{}
 return 'en';
}
export function storeLang(storage,lang){
 try{storage?.setItem(LANG_KEY,lang==='sv'?'sv':'en');}catch{}
 return lang==='sv'?'sv':'en';
}
const S={
 score:['SCORE','POÄNG'],best:['BEST','REKORD'],fuel:['FUEL','BRÄNSLE'],lives:['LIVES','LIV'],
 speed:['SPEED','FART'],flown:['FLOWN','FLUGET'],ready:['Ready','Redo'],brakeHint:['Brake · hold Shift','Broms · håll Shift'],
 subtitle:['Follow the river — or choose your own course.','Följ floden eller välj din egen kurs.'],
 loading:['Loading…','Laddar spelet…'],restart:['↺ Restart','↺ Börja om'],settings:['⚙ Settings','⚙ Inställningar'],
 restartTitle:['Restart the campaign from level 1','Börja om kampanjen från nivå 1'],
 newFlight:['New flight','Ny flygning'],tempo:['Tempo','Tempo'],calm:['Calm','Lugnt'],normal:['Normal','Normalt'],fast:['Fast','Snabbt'],
 startLevel:['Start level','Startnivå'],mode:['Mode','Flygläge'],modeOpen:['Fly & shoot','Flyg och skjut'],modePeace:['Free flight','Fri flygning'],modeRiver:['River course','Flodbanan'],
 coop:['Co-op','Samarbete'],vs:['Duel · first to 5','Duell · först till 5'],
 steer:['Steer','Styr'],height:['Height','Höjd'],speedAxis:['Speed','Fart'],brake:['Brake','Broms'],boost:['Afterburner','Efterbrännare'],rocket:['Rocket','Raket'],pause:['Pause','Paus'],
 rotate:['Rotate your phone','Vrid telefonen'],rotateSub:['River Glide flies in landscape · tap for fullscreen','River Glide flygs i liggande läge · tryck för helskärm'],
 back:['Back','Tillbaka'],distance:['DISTANCE','STRÄCKA'],sector:['SECTOR','SEKTOR'],
 tapToFly:['TAP TO FLY','TRYCK FÖR ATT FLYGA'],level:['Level','Nivå'],
 start:['▶ START — LEVEL 1','▶ STARTA — NIVÅ 1'],cont:['▶ CONTINUE — LEVEL ','▶ FORTSÄTT — NIVÅ '],
 startFlight:['Start flight','Starta flygning'],paused:['Paused','Paus'],pausedSub:['Flight paused. Continue where you left off.','Flygningen är pausad. Fortsätt där du slutade.'],
 continueBtn:['▶ Continue','▶ Fortsätt'],missionDone:['🎆 Mission complete!','🎆 Uppdrag klart!'],
 replay:['🏆 Replay from level 1','🏆 Spela om från nivå 1'],briefingBtn:['📋 Briefing: level ','📋 Briefing: nivå '],
 crash:['💥 Crash','💥 Krasch'],crashSub:['You restart the same level: level ','Du börjar om på samma nivå: nivå '],
 retry:['Try again — level ','Försök igen — nivå '],points:['points','poäng'],sharedScore:['Shared score · ','Gemensam poäng · '],
 startFrom:['🛫 Takeoff from ','🛫 Start från '],bonus:['✦ Bonus +','✦ Bonus +'],fuelUp:['Fuel +35%','Bränsle påfyllt +35%'],
 bossDown:['Boss down +1200','Boss nedskjuten +1200'],bossEscape:['The plane got away','Flygplanet kom undan'],
 nextTarget:[' — next target on the marker 🎯',' — nästa mål på markören 🎯'],landNow:['🛬 Land at ','🛬 Landa på '],
 missionComplete:['🎆 MISSION COMPLETE: ','🎆 UPPDRAG KLART: '],crashBang:[' — crash!',' — krasch!'],
 webglFail:['3D could not start','3D kunde inte starta'],webglSub:['WebGL is required. Try an updated browser with hardware acceleration on.','WebGL krävs för spelet. Testa en uppdaterad webbläsare med maskinvaruacceleration aktiverad.'],
 reload:['Reload','Ladda om'],erase:['⚠ Erase progress? Tap again','⚠ Radera framsteg? Tryck igen'],
 langName:['Language','Språk'],soundOn:['Sound on','Ljud på'],soundOff:['Mute','Stäng av ljud'],fullscreen:['Fullscreen','Helskärm'],
 firstDrone:['🎯 Drone ahead — hold fire!','🎯 Drönare framför — håll inne elden!'],
 firstKill:['💥 First kill! +150','💥 Första träffen! +150'],
};
export function t(lang,key){const e=S[key];return e?e[lang==='sv'?1:0]:key;}
export const STRINGS=S;
