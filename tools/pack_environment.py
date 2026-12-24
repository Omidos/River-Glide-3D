"""Pack Blender's original RGBA renders as compact transparent WebP assets."""
from PIL import Image
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]/'assets'/'sprites'
for p in root.glob('*.png'):
 im=Image.open(p).convert('RGBA')
 if p.stem in ('terrain-detail','ground-meadow'):
  a=np.asarray(im.convert('RGB')).astype('float32')
  for axis in (0,1):
   n=a.shape[axis];b=np.take(a,np.arange(n)[::-1],axis=axis);shape=[1,1,1];shape[axis]=n
   t=np.minimum(np.arange(n),np.arange(n)[::-1]);wgt=(.5*(1-np.clip(t/32,0,1)));wgt=wgt.reshape(shape)
   a=a*(1-wgt)+b*wgt
  im=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGB')
 else:
  box=im.getchannel('A').point(lambda x:255 if x>4 else 0).getbbox()
  assert box,p
  im=im.crop((max(0,box[0]-3),max(0,box[1]-3),min(im.width,box[2]+3),min(im.height,box[3]+3)))
 im.save(p.with_suffix('.webp'),quality=92,method=6);print(p.stem,im.size,'->',p.with_suffix('.webp').stat().st_size)
 p.unlink()
