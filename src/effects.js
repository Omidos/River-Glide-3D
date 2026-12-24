import {hash} from "@@engine.js@@";
export const effectsStyles={
 boat:{core:'#fff3b7',hot:'#ff9f3c',edge:'#e74d32',secondary:'#66dbea',n:44,radius:5.8,time:1.04,shape:'splash'},
 drone:{core:'#e5fbff',hot:'#49dbff',edge:'#765bff',secondary:'#b8a8ff',n:52,radius:5.3,time:.88,shape:'electric'},
 fighter:{core:'#ffffdf',hot:'#ffda66',edge:'#ff8031',secondary:'#ffefac',n:64,radius:6.5,time:.88,shape:'star'},
 bridge:{core:'#fff1d2',hot:'#ffb767',edge:'#a95728',secondary:'#9baab0',n:44,radius:6.1,time:1.12,shape:'debris'},
 boss:{core:'#fffdeb',hot:'#ffd450',edge:'#ff6744',secondary:'#d0edff',n:106,radius:11,time:1.48,shape:'boss'}
};
const bossPalettes=['#ffcf68','#ff994a','#76cbff','#c69bff','#5debc9','#ffb96a'];
export function effectStyle(kind){if(/^boss[0-5]$/.test(kind)){const i=Number(kind[4]);return {...effectsStyles.boss,hot:bossPalettes[i],secondary:bossPalettes[(i+2)%6],edge:i===2||i===3?'#8b64e8':i===4?'#6ce0ff':'#fb744a',radius:11+i*.5,n:106+i*7};}return effectsStyles[kind]||effectsStyles.fighter;}
export function particles(kind,seed=1){const style=effectStyle(kind);return Array.from({length:style.n},(_,i)=>{
 const a=hash(seed*19+i*21)*Math.PI*2,polar=(hash(seed*13+i*11)-.5)*2,ring=style.shape==='star'||style.shape==='electric';const v=(.45+hash(i*37+seed)*.72)*style.radius;
 return {x:Math.cos(a)*v,y:(ring?polar*.65:Math.abs(polar)*.85+.22)*v,z:Math.sin(a)*v,shade:hash(i+seed*3)>.77?style.secondary:hash(i*7+seed)>.48?style.hot:style.edge,life:.55+hash(i*8+seed)*.45};
});}
