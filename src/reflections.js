import * as T from "@@vendor/three.module.min.js@@";
export function riverMirror(renderer,scene,camera,mat,sky,shadow){
 const mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(1,1);
 const look=new T.Vector3(),size=new T.Vector2();
 let last=-1,previous=-1;
 return function reflect(q,time){
  const u=mat.uniforms;
  u.uQuality.value=q;
  if(q<3){u.uReflection.value=0;if(previous>=3)target.setSize(1,1);previous=q;return}
  renderer.getDrawingBufferSize(size);
  const factor=Math.min(q===4?.58:.36,(q===4?1536:896)/Math.max(size.x,size.y));
  const width=Math.max(1,Math.floor(size.x*factor)),height=Math.max(1,Math.floor(size.y*factor));
  if(previous===q&&time>=last&&time-last<(q===4?1/60:1/30)&&target.width===width&&target.height===height)return;
  previous=q;last=time;target.setSize(width,height);
  mirror.copy(camera,false);camera.getWorldDirection(look);look.y*=-1;
  mirror.position.y*=-1;mirror.lookAt(look.add(mirror.position));mirror.updateMatrixWorld();
  u.uMirrorMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
  mat.visible=false;shadow.visible=false;sky.position.copy(mirror.position);
  renderer.shadowMap.autoUpdate=false;
  try{renderer.setRenderTarget(target);renderer.render(scene,mirror)}
  finally{renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=auto;mat.visible=true;shadow.visible=true;sky.position.copy(camera.position)}
  u.uMirror.value=target.texture;u.uReflection.value=1;
 }
}
