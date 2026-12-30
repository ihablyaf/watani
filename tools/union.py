from pathlib import Path
from shapely.geometry import shape, mapping,MultiPolygon
from shapely import union_all
import json
places=json.loads(Path('data/places.json').read_text(encoding='utf8'))
keys={k.replace('.','').zfill(9):k for k in places if len(k)>6}
geos={keys[k]:shape(v).buffer(0) for k,v in json.loads(Path("tmp/raw.json").read_text()).items()}
def normalized(s):
 return mapping(s if s.geom_type=='MultiPolygon' else MultiPolygon([s]))
from shapely.ops import polylabel
areas={}
anchors={}
def anchor(key,g):
 if g.geom_type=='MultiPolygon':g=max(g.geoms,key=lambda x:x.area)
 p=polylabel(g,tolerance=.0003)
 anchors[key]=[round((p.x+18)*87000),round((37-p.y)*100000)]
for k,g in geos.items():anchor(k,g)
for key in places:
 if len(key)>6:continue
 geom=union_all([g for k,g in geos.items() if k.startswith(key+'.')],grid_size=.000001)
 geom=geom.simplify(.0001)
 anchor(key,geom)
 areas[key]=normalized(geom)
Path("tmp/unions.json").write_text(json.dumps(areas))

Path("data/anchors.json").write_text(json.dumps(anchors))
