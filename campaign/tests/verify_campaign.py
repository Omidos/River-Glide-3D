"""Deterministic headless gameplay regression test.
Run from anywhere with Python Playwright and a Chromium executable configured in
CHROMIUM_PATH (or the Playwright default browser). Creates only a temporary
instrumented HTML copy. No test hooks are shipped in the playable build.
"""
import json, os, tempfile, pathlib
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent
s=(R/'index.html').read_text();i=s.index('const modules=')+len('const modules=');m,end=json.JSONDecoder().raw_decode(s[i:]);j=m['main.js']
j=j.replace('requestAnimationFrame(frame);','if(!globalThis.__qaMode)requestAnimationFrame(frame);').replace('function tone(f=900,t=.045,volume=.05){','function tone(f=900,t=.045,volume=.05){if(globalThis.__qaMode)return;').replace('if(setup()){await loadAircraft();bind();','globalThis.__qaMode=true;let clock=0;\nif(setup()){await loadAircraft();bind();')
j+='''\nconst history=new Set();globalThis.__qa={boot:()=>{reset();last=0;},step:(n=1)=>{for(let k=0;k<n;k++){let d=nextGuidance(),dd=d[0]-dist;keys.clear();input.x=input.y=0;input.fast=input.slow=input.fire=false;if(flightState==='ground'){takeoff();}if(flightState==='air'){
if(dd*direction< -22&&turnTime===0)turn();input.x=clamp((d[1]-offset)*.14*direction,-1,1);input.y=clamp(((stage===1?5:stage===7?10:d[2])-y)*.18,-1,1);if(stage===1&&Math.abs(dd)<180||stage===7&&Math.abs(dd)<150){input.slow=true;}else if(stage===4||stage===5){input.fast=dd>55;input.slow=dd<32;}else if(stage===2||stage===3){input.fire=true;input.slow=Math.abs(dd)<45;input.fast=Math.abs(dd)>180;}else if(stage===6){signal();input.fast=dd>75;input.slow=dd<45;}else input.fast=Math.abs(dd)>145;
}clock+=.05;step(.05,clock);history.add(stage);if(finished||paused)break;}renderer.render(scene,camera);stats.frames++;stats.ready=true;stats.triangles=renderer.info.render.triangles;stats.drawCalls=renderer.info.render.calls;return {...stats,history:[...history],distance:nextGuidance()[0]-dist,progress:goal,turnTime,paused,finished};}};frame(performance.now());\n'''
m['main.js']=j;s=s[:i]+json.dumps(m,ensure_ascii=True).replace('</','<\\/')+s[i+end:]
with tempfile.TemporaryDirectory() as tmp:
    q=pathlib.Path(tmp)/'qa.html';q.write_text(s)
    with sync_playwright() as p:
        opts={'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}
        b=p.chromium.launch(**opts,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
        pg=b.new_page(viewport={'width':960,'height':540});errors=[];pg.on('pageerror',lambda e: errors.append(str(e)));pg.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
        pg.goto(q.as_uri()+'?quality=low');pg.wait_for_function('window.__qa && __canyon.ready',timeout=120000);pg.evaluate('__qa.boot()')
        samples=[]
        for _ in range(120):
            st=pg.evaluate('__qa.step(250)');samples.append({k:st[k] for k in ['stage','z','goal','held','flightState','direction','paused','finished','drawCalls','triangles']})
            if st['finished'] or st['paused'] or errors: break
        assert st['finished'],st
        assert st['history']==list(range(8)),st['history']
        assert st['assetUsed'] and not st['renderErrors'] and not errors,(st['renderErrors'],errors)
        print(json.dumps({'passed':True,'chapters':st['history'],'errors':errors,'samples':samples},indent=2));b.close()
