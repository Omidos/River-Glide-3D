const {chromium}=require('playwright'), path=require('path'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_MODULE?await require(process.env.CHROME_MODULE).executablePath():process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const page=await browser.newPage({viewport:{width:720,height:405}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file://'+path.resolve(process.argv[2]||'index.html')+'?lang=sv&level=3&quality=0');
await page.waitForFunction(()=>document.querySelector('#levelName').innerText.includes('Hamnen'),null,{timeout:60000});
console.log('start',await page.locator('#levelName').textContent(),await page.locator('#zone').textContent());
await page.keyboard.down('Space');
for(let i=0;i<50;i++){
 await page.waitForTimeout(3000);
 const state=await page.locator('#levelName').textContent();console.log(state,errors);
 if(state.includes('Landa'))break;
}
await page.keyboard.up('Space');
assert.match(await page.locator('#levelName').textContent(),/Landa/);
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})()
