const {chromium}=require('playwright'), path=require('path'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_MODULE?await require(process.env.CHROME_MODULE).executablePath():process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,160)));
const start=Date.now();
await page.goto('file://'+path.resolve(process.argv[2]||'index.html')+'?lang=sv&quality=0');
await page.locator('#tapFly').waitFor();
console.log('ready ms',Date.now()-start,await page.locator('#irisIntro').innerText());
await page.locator('#tapFly').tap();
await page.waitForFunction(()=>document.getElementById('game').classList.contains('playing'));
console.log('play ms from open',Date.now()-start,await page.locator('#zone').innerText());
await page.locator('#pause').tap();
console.log('pause',await page.locator('#headline').innerText());
await page.locator('#start').tap();
console.log('resumed',await page.locator('#overlay').isHidden());
}finally{await browser.close()}
})()
