"""Pack original Blender render outputs as optimized, cropped WebP textures."""
from pathlib import Path
from PIL import Image,ImageFilter
root=Path(__file__).resolve().parents[1];out=root/'assets'/'sprites'
for name in ('palm','iceberg','mesa','city','ice','desert'):
 horizon=name in ('city','ice','desert');folder=Path('/tmp/rg-biome-horizons' if horizon else '/tmp/rg-biome-props')
 im=Image.open(folder/(name+'.png')).convert('RGBA');b=im.getbbox()
 box=(0,max(0,b[1]-8),im.width,min(im.height,b[3]+4)) if horizon else (max(0,b[0]-3),max(0,b[1]-3),min(im.width,b[2]+3),min(im.height,b[3]+3))
 im=im.crop(box);alpha=im.getchannel('A');im=im.convert('RGB').filter(ImageFilter.MedianFilter(3));im.putalpha(alpha)
 im.save(out/(name+('-panorama' if horizon else '')+'.webp'),quality=87 if horizon else 90,method=6)
