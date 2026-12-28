// Original campaign: each environment has its own terrain, lighting, enemy palette and boss.
export const LEVEL_DISTANCE=2000;
export const CAMPAIGN=[
 {name:'Floddalen',weather:'Dag',boss:'Kopparhöken',bossColor:0xb25739,accent:0xffc46a,ground:[0xc2b387,0x699447,0x426e35,0x779060],relief:1.55,trees:.85,weatherWeights:[1,0,0],theme:[0,0,0],notes:[48,55,60,62,55,60,67,62],enemy:'boat'},
 {name:'Stilla havet',weather:'Solnedgång',boss:'Solstrålen',bossColor:0xd08b4d,accent:0xffd57a,ground:[0xe2c697,0x7d9c52,0x527b45,0x88895d],relief:.62,trees:.65,weatherWeights:[1,0,0],theme:[1,0,0],notes:[45,52,57,60,64,60,57,52],enemy:'boat'},
 {name:'Nattattack',weather:'Natt',boss:'Nattugglan',bossColor:0x394977,accent:0x8dd5ff,ground:[0x82919c,0x597965,0x3e5855,0x577780],relief:1.15,trees:.35,weatherWeights:[0,1,0],theme:[0,0,0],notes:[45,48,52,55,52,48,43,48],enemy:'drone'},
 {name:'Alperna',weather:'Gyllene timme',boss:'Åskvingen',bossColor:0x664a85,accent:0xc2a1ff,ground:[0x9aa48e,0x4e7050,0x33503e,0x707c74],relief:1.95,trees:.52,weatherWeights:[1,0,0],theme:[.38,0,0],notes:[43,43,50,53,51,50,46,50],enemy:'drone'},
 {name:'Arktis',weather:'Snö',boss:'Isfalken',bossColor:0xbcd8e4,accent:0x74f4df,ground:[0xb6d9dc,0xdbe7e8,0x7d9ead,0xeaf0ed],relief:2.05,trees:.10,weatherWeights:[.62,.38,0],theme:[0,1,0],notes:[48,55,62,67,64,62,55,60],enemy:'drone'},
 {name:'Öknen',weather:'Sandstorm',boss:'Sandvargen',bossColor:0xb0773e,accent:0xffbf6a,ground:[0xe8c69a,0xb88a51,0xa36b3b,0xc58b59],relief:2.15,trees:0,weatherWeights:[.86,0,.14],theme:[0,0,1],notes:[48,49,55,56,60,56,55,49],enemy:'boat'}
];
export const levelAt=d=>Math.max(1,Math.floor(Math.max(0,d)/LEVEL_DISTANCE)+1);
export const stageAt=d=>(levelAt(d)-1)%CAMPAIGN.length;
export const missionAt=d=>CAMPAIGN[stageAt(d)];
export const weatherName=d=>missionAt(d).weather;
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function blends(d){
 const level=levelAt(d),index=stageAt(d),within=Math.max(0,d)%LEVEL_DISTANCE;
 const mix=new Array(CAMPAIGN.length).fill(0);mix[index]=1;
 if(level>1&&within<150){const t=.5*(1-ease(within/150));mix[index]-=t;mix[(index+5)%6]=t;}
 else if(within>LEVEL_DISTANCE-150){const t=.5*ease((within-LEVEL_DISTANCE+150)/150);mix[index]-=t;mix[(index+1)%6]=t;}
 return mix;
}
export function weatherAt(d,immediate=false){
 const level=levelAt(d),index=stageAt(d),mix=immediate?CAMPAIGN.map((_,i)=>+(i===index)):blends(d),sum=(key,i)=>mix.reduce((v,w,j)=>v+w*CAMPAIGN[j][key][i],0);
 return {level,day:sum('weatherWeights',0),night:sum('weatherWeights',1),rain:sum('weatherWeights',2),dusk:sum('theme',0),snow:sum('theme',1),dust:sum('theme',2),name:weatherName(d),mission:missionAt(d).name,progress:Math.max(0,d)%LEVEL_DISTANCE/LEVEL_DISTANCE};
}
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v)};
function noise(x,z,seed){const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j),h=(a,b)=>hash(a*17.71+b*31.19+seed*3.13);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
export function landHeight(d,offset,side,seed=1){
 if(offset<=0)return .08;
 if(offset<=2)return .08+offset*.13;
 const profile=blends(d),r=profile.reduce((a,b,i)=>a+b*CAMPAIGN[i].relief,0),s=offset-2,z=d+seed*7, x=side*offset+side*47;
 const hill=Math.min(s,85),rise=ease(s/22);
 const mountain=noise(x*.034,z*.019,seed)*.66+noise(x*.075,z*.049,seed+21)*.24+noise(x*.15,z*.12,seed+41)*.10;
 const ridge=Math.max(0,1-Math.abs(2*mountain-1))*mountain;
 const base=.34+rise*r*(hill*.12+Math.pow(mountain,1.9)*Math.min(hill,70)*.56+ridge*2.0)+noise(x*.21,z*.15,seed)*.58*rise;
 // Distinct bank geometry instead of a common height map with color swaps.
 const coast=.34+rise*(.8+hill*.036+Math.pow(mountain,3)*Math.min(hill,60)*.40),city=.34+ease(s/7)*(1.2+mountain*2.4),fjord=.34+ease(s/13)*(9+mountain*mountain*hill*.82)+ridge*7*rise,
 ice=.34+ease(s/12)*(5+Math.pow(mountain,1.4)*hill*.60),mesa=.34+ease(s/14)*(5+Math.floor(mountain*5)*2.5)+ease((s-20)/25)*Math.pow(mountain,1.6)*hill*.41;
 return profile[0]*base+profile[1]*coast+profile[2]*city+profile[3]*fjord+profile[4]*ice+profile[5]*mesa;
}
export function groundColor(d,off,side,seed=1){
 const mix=blends(d),y=landHeight(d,off,side,seed);
 const index=off<2?0:off<12?1:off<42?2:3;
 const dark=.77+.23*noise(off*.16*side,d*.15,seed)+.16*noise(off*.04*side,d*.06,seed+5);
 const rgb=[0,0,0];for(let i=0;i<6;i++)for(let c=0;c<3;c++){const a=CAMPAIGN[i].ground[index],b=CAMPAIGN[i].ground[3],rock=index===0?0:Math.min(.6,Math.max(0,(y-6)/28));rgb[c]+=mix[i]*(((a>>((2-c)*8))&255)*(1-rock)+((b>>((2-c)*8))&255)*rock);}
 return '#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*dark))).toString(16).padStart(2,'0')).join('');
}
export const treeDensity=d=>blends(d).reduce((s,w,i)=>s+w*CAMPAIGN[i].trees,0);
export const bossAt=d=>({name:missionAt(d).boss,index:stageAt(d),color:missionAt(d).bossColor,accent:missionAt(d).accent});
