# Resample Mapzen elevation tiles on the atlas grid. One byte per height, in 16 m units.
import numpy as np, io,json,base64
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
from pathlib import Path
x=np.arange(0,160001,100)
y=np.arange(0,168001,100)
u=((x/8700-18+180)*65536/360).astype(int)
v=((1-np.arcsinh(np.tan(np.radians(37-y/10000)))/np.pi)*32768).astype(int)
alt=np.zeros((len(y),len(x)),dtype=np.uint8)
def load(tile):
 i,j=tile
 path=Path('tmp/z8-%s_%s.png'%tile)
 for attempt in range(5):
  try:
   if not path.exists():path.write_bytes(urlopen('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/%d/%d.png'%tile,timeout=15).read())
   grid=np.asarray(Image.open(path),dtype=np.float32)
   break
  except Exception:
   if attempt==4:raise
 h=np.clip((grid[:,:,0]*256+grid[:,:,1]-32768)/16,0,255)
 a,b=np.where(u//256==i)[0],np.where(v//256==j)[0]
 alt[np.ix_(b,a)]=h[np.ix_(v[b]%256,u[a]%256)]
with ThreadPoolExecutor(6) as pool:list(pool.map(load,[(i,j) for i in np.unique(u//256) for j in np.unique(v//256)]))
print(alt.shape,alt.max())
def encode(a):
 return [base64.b64encode(line.tobytes()).decode() for line in a]
Path('data/heights.json').write_text(json.dumps({'fine':encode(alt),'coarse':encode(alt[::3,::3])}))
