// Reuse the checked-in web campaign, models, audio and terrain without any network.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dst=path.join(root,'native'), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'river-native-'));
try {
 for(const f of ['missions','dem-alps','biomes']){
  const s=fs.readFileSync(path.join(root,'src',f+'.js'),'utf8').replace(/@@([^@]+)\.js@@/g,'./$1.mjs');
  fs.writeFileSync(path.join(tmp,f+'.mjs'),s);
 }
 const {LEVELS}=await import(pathToFileURL(path.join(tmp,'missions.mjs')));
 const {REGIONS,REGION_SPACING,regionHeight}=await import(pathToFileURL(path.join(tmp,'biomes.mjs')));
 fs.mkdirSync(path.join(dst,'data'),{recursive:true});
 fs.cpSync(path.join(root,'assets','models'),path.join(dst,'assets','models'),{recursive:true});
 fs.cpSync(path.join(root,'assets','sounds'),path.join(dst,'assets','sounds'),{recursive:true});
 fs.copyFileSync(path.join(root,'assets','CREDITS.txt'),path.join(dst,'assets','CREDITS.txt'));
 fs.writeFileSync(path.join(dst,'data','campaign.json'),JSON.stringify({levels:LEVELS,regions:REGIONS}));
 const n=193,step=8,min=-512;
 for(let stage=0;stage<6;stage++){
  const out=Buffer.alloc(n*n*4);
  for(let z=0;z<n;z++)for(let x=0;x<n;x++)out.writeFloatLE(regionHeight(stage*REGION_SPACING+min+x*step,min+z*step),(z*n+x)*4);
  fs.writeFileSync(path.join(dst,'data','region'+stage+'.bin'),out);
 }
 console.log('Prepared 12 missions, 6 heightfields, original GLBs and effects');
} finally {fs.rmSync(tmp,{recursive:true,force:true});}
