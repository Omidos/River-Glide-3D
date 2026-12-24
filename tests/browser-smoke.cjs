const {chromium}=require('playwright');const {pathToFileURL}=require('url');const path=require('path');
(async()=>{let browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const file=path.resolve(process.argv[2]||'index.html'),label=process.argv[3]||'test';let report=[];
for(const mobile of [false,true]){
 let page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:700},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
 let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(pathToFileURL(file).href);await page.locator('#start').waitFor();
 await page.waitForFunction(()=>document.querySelector('#start').textContent.includes('Starta flygning'),undefined,{timeout:60000});
 let options=await page.locator('#route option').evaluateAll(o=>o.map(x=>({value:x.value,text:x.textContent})));
 for(const route of [options.find(o=>o.value==='river')?.value,options.find(o=>o.value==='open')?.value,options.find(o=>o.value==='peace')?.value].filter(Boolean)){
  await page.selectOption('#route',route);await page.locator('#start').click();await page.waitForTimeout(5000);
  let initial=await page.locator('#distance').textContent();
  if(!mobile){await page.keyboard.down('ArrowLeft');await page.keyboard.down('Space');await page.waitForTimeout(700);await page.keyboard.up('ArrowLeft');await page.keyboard.up('Space');}
  else {let b=page.locator('[data-key]').first();if(await b.isVisible())await b.tap()}
  await page.waitForTimeout(1800);let distance=await page.locator('#distance').textContent(),zone=await page.locator('#zone').textContent();
  await page.screenshot({path:'docs/'+label+'-'+(mobile?'mobile':'desktop')+'-'+route+'.png'});
  await page.locator('#pause').click();await page.locator('#newFlight').click();
  report.push({mobile,route,initial,distance,zone,errors:[...errors]});
 }
 await page.close();
}
console.log(JSON.stringify(report,null,2));await browser.close();if(report.some(x=>x.errors.length||+x.distance<=+x.initial))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
