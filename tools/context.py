from pathlib import Path
import json,base64,csv,math
from urllib.request import urlretrieve
url='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=BlueMarble_ShadedRelief_Bathymetry&STYLES=&FORMAT=image/jpeg&SRS=EPSG:4326&BBOX=-18,20.2,0,37&WIDTH=2160&HEIGHT=2016'
path=Path('tmp/maroc.jpg')
if not path.exists():urlretrieve(url,path)
Path('data/mosaic.json').write_text(json.dumps({'jpeg':base64.b64encode(path.read_bytes()).decode()}))
rural={}
for r in csv.DictReader(Path('tmp/douars-douars.csv').open(encoding='utf-8-sig')):
 def metric(key):
  s=r['distance_km_'+key]
  return float(s) if s else None
 rural[r['code']]=[int(r['population'] or 0),metric('paved_road'),metric('primary_school'),metric('health_centre')]
Path('data/access.json').write_text(json.dumps(rural,separators=(',',':')))
