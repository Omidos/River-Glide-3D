// Arcade-only game state: a rechargeable speed bonus and a second fire button.
// Independent of any real aircraft or weapon specifications.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export const arcadeState=()=>({boostCharge:100,boostVisual:0,boostLocked:false,boostActive:false,rocketCooldown:0});
export function arcadeControls(g,dt,k={}){
 if(g.boostCharge===undefined)Object.assign(g,arcadeState());
 g.rocketCooldown=Math.max(0,g.rocketCooldown-dt);
 if(!k.boost)g.boostLocked=false;
 const active=!!k.boost&&!g.boostLocked&&!g.crashTime&&!g.over&&g.boostCharge>0;
 g.boostCharge=clamp(g.boostCharge+(active?-28:18)*dt,0,100);
 if(g.boostCharge===0){g.boostLocked=true;}
 g.boostActive=active&&g.boostCharge>0;
 g.boostVisual+=(Number(g.boostActive)-g.boostVisual)*Math.min(1,dt*9);
 const rocket=!!k.rocket&&g.rocketCooldown<=0&&!g.crashTime&&!g.over;
 if(rocket)g.rocketCooldown=1.35;
 return {speed:1+.62*g.boostVisual,rocket};
}
