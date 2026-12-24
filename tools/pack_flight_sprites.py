"""Common crop across all Blender pose renders; preserves wingtip alignment."""
from pathlib import Path
from PIL import Image,ImageFilter
root=Path(__file__).resolve().parents[1];tmp=Path('/tmp/rg-control-sprites');out=root/'assets'/'sprites'
for view in ('chase','top'):
 poses=['neutral','left','right','up','down'];images=[Image.open(tmp/f'aircraft-{view}-{p}.png').convert('RGBA') for p in poses]
 bounds=[im.getbbox() for im in images];x0=min(b[0] for b in bounds)-3;y0=min(b[1] for b in bounds)-3;x1=max(b[2] for b in bounds)+3;y1=max(b[3] for b in bounds)+3
 for pose,im in zip(poses,images):
  # Light noise reduction on rendered RGB only; preserve rendered alpha.
  im=im.crop((x0,y0,x1,y1));alpha=im.getchannel('A');rgb=im.convert('RGB').filter(ImageFilter.MedianFilter(3));rgb.putalpha(alpha)
  name=f'aircraft-{view}'+('' if pose=='neutral' else '-'+pose);rgb.save(out/(name+'.webp'),quality=92,method=6)
