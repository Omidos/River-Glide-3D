"""Build the Brightwater campaign as one self-contained playable HTML file.
The Canyon terrain and water modules are the original approved preview sources.
Three.js and aircraft/boat models come from the parent game's existing assets.
"""
from pathlib import Path
import base64, json
R=Path(__file__).resolve().parent
P=R.parent
mods={}
for name in ['three.core.min.js','three.module.min.js']:
    mods['vendor/'+name]=(P/'src/vendor'/name).read_text().replace('@@vendor/three.core.min.js@@','./three.core.min.js')
for name in ['blender-assets.js','landscape.js','water-bridges.js','main.js']:
    mods[name]=(R/'src'/name).read_text()
enc=lambda x:json.dumps(x,ensure_ascii=True).replace('</','<\\/')
asset=lambda name:enc(base64.b64encode((P/'assets/models'/name).read_bytes()).decode())
script='''<script>
(async()=>{
const modules='''+enc(mods)+''';const urls={};
window.CANYON_AIRCRAFT='''+asset('aircraft.glb')+''';
window.BRIGHTWATER_BOAT='''+asset('boat.glb')+''';
window.BRIGHTWATER_ENGINE='''+enc('data:audio/wav;base64,'+base64.b64encode((P/'assets/sounds/jet-loop.wav').read_bytes()).decode())+''';
for(const [name,source] of Object.entries(modules)){const code=source.replace(/(['"])(\\.\\/[^'"\\n]+\\.js)\\1/g,(match,quote,path)=>{let dep=path.slice(2);if(name.startsWith("vendor/"))dep="vendor/"+dep;if(!urls[dep])throw Error("Missing module "+dep);return quote+urls[dep]+quote;});urls[name]=URL.createObjectURL(new Blob([code],{type:"text/javascript"}));}
await import(urls["main.js"]);
})().catch(err=>{document.querySelector("#status").textContent=err.message;console.error(err);});
</script>'''
(R/'index.html').write_text((R/'template.html').read_text().replace('<!-- CAMPAIGN_BUNDLE -->',script))
