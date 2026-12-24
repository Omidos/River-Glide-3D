// Rendering-only art direction. No terrain heights, collision data or flight
// inputs are modified. Both renderers share the same world-space color palette.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a.map((c,i)=>c+(b[i]-c)*t);
const wave=(x,z)=>Math.sin(x*.071+Math.cos(z*.051)*1.7)*.5+Math.sin(z*.097-x*.036)*.32+Math.sin(x*.31+z*.22)*.18;
export function forestCoverage(x,z){
 return smooth(-.65,.42,wave(x*.74,z*.74));
}
export function terrainRGB(x,z,h,slope=0,snow=0,dust=0){
 const n=wave(x,z);
 const sand=mix([175,153,111],[218,199,155],.47+n*.25);
 const meadow=mix([65,91,47],[119,142,76],.53+n*.36);
 const pine=mix([38,72,48],[76,108,66],.48+n*.36);
 const rock=mix([97,102,90],[146,142,123],.5+n*.26);
 let rgb=mix(sand,meadow,smooth(.25,2.4,h));
 rgb=mix(rgb,pine,smooth(4,13,h)*(.45+.45*forestCoverage(x,z)));
 rgb=mix(rgb,rock,Math.max(smooth(16,35,h),smooth(.47,1.35,slope)*smooth(2,8,h)));
 rgb=mix(rgb,mix([151,173,179],[223,232,231],.55+n*.23),snow*smooth(-.2,.8,h));
 rgb=mix(rgb,mix([130,82,48],[206,158,98],.62+n*.32),dust);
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
