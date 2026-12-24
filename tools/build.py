"""Rebuild index.html from source. Textures/sprites/sounds load from assets/
by default so the file stays small and pushable; set RG_EMBED=1 for a fully
self-contained file. GLB models are ALWAYS embedded as data URIs: the sync
model() loader in src/blender-assets.js decodes base64, so a plain path makes
atob() throw and every Blender model (aircraft, hinged ailerons/elevators,
houses, pines) silently falls back to procedural shapes."""
import base64,json,mimetypes,os,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'src'
modules={str(p.relative_to(src)):p.read_text() for p in src.rglob('*.js')}
order=[];seen=set();visiting=set()
def visit(name):
 if name in seen:return
 if name in visiting:raise RuntimeError('Circular dependency: '+name)
 visiting.add(name)
 for dep in re.findall(r'@@([a-z0-9._/-]+)@@',modules[name],re.I):visit(dep)
 visiting.remove(name);seen.add(name);order.append(name)
for name in sorted(modules):visit(name)
assets={}
for p in sorted((ROOT/'assets').rglob('*')):
 if p.is_file() and p.suffix.lower() in ('.png','.webp','.jpg','.wav','.ogg','.glb'):
  kind=mimetypes.guess_type(p)[0] or ('model/gltf-binary' if p.suffix=='.glb' else 'application/octet-stream')
  rel=p.relative_to(ROOT/'assets').as_posix()
  assets['./'+rel]=f'data:{kind};base64,'+base64.b64encode(p.read_bytes()).decode() if os.environ.get('RG_EMBED') or p.suffix.lower()=='.glb' else 'assets/'+rel
encode=lambda o:json.dumps(o,ensure_ascii=True).replace('</','<\\/')
script='<script>\n(async()=>{\n globalThis.rgAssets='+encode(assets)+';\n const urls={};\n for(const [name,code] of Object.entries('+encode({n:modules[n] for n in order})+')){\n const source=code.replace(/@@([a-z0-9._/-]+)@@/gi,(_,key)=>{if(!urls[key])throw Error(key);return urls[key];});\n urls[name]=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));\n }\n globalThis.rgWorker=urls["grid-worker.js"];\n await import(urls["game.js"]);\n})().catch(err=>{document.getElementById("subtitle").textContent="Öppna filen i en modern webbläsare. "+err.message;console.error(err);});\n</script>'
(ROOT/'index.html').write_text((src/'template.html').read_text().replace('<!-- GAME_BUNDLE -->',script))
