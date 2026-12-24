import {local} from "@@flight.js@@";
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
  for(const item of nav.children)item.setAttribute('aria-pressed',item.textContent===name);
  panel.replaceChildren();
  const heading=document.createElement('h2');heading.textContent=name;panel.append(heading);
  for(const [key,title,d,min,max,unit,step=1] of groups[name]){
   if(cpu&&['shadow','mirror','mist'].includes(key))continue;
   const line=document.createElement('label'),out=document.createElement('output'),select=Array.isArray(min);
   const el=document.createElement(select?'select':'input');el.id='pref-'+key;
   line.textContent=title;line.append(el,out);panel.append(line);
   if(select)min.forEach((v,i)=>el.add(new Option(v,i)));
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
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>tab(name);nav.append(b);
 }
 tab('Grafik');
 document.querySelector('#tune').onclick=()=>{menu.querySelector('small').textContent=stats();menu.showModal()};
 menu.querySelector('#back').onclick=()=>menu.close();
}
export function instruments(c,g,W,H,fps){
 const s=Math.min(W,H),x=W/2,y=H*.49,r=Math.min(95,s*.105),ink='#a6ffad';
 c.save();c.shadowColor='#002b15';c.shadowBlur=3;c.fillStyle=c.strokeStyle=ink;c.lineWidth=1.5;
 c.font='bold 14px monospace';c.textAlign='center';
 if(cfg.fps&&fps)c.fillText(fps+' FPS',x,24);
 if(!g.free||!cfg.display||g.crashTime){c.restore();return}
 c.globalAlpha=cfg.opacity/100;
 function line(a,b,u,v){c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.stroke()}
 function circle(a,b,r){c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.stroke()}
 circle(x,y,7);line(x-26,y,x-7,y);line(x+7,y,x+26,y);line(x,y-18,x,y-7);
 const gap=Math.min(W*.25,H*.34);
 for(const side of [-1,1]){
  const a=x+gap*side;
  c.save();c.translate(a,y);c.scale(-side,1);
  c.beginPath();c.moveTo(-35,-13);c.lineTo(23,-13);c.lineTo(36,0);c.lineTo(23,13);c.lineTo(-35,13);c.closePath();c.fillStyle='#002a1966';c.fill();c.stroke();c.restore();
  c.fillText(Math.round(side<0?g.speed*3.6:g.y),a,y+5);
  c.save();c.font='12px monospace';c.fillText(side<0?'KM/H':'ALT M',a,y-20);c.restore();
 }
 if(cfg.radar){
  const touch=matchMedia('(any-pointer:coarse)').matches;
  const R=touch?Math.min(r,50):r;
  c.translate(R+18,touch?R+68:H-R-20);
  c.fillStyle='#021e12aa';c.fillRect(-R,-R,2*R,2*R);c.strokeStyle='#89fd9f99';
  circle(0,0,R);circle(0,0,R*.5);line(-R,0,R,0);line(0,-R,0,R);line(0,0,-R*.7,-R*.7);line(0,0,R*.7,-R*.7);
  c.fillStyle=ink;c.fillText('▲',0,5);
  for(const o of g.objects){
   if(o.dead)continue;
   const [u,f]=local(g,o.x,o.d),k=R/cfg.range;
   if(Math.hypot(u,f)>cfg.range)continue;
   c.fillStyle=o.id===g.lock?'white':'#ffc060';c.fillRect(u*k-3,-f*k-3,6,6);
  }
 }
 c.restore()
}
