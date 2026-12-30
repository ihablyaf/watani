"""Build the offline directory from the v1 Morocco Communes CSV files."""
import csv,json
from pathlib import Path
from urllib.request import urlretrieve
from concurrent.futures import ThreadPoolExecutor
base='https://raw.githubusercontent.com/zkousama/morocco-communes/main/data/v1/'
Path('tmp').mkdir(exist_ok=True)
def source(key):
    file=Path('tmp/'+key.replace('/','-'))
    if not file.exists(): urlretrieve(base+key,file)
    return file
def rows(key):
    return csv.DictReader(source(key+'.csv').open(encoding='utf-8-sig'))
def write(name,values):
    Path('data/'+name+'.json').write_text(json.dumps(values,ensure_ascii=False,separators=(',',':')),encoding='utf8')
directory={}
for level in ['regions','provinces','communes']:
    for r in rows('attributes/'+level):
        if level=='provinces' and len(r['code'])>6:continue
        directory[r['code']]={'name':r['name_fr'],'ar':r['name_ar'],'pop':int(r['population_2024'] or 0),'type':r.get('type','region')}
villages={}
for r in rows('douars/douars'):
    assert r['commune_code'] in directory
    villages.setdefault(r['commune_code'],[]).append([r['name_ar'],r['fraction_ar'],r['code']])
assert len(directory)==1590 and sum(map(len,villages.values()))==33189
write('places',directory)
write('villages',villages)
with ThreadPoolExecutor(4) as pool:list(pool.map(source,['geometry/%02d.topojson'%i for i in range(1,13)]))
