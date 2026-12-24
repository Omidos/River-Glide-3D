export const tiers=['Bas','Mellan','Hög','Ultra','Max'];
export function resolution(q,w,h,dpr,cpu=false){
 const scale=cpu?[.50,.68,.85,1,1.25][q]:[.58,.78,1,1.35,1.6][q];
 const cap=(cpu?[.7,1,1.5,2,3]:[1.0,1.8,3.2,5.2,8])[q]*1e6;
 return Math.min(scale*Math.min(cpu?1:1.55,dpr),Math.sqrt(cap/Math.max(1,w*h)),4096/Math.max(1,w,h));
}
export class Governor{
 constructor(cpu=false,device={}){this.level=cpu?1:device.memory&&device.memory<=2?1:device.mobile||device.integrated||device.pixels>5e6||device.cores&&device.cores<=4?2:3;this.limit=4;this.fps=0;this.cool=0;this.drs=1;this.reset()}
 reset(){this.seconds=this.count=this.slow=this.good=this.bad=0}
 pressure(state){
  this.limit=({nominal:4,fair:3,serious:1,critical:0})[state]??4;
  if(this.limit<3)this.cool=24;
  this.level=Math.min(this.level,this.limit);this.reset()
 }
 sample(dt,gpuMs=0){
  if(!(dt>0)||dt>2)return false;
  this.seconds+=dt;this.count++;if(dt>.027)this.slow++;
  if(this.seconds<1)return false;
  this.fps=Math.round(this.count/this.seconds);
  this.cool=Math.max(0,this.cool-this.seconds);
  const stress=gpuMs>20||this.fps<48||this.slow/this.count>.14;
  // VIRVEL layer: continuous dynamic resolution inside the tier, adjusted
  // before any tier change so the image never jumps between quality modes.
  const drsTarget=stress?Math.max(.55,this.drs-.07):gpuMs<15&&this.fps>=57?Math.min(1.12,this.drs+.06):this.drs;
  this.drsChanged=Math.abs(drsTarget-this.drs)>.03;this.drs=drsTarget;
  this.bad=stress?this.bad+1:0;
  this.good=gpuMs<15&&this.fps>=57&&this.slow/this.count<.045?this.good+1:0;
  // DRS absorbs stress first (down to 55%); only sustained stress drops the
  // tier, so film/shadows/effects stay visible instead of switching off.
  if((this.fps<26||this.bad>=3)&&this.level>0){
   this.level=Math.max(0,this.level-(this.fps<20?2:1));this.cool=8;this.good=this.bad=0;this.drs=Math.max(this.drs,.8);
  }else if(this.good>=3&&!this.cool&&this.level<this.limit){
   this.level++;this.good=0;
  }
  this.seconds=this.count=this.slow=0;return true;
 }
}

// Query completed frames only. Never force a synchronous GPU readback.
export function gpuTimer(gl){
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 if(!ext)return null;
 let pending=null,active=false,frame=0;
 return {
  begin(){
   if(pending&&gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
    if(!gl.getParameter(ext.GPU_DISJOINT_EXT))this.ms=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6;
    gl.deleteQuery(pending);pending=null;
   }
   if(!pending&&++frame%12===0){
    pending=gl.createQuery();
    if(pending){gl.beginQuery(ext.TIME_ELAPSED_EXT,pending);active=true}
   }
  },
  end(){if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);active=false}}
 };
}
