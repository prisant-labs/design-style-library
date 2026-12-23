"""Read-only integrity checks for the portable catalog and its local assets."""
from pathlib import Path
from collections import Counter
from urllib.parse import urlparse
import json, re
def read(name):return json.loads(Path('catalog',name+'.json').read_text('utf8'))
guides,works,index,connections=map(read,['guides','objects','lexicon','connections'])
all_keys=[v['key'] for v in guides+works+index]
assert len(set(all_keys))==len(all_keys)
assert len({i['name'] for i in index})==len(index)
assert len({g['name'] for g in guides})==len(guides)
assert len({g['exercise'] for g in guides})==len(guides)
assert len({w['accession'] for w in works})==len(works)
assert len({w['source'] for w in works})==len(works)
def color(c):return bool(re.fullmatch('#[0-9a-fA-F]{6}',c))
def asset(p):
 f=Path(p)
 assert f.is_file() and f.stat().st_size>2000,p
 return f
for g in guides:
 assert all(g[k] for k in ['rule','type','caution','exercise','variants','refs','moods','materials','best']),g
 assert all(color(c) for c in g['palette']) and len(g['palette'])==4
 assert all(x in read('media') for x in g['best'])
 assert all(urlparse(r['url']).scheme in ['https','http'] for r in g['refs'])
 if 'sheet' in g['art']:
  assert asset(g['art']['sheet']).suffix=='.webp' and 1<=g['art']['panel']<=4
 if 'work' in g['art']:
  assert g['art']['work'] in {w['key'] for w in works}
  assert len(g['look'])>30 and g['turn'] in {d['key'] for d in guides}
  assert all(0<=g['art'][axis]<=100 for axis in ('x','y'))
lessons=read('lessons')
assert {g['key']:g['lesson'] for g in guides if 'lesson' in g}==lessons
for key,l in lessons.items():
 assert l['role'] in (1,2) and len(set(l['presets']))==3
 assert set(l['apply'])==set(read('media')) and all(l['apply'].values())
 assert all(l[k].strip() for k in ('description','title','kind','prompt','caption','fault','problem','repair','transfer','context'))
 name,lo,hi,default=l['range']
 assert name and lo<=default<=hi and hi>lo
 assert len(l['points'])==3 and all(0<=x<=100 and 0<=y<=100 and label and note for label,x,y,note in l['points'])
 assert len({url for _,url,_ in l['sources']})==len(l['sources'])>0
 refs=next(g['refs'] for g in guides if g['key']==key)
 for title,url,note in l['sources']:
  assert urlparse(url).scheme=='https' and title and note
  assert refs.count(dict(name=title,url=url,note=note))==1
for w in works:
 assert w['license']=='CC0' and urlparse(w['source']).netloc=='openaccess-cdn.clevelandart.org'
 assert asset(w['image']).suffix=='.webp'
 assert all(color(c) for c in w['colors'])
assert set(connections)<=set(t['key'] for t in index)
assert all(t['url'].startswith('https://vocab.getty.edu/aat/') and t['description'] for t in index)
assert {v['work'] for v in connections.values()}<=set(w['key'] for w in works)
built=json.loads(Path('data.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
assert built['guides']==guides and built['works']==works
assert built['vision']==read('vision')
for v in works+guides:
 if v.get('image') or v.get('art',{}).get('work') or v.get('art',{}).get('sheet'):
  signal=built['vision'][v['key']]
  assert [len(signal[k]) for k in ('tone','edge','angle','texture')]==[16,16,6,5]
assert [t.get('example') for t in built['dictionary']]==[connections.get(t['key']) for t in index]
aliases=[s.lower() for g in guides for s in g['aliases']]
print('Guides',len(guides),'Aliases',len(aliases),len(set(aliases)),'distinct')
print('Index',Counter(v['group'] for v in index))
print('Connections',len(connections),len(set(v['work'] for v in connections.values())))
print('Museum',len(works),len(set(w['family'] for w in works)),'object types')
print('Shared names',set(d['name'].lower() for d in index)&set(g['name'].lower() for g in guides))
print('Artwork size',round(sum(f.stat().st_size for f in Path('assets').rglob('*.webp'))/1e6,1),'MB')
print('PASS')
