// Rendering-only art direction. No terrain heights, collision data or flight
// inputs are modified. Both renderers share the same world-space color palette.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a.map((c,i)=>c+(b[i]-c)*t);
const wave=(x,z)=>Math.sin(x*.071+Math.cos(z*.051)*1.7)*.5+Math.sin(z*.097-x*.036)*.32+Math.sin(x*.31+z*.22)*.18;
// World-space, continuous value noise: material coloration only. This is
// independent of tile size, flight state and terrain elevation.
function groundHash(x,z){
 const a=Math.imul(x,0x1f123bb5)^Math.imul(z,0x5f356495);
 return ((Math.imul(a^(a>>>16),0x45d9f3b)^(a>>>13))>>>0)/4294967295;
}
function groundNoise(x,z,scale){
 const px=x*scale,pz=z*scale,ix=Math.floor(px),iz=Math.floor(pz);
 let u=px-ix,v=pz-iz;u=u*u*(3-2*u);v=v*v*(3-2*v);
 const a=groundHash(ix,iz),b=groundHash(ix+1,iz),c=groundHash(ix,iz+1),d=groundHash(ix+1,iz+1);
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
export function forestCoverage(x,z){
 return smooth(-.65,.42,wave(x*.74,z*.74));
}
export function terrainRGB(x,z,h,slope=0,snow=0,dust=0,region=0){
 const broad=groundNoise(x,z,.065),fine=groundNoise(x,z,.225);
 const n=(broad-.5)*1.5+(fine-.5)*.75;
 const sand=mix([186,152,96],[232,204,146],.47+n*.25);
 const meadow=mix([46,75,38],[130,145,78],.53+n*.44);
 const pine=mix([25,51,35],[77,112,65],.48+n*.42);
 const rock=mix([65,72,76],[168,155,132],.5+n*.34);
 let rgb=mix(sand,meadow,smooth(.25,2.4,h));
 rgb=mix(rgb,pine,smooth(4,13,h)*(.45+.45*forestCoverage(x,z)));
 rgb=mix(rgb,rock,Math.max(smooth(16,35,h),smooth(.47,1.35,slope)*smooth(2,8,h)));
 rgb=mix(rgb,mix([151,173,179],[223,232,231],.55+n*.23),snow*smooth(-.2,.8,h));
 rgb=mix(rgb,mix([130,82,48],[206,158,98],.62+n*.32),dust);
 if(region===1){const beach=mix([205,187,134],[243,225,171],.5+n*.25),trop=mix([37,93,45],[104,146,69],.52+n*.27);rgb=mix(beach,trop,smooth(.4,2.4,h));rgb=mix(rgb,mix([74,74,60],[112,105,87],.5+n*.3),smooth(12,26,h));}
 if(region===2)rgb=mix([93,102,97],[126,134,119],.5+n*.22);
 if(region===3)rgb=mix(mix([48,84,58],[92,118,84],.5+n*.33),mix([72,80,84],[138,140,130],.5+n*.25),Math.max(smooth(8,26,h),smooth(.32,1.0,slope)*.85));
 if(region===4)rgb=mix(mix([156,195,205],[232,240,239],.6+n*.30),[90,128,145],smooth(.5,1.8,slope)*.63);
 if(region===5)rgb=mix(mix([186,128,65],[227,182,115],.55+n*.26),mix([127,76,45],[183,116,69],.5+n*.27),Math.max(smooth(10,28,h),smooth(.5,1.5,slope)*.88));
 // Alpine lesson (Ski the Alps): real mountains read through altitude +
 // slope, not texture. Rock strata bands on steep faces, a snowline that
 // only holds on gentler high ground, and valley-floor ambient occlusion.
 const strata=.5+.5*Math.sin(h*1.35+n*4.2);
 rgb=mix(rgb,rgb.map(v=>v*(.78+.30*strata)),smooth(.45,1.25,slope)*smooth(3,10,h)*.55);
 const snowline=smooth(19,32,h)*(1-smooth(.85,1.7,slope))*(region===5?.25:region===2?.35:1);
 rgb=mix(rgb,mix([196,216,232],[246,250,252],.45+n*.3),snowline*.92);
 // Wet sand near the waterline and soil variation under vegetation.
 const wet=1-smooth(.10,1.35,h);
 const green=1-smooth(13,29,h);
 const soil=smooth(.55,.79,(broad*.35+fine*.65))*green*smooth(.3,1.8,h)*(1-snow)*(1-dust)*(region===2?0:.45);
 if(soil>0){
   const tint=.45+n*.24;
   rgb[0]+=(94+45*tint-rgb[0])*soil;
   rgb[1]+=(80+36*tint-rgb[1])*soil;
   rgb[2]+=(54+22*tint-rgb[2])*soil;
 }
 rgb[0]*=1-wet*.19;rgb[1]*=1-wet*.13;rgb[2]*=1-wet*.07;
 const valleyAO=1-.16*(1-smooth(.2,3.2,h));
 rgb=rgb.map(v=>v*valleyAO);
 return rgb.map(v=>Math.max(0,Math.min(255,Math.round(v))));
}
export function terrainHex(...args){return '#'+terrainRGB(...args).map(v=>v.toString(16).padStart(2,'0')).join('')}
export function slopeLight(hA,hB,hC,hD,width,depth,yaw=0){
 const sx=((hB+hD)-(hA+hC))/(2*Math.max(.2,width)),sz=((hC+hD)-(hA+hB))/(2*Math.max(.2,depth));
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const lx=-.44*c+.70*s,lz=.44*s+.70*c;
 const light=(.76-sx*lx-sz*lz)/Math.hypot(sx,1,sz);
 return {slope:Math.hypot(sx,sz),light:Math.min(1.15,Math.max(.55,.66+light*.40))};
}
export function spriteAsset(name){return globalThis.rgAssets?.['./sprites/'+name+'.webp'];}
