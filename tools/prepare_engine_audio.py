"""Edit two documented documentary recordings into seamless mono loops.
Usage: python tools/prepare_engine_audio.py jet-original.wav cabin-original.wav
Inputs are decoded 22050 Hz mono WAVs from sources in assets/CREDITS.txt.
"""
import wave, sys, numpy as np
from pathlib import Path
root=Path(__file__).resolve().parents[1]
for p,name,start,duration,level in [(sys.argv[1],'jet-loop',41,9,.19),(sys.argv[2],'cabin-loop',2,9,.14)]:
 with wave.open(p) as w:
  assert w.getnchannels()==1 and w.getsampwidth()==2 and w.getframerate()==22050
  f=w.getframerate();s=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
 x=s[int(start*f):int((start+duration)*f)].copy();x-=x.mean();n=int(f*.7);t=np.linspace(0,1,n)
 # Equal-power crossfade at the seam (last n and first n samples).
 cross=x[-n:]*np.cos(t*np.pi/2)+x[:n]*np.sin(t*np.pi/2); x=np.concatenate([x[n:-n],cross]);x*=level/max(.001,np.sqrt(np.mean(x*x)));x=np.clip(x,-.95,.95)
 out=root/'assets'/'sounds'/(name+'.wav')
 with wave.open(str(out),'wb') as w:w.setparams((1,2,f,0,'NONE','not compressed'));w.writeframes((x*32767).astype('<i2').tobytes())
