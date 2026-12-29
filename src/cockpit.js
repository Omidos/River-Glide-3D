import {local} from "@@flight.js@@";
import {loadLang} from "@@i18n.js@@";
const EN={'Styrning':'Controls','Kamera':'Camera','HUD & ljud':'HUD & sound','Grafik':'Graphics','Miljö':'Environment','Bildfilter':'Image filter','Styrspakens känslighet':'Stick sensitivity','Omvänd höjdled':'Invert pitch','Vibrationer':'Vibration','Kameraavstånd':'Camera distance','Synfält':'Field of view','Kameralutning':'Camera tilt','Flyginstrument':'Flight instruments','Ljusstyrka':'Brightness','Radarräckvidd':'Radar range','Visa FPS':'Show FPS','Ljudvolym':'Volume','Grafiknivå, max':'Graphics level, max','Renderingsskala':'Render scale','Dynamiska skuggor':'Dynamic shadows','Vattenreflektioner':'Water reflections','Moln på låg höjd':'Low clouds','Molnens täthet':'Cloud density','Atmosfärisk dimma':'Atmospheric fog','Kontrast':'Contrast','Färgmättnad':'Saturation','Bas':'Base','Mellan':'Medium','Hög':'High','Ultra':'Ultra','Max':'Max','Automatisk':'Automatic'};
const L=x=>loadLang(localStorage)==='sv'?x:(EN[x]||x);
const groups={
 'Styrning':[['stick','Styrspakens känslighet',100,40,160,'%'],['invert','Omvänd höjdled',false],['vibrate','Vibrationer',true]],
 'Kamera':[['zoom','Kameraavstånd',100,90,145,'%'],['fov','Synfält',62,55,85,'°'],['tilt','Kameralutning',100,0,150,'%'],['slow','Slow motion',true]],
 'HUD & ljud':[['display','Flyginstrument',true],['opacity','Ljusstyrka',95,30,100,'%'],['radar','Radar',true],['range','Radarräckvidd',160,60,300,' m',10],['fps','Visa FPS',false],['volume','Ljudvolym',85,0,100,'%']],
 'Grafik':[['tier','Grafiknivå, max',5,['Bas','Mellan','Hög','Ultra','Max','Automatisk']],['scale','Renderingsskala',100,55,100,'%'],['shadow','Dynamiska skuggor',true],['mirror','Vattenreflektioner',true]],
 'Miljö':[['cloud','Moln på låg höjd',true],['cover','Molnens täthet',85,0,100,'%'],['mist','Atmosfärisk dimma',100,40,160,'%']],
 'Bildfilter':[['post','Bildfilter',true],['contrast','Kontrast',105,75,135,'%'],['sat','Färgmättnad',108,40,155,'%'],['light','Ljusstyrka',100,70,130,'%']]
};
export function settings(raw={}){
 const out={};
 for(const [k,,d,min,max] of Object.values(groups).flat()){
  const x=raw?.[k];
  out[k]=typeof d==='boolean'?(typeof x==='boolean'?x:d):
    Number.isInteger(x)&&x>=(Array.isArray(min)?0:min)&&x<=(Array.isArray(min)?min.length-1:max)?x:d;
 }
 return out;
}
let saved;
try{saved=JSON.parse(localStorage.getItem('rg-instruments'))}catch{}
export const cfg=settings(saved);
export function setup(cpu,apply,stats){
 const menu=document.querySelector('#config'),nav=menu.querySelector('nav'),panel=menu.querySelector('section');
 function tab(name){
  for(const item of nav.children)item.setAttribute('aria-pressed',item.textContent===L(name));
  panel.replaceChildren();
  const heading=document.createElement('h2');heading.textContent=L(name);panel.append(heading);
  for(const [key,title,d,min,max,unit,step=1] of groups[name]){
   if(cpu&&['shadow','mirror','mist'].includes(key))continue;
   const line=document.createElement('label'),out=document.createElement('output'),select=Array.isArray(min);
   const el=document.createElement(select?'select':'input');el.id='pref-'+key;
   line.textContent=L(title);line.append(el,out);panel.append(line);
   if(select)min.forEach((v,i)=>el.add(new Option(L(v),i)));
   else if(typeof d==='boolean'){el.type='checkbox';el.checked=cfg[key]}
   else{el.type='range';Object.assign(el,{min,max,step})}
   el.value=cfg[key];
   function refresh(){
    if(el.type==='range')out.textContent=cfg[key]+unit;
    for(const input of panel.querySelectorAll('input')){
     const id=input.id.slice(5);
     input.disabled=(['contrast','sat','light'].includes(id)&&!cfg.post)||(id==='range'&&!cfg.radar)||(id==='cover'&&!cfg.cloud);
    }
   }
   refresh();
   el.oninput=()=>{
    cfg[key]=el.type==='checkbox'?el.checked:Number(el.value);
    refresh();apply(key);try{localStorage.setItem('rg-instruments',JSON.stringify(cfg))}catch{}
   };
  }
 }
 for(const name of Object.keys(groups)){
  const b=document.createElement('button');b.textContent=L(name);b.onclick=()=>tab(name);nav.append(b);
 }
 tab('Grafik');
 document.querySelector('#tune').onclick=()=>{menu.querySelector('small').textContent=stats();menu.showModal()};
 menu.querySelector('#back').onclick=()=>menu.close();
}
export function instruments(c,g,W,H,fps,objective=null,mission=null){
 const s=Math.min(W,H),x=W/2,y=H*.49,ink='#a6ffad';
 c.save();c.shadowColor='#002b15';c.shadowBlur=3;c.fillStyle=c.strokeStyle=ink;c.lineWidth=1.5;
 c.font='bold 14px monospace';c.textAlign='center';
 if(cfg.fps&&fps)c.fillText(fps+' FPS',x,24);
 if(!g.free||!cfg.display||g.crashTime){c.restore();return}
 c.globalAlpha=cfg.opacity/100;
 function line(a,b,u,v){c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.stroke()}
 function circle(a,b,r){c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.stroke()}
 circle(x,y,7);line(x-26,y,x-7,y);line(x+7,y,x+26,y);line(x,y-18,x,y-7);
 // Radar längst upp till vänster, SPD/ALT små och diskreta under den.
 if(cfg.radar){
  const r=Math.max(44,Math.min(72,s*.085)),cx=14+r,cy=14+r,range=cfg.range||160;
  c.save();
  c.fillStyle='rgba(2,24,17,.55)';c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();
  c.strokeStyle='rgba(166,255,173,.75)';c.lineWidth=1.4;circle(cx,cy,r);
  c.strokeStyle='rgba(166,255,173,.28)';circle(cx,cy,r*.66);circle(cx,cy,r*.33);
  line(cx-r,cy,cx+r,cy);line(cx,cy-r,cx,cy+r);
  // Roterande svep
  const sweep=(g.elapsed||0)*1.9%(Math.PI*2);
  const grad=c.createConicGradient?c.createConicGradient(sweep,cx,cy):null;
  if(grad){grad.addColorStop(0,'rgba(166,255,173,.30)');grad.addColorStop(.14,'rgba(166,255,173,0)');grad.addColorStop(1,'rgba(166,255,173,0)');c.fillStyle=grad;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();}
  c.strokeStyle='rgba(200,255,205,.9)';line(cx,cy,cx+Math.sin(sweep)*r,cy-Math.cos(sweep)*r);
  // Blips: fiender amber, boss röd, målet grön diamant. Portar/broar: aldrig.
  const drawArrow=(ang,color)=>{
   c.save();c.translate(cx+Math.sin(ang)*(r-6),cy-Math.cos(ang)*(r-6));c.rotate(ang);
   c.fillStyle=color;c.shadowBlur=6;c.shadowColor=color;
   c.beginPath();c.moveTo(0,-5.5);c.lineTo(4.5,3.5);c.lineTo(0,1.5);c.lineTo(-4.5,3.5);c.closePath();c.fill();
   c.restore();
  };
  const plot=(wx,wz,color,size,diamond,pinEdge=false)=>{
   const [u,f]=local(g,wx,wz),d=Math.hypot(u,f);
   if(d>range){if(pinEdge)drawArrow(Math.atan2(u,f),color);return;}
   const px=cx+u/range*r,py=cy-f/range*r;
   c.fillStyle=color;c.shadowBlur=5;c.shadowColor=color;
   if(diamond){c.beginPath();c.moveTo(px,py-size);c.lineTo(px+size,py);c.lineTo(px,py+size);c.lineTo(px-size,py);c.closePath();c.fill();}
   else{c.beginPath();c.arc(px,py,size,0,Math.PI*2);c.fill();}
   c.shadowBlur=3;
  };
  // Radar guidance: enemies + the one objective only. Gates/bridges are
  // bonus and never get a blip or arrow (Omid 2026-12-28).
  const inMission=!!(mission&&mission.phase==='mission');
  const wantsFuel=inMission&&mission.def?.events?.includes('fuel');
  let nearestObj=null,nearestDist=Infinity;
  for(const o of g.objects||[]){
   if(o.dead||o.passed)continue;
   if(o.type==='fuel'){
    if(!wantsFuel)continue;
    const pulse=4.2+Math.sin((g.elapsed||0)*6)*.8;
    plot(o.x,o.d,'#5dffcf',pulse,true,false);
    if(wantsFuel){const dist=Math.hypot(o.x-g.x,o.d-g.z);if(dist<nearestDist){nearestDist=dist;nearestObj={x:o.x,z:o.d,color:'#5dffcf'};}}
   }else if(o.type==='bridge'){
    continue; // bonus only: no radar blip, no arrow
   }else{
    plot(o.x,o.d,o.type==='boss'?'#ff5f4a':'#ffb35c',o.type==='boss'?4.4:2.8,false,o.type==='boss');
   }
  }
  if(nearestObj)plot(nearestObj.x,nearestObj.z,nearestObj.color,4.8,true,true);
  if(objective)plot(objective.x,objective.z,objective.color||'#7dff9a',5,true,true);
  // Eget plan i mitten
  c.fillStyle='#eaffea';c.beginPath();c.moveTo(cx,cy-6);c.lineTo(cx+4.5,cy+5);c.lineTo(cx,cy+2.4);c.lineTo(cx-4.5,cy+5);c.closePath();c.fill();
  c.restore();
  // SPD / ALT under radarn
  c.save();c.textAlign='left';c.font='bold 12px monospace';c.fillStyle='rgba(214,255,220,.92)';
  c.fillText('SPD '+String(Math.round((g.speed||0)*3.6)).padStart(3,'0')+' km/h',16,cy+r+18);
  c.fillText('ALT '+String(Math.max(0,Math.round(g.alt||0))).padStart(3,'0')+' m',16,cy+r+34);
  c.restore();
 }
 c.restore()
}
