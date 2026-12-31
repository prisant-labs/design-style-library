"""Read-only integrity checks for the portable catalog and its local assets."""
from pathlib import Path
from collections import Counter
from urllib.parse import urlparse
import json, re
from hashlib import sha256
from xml.etree import ElementTree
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
covers=read('cover-notes')
assert set(covers)=={g['key'] for g in guides if 'sheet' in g['art']}
assert len({r['alt'] for r in covers.values()})==len(covers)
for g in guides:
 assert all(g[k] for k in ['rule','type','caution','exercise','variants','refs','moods','materials','best']),g
 assert all(color(c) for c in g['palette']) and len(g['palette'])==4
 assert all(x in read('media') for x in g['best'])
 assert all(urlparse(r['url']).scheme in ['https','http'] for r in g['refs'])
 if 'sheet' in g['art']:
  row=covers[g['key']]
  assert g['art']['alt']==row['alt'] and 35<=len(row['alt'])<=200
  if 'type' in row:assert g['type']==row['type']
  assert asset(g['art']['sheet']).suffix=='.webp' and 1<=g['art']['panel']<=4
 if 'work' in g['art']:
  assert g['art']['work'] in {w['key'] for w in works}
  assert len(g['look'])>30 and g['turn'] in {d['key'] for d in guides}
  assert all(0<=g['art'][axis]<=100 for axis in ('x','y'))
vectors=read('vector-studies')
vector_assets=read('vector-assets')
papers=[g for g in guides if g.get('bindery')]
assert {g['key'] for g in papers}=={'spot-marbling','nonpareil','pulled-paste','combed-paste','italian-block','dutch-gilt'}
assert all(g['family']=='Decorated papers' and g['bindery']['tip'] and g['art']['vector'] for g in papers)
assert set(vector_assets)=={v['key'] for v in vectors}=={g['key'] for g in guides if g['art'].get('vector')}
for row in vectors:
 key=row['key']
 g=next(g for g in guides if g['key']==key)
 assert all(g[name]==val for name,val in row.items())
 assert all(ref['name'] and ref['note'] and urlparse(ref['url']).scheme=='https' for ref in row['refs'])
 assert g['materialNote'] and g['font'] and g['density'] in (1,2,3)
 assert re.fullmatch('[a-z0-9-]+',key) and g['art']['vector']==f'assets/vectors/{key}.svg'
 svg=asset(g['art']['vector']).read_text('utf8')
 cover=asset(f'assets/covers/{key}.webp').read_bytes()
 visuals=vector_assets[key]
 assert sha256(svg.encode()).hexdigest()==visuals['svg'] and sha256(cover).hexdigest()==visuals['cover'], 'Run python tools/vector-covers.py'
 root=ElementTree.fromstring(svg)
 assert root.find('{*}desc').text==visuals['alt']==g['art']['alt']
 assert len(visuals['alt'])>40 and root.find('{*}title').text
 assert root.find('{*}metadata').text.strip()==Path('LICENSE').read_text('utf8').strip()
 if 'printRoom' in g:
  inks=g['printRoom']['inks']
  assert len(set(inks))==len(inks)==4 and set(inks)==set(g['palette'])
  assert len(g['printRoom']['description'])>40 and g['printRoom']['tip'] and root.get('viewBox')=='0 0 900 600'
  marks=[n for n in root.iter() if n.get('data-print')]
  assert {n.get('data-print') for n in marks}=={'title','caption'}
  assert all(n.tag.endswith('}text') and 0<float(n.get('data-width'))<=900 and n.text for n in marks)
  assert len({(n.get('data-print'),n.text) for n in marks})==2
 if 'layers' in g:
  assert len(g['layers'])==3 and len({label for label,_ in g['layers']})==3
  assert all(label and note.strip() for label,note in g['layers'])
  groups=[node for node in root.iter() if node.get('id','').startswith('study-')]
  assert [group.get('id') for group in groups]==['study-1','study-2','study-3']
  assert [group.get('aria-label') for group in groups]==[label for label,_ in g['layers']]
  assert all(group.tag.endswith('}g') and len(group) for group in groups)
  assert all(len([n for n in group.iter() if n in groups])==1 for group in groups)
  assert all(n.get('href','').lstrip('#') not in {'study-1','study-2','study-3'} for n in root.iter())
 for node in root.iter():
  assert node.tag.split('}')[-1] in ('svg','title','desc','metadata','defs','path','rect','circle','g','text','textPath','clipPath','linearGradient','stop','pattern','filter','feGaussianBlur')
  for name,value in node.attrib.items():
   assert not name.lower().startswith('on') and not re.search(r'(?:https?:|file:|data:|javascript:)',value,re.I)
   if name.endswith('href'):assert value.startswith('#')
pairs=read('pairs')
by_key={g['key']:g for g in guides}
objects={w['key']:w for w in works}
assert sum(bool(p.get('diagram')) for p in pairs)==6
assert len({k for p in pairs for k in (p['key'],p['other'])})==2*len(pairs)
assert len(set(p['key'] for p in pairs))==len(pairs)
assert {g['key'] for g in vectors if 'layers' in g}<={p['key'] for p in pairs}
for p in pairs:
 assert p['key'] in by_key and p['other'] in by_key and p['key']!=p['other']
 if p.get('diagram'):
  for key,other in [(p['key'],p['other']),(p['other'],p['key'])]:
   g=by_key[key]
   w=objects[g['art']['work']]
   assert g['turn']==other and g['refs'][0]['url']==w['url']
   assert w['license']=='CC0' and g['art']['palette']=='interpretation'
   assert (g['era']=='Ancient')==(w['year']<500)
   assert asset('assets/covers/'+key+'.webp').suffix=='.webp'
 else:
  assert p['key'] in vector_assets
 assert len(p['reads'])==len(p['traces'])==2 and all(p['reads']) and p['question'] and p['task']
 assert all(re.fullmatch('[MLCSQTHVZ0-9 .,-]+',d) for d in p['traces'])
 assert re.fullmatch('[01]{3}',p['recipe']) and len(set(p['recipe']))==2
posters=read('posters')
assert {g['key']:g['poster'] for g in guides if 'poster' in g}==posters
assert set(posters)=={'swiss-style','art-nouveau','wood'}
for key,row in posters.items():
 assert all(row[k].strip() for k in ('title','description','control','test','trace','mistake','repair','application'))
 refs=next(g['refs'] for g in guides if g['key']==key)
 for title,url,note in row['sources']:
  assert title and note and urlparse(url).scheme=='https'
  assert refs.count(dict(name=title,url=url,note=note))==1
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
# Keep the museum's qualification with the artist. Each accession links the
# display credit to its object page, where the wording can be rechecked.
qualified_credits = {
 '1922.175': 'Attributed to Kubo Shunman',
 '1955.79.2': 'Workshop of Boucicaut Master',
 '1962.279.207.a': 'Attributed to Basavana',
 '1962.279.215.a': 'Attributed to Bihzad',
 '1970.6.1': 'Attributed to Kano Motonobu',
 '1970.70': 'Style of Qian Xuan',
 '1985.242': 'Style of Torii Kiyomasu',
 '1985.295': 'After Utagawa Hiroshige',
 '1985.50': 'Attributed to Asteas/Python Workshop',
 '2005.1.a': 'Attributed to Nainsukh',
 '2013.331': 'Probably by Bichitr',
 '2018.149': 'Possibly by Ghasi',
 '2020.433': 'Attributed to Sanju',
}
by_accession = {w['accession']: w for w in works}
for accession, credit in qualified_credits.items():
 w = by_accession[accession]
 assert w['artist'].split(' (', 1)[0] == credit, (accession, w['artist'])
 assert urlparse(w['url']).path == '/art/' + accession
# Artist names contain commas. Keep the museum's roles, connectors and order
# together when reading the object page and when building a portable credit.
role_examples = {
 '2005.337': 'Printer Francis Sansom · After Sydenham Edwards · Publisher Thomas Curtis',
 '2013.309.a': 'Attributed to Farukh Chela (Indian) or Govardhan (Indian, active c.1596–1645) or Dhanraj (Indian)',
 '2013.323.a': 'Attributed to Govardhan (Indian, active c.1596–1645) · Calligrapher Abd al-Rahim, the Anbarin-Qalam (Indian, active c. 1590–1630)',
 '2006.154.8.b': 'Miniatures by Bartolommeo Caporali (Italian, c. 1420–1503) · Assisted by Giapeco Caporali (Italian, d. 1478)',
 '2015.457': 'Painter Shiken Saidō (Japanese, 1486–1581) · Calligraphy by Ekkei Reikaku (Japanese, d. 1609)',
 '1986.11': 'Designed by Alexander Jackson Davis (American, 1803–1892) · Made by William Burns (American, 1805?–1867)',
 '2012.166': 'Louis Haghe (British, 1806–1885) · Published by F. G. Moon, 20 Threadneedle Street, London · After David Roberts (Scottish, 1796–1864)',
 '1948.156.5': 'Pierre Bonnard (French, 1867–1947), Published by Ambroise Vollard; Printed by Auguste Clot',
 '2022.239.2': 'Seifū Yohei III (Japanese, 1851–1914)',
}
for accession,expected in role_examples.items():
 work = by_accession[accession]
 assert work['artist']==expected, (accession,work['artist'])
 assert urlparse(work['url']).path=='/art/'+accession
for w in works:
 assert w['license']=='CC0' and urlparse(w['source']).netloc=='openaccess-cdn.clevelandart.org'
 assert asset(w['image']).suffix=='.webp'
 assert all(color(c) for c in w['colors'])
assert set(connections)<=set(t['key'] for t in index)
assert all(t['url'].startswith('https://vocab.getty.edu/aat/') and t['description'] for t in index)
assert {v['work'] for v in connections.values()}<=set(w['key'] for w in works)
built=json.loads(Path('data.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
assert built['guides']==guides and built['works']==works
assert built['pairs']==pairs
examples=read('examples')
example_details=read('example-details')
assert set(example_details)<=set(examples)
assert set(built['examples'])==set(examples)
note_files=set()
work_dirs={p.name for p in Path('catalog/worked').iterdir() if p.is_dir()}
assert work_dirs and work_dirs <= set(example_details)
assert {p.parent.name for p in Path('assets/examples').rglob('worked.html')}==work_dirs
assert {p.parent.name for p in Path('assets/examples').rglob('download.js')}==work_dirs
for key,entry in examples.items():
    note_index=built['examples'][key]
    assert set(note_index)=={'rule','version'} and note_index['rule']==entry['rule']
    assert re.fullmatch('[a-z0-9-]+',key)
    note=Path(f'assets/examples/{key}/notes.js')
    note_files.add(note)
    script=note.read_text('utf8').strip()
    prefix='window.FORMA_NOTES?.('
    assert script.startswith(prefix) and script.endswith(');')
    expected={'key':key,'version':note_index['version'],**entry}
    if key in example_details:
        expected['study']=example_details[key]
    if key in work_dirs:
        info=json.loads((Path('catalog/worked')/key/'content.json').read_text('utf8'))
        html=note.with_name('worked.html').read_text('utf8')
        expected['worked']={'title':info['TITLE'],'intro':info['INTRO'],'version':sha256(html.encode('utf8')).hexdigest()[:12]}
        assert 'form-action \'none\'' in html and '<script>' in html and 'Forma contributors' in html
        helper=note.with_name('download.js').read_text('utf8').strip()
        assert helper.startswith('document.currentScript.formaWorked=') and helper.endswith(';')
        assert json.loads(helper.split('=',1)[1][:-1])==html
    assert json.loads(script[len(prefix):-2])==expected
assert set(Path('assets/examples').rglob('notes.js'))==note_files
sample_files=set()
sample_hashes=set()
for key,group in examples.items():
  assert key in {guide['key'] for guide in guides}
  assert [entry['key'] for entry in group['examples']]==['anchor','variation','transfer','miss','repair']
  files=[asset(f"assets/examples/{key}/{entry['key']}.webp") for entry in group['examples']]
  for file in files:
    data=file.read_bytes()
    digest=sha256(data).digest()
    assert digest not in sample_hashes, 'Repeated example at '+str(file)
    sample_hashes.add(digest)
    sample_files.add(file)
    assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
    assert int.from_bytes(data[4:8],'little')==len(data)-8
    # Inspect chunk headers. The encoded image body can contain arbitrary bytes.
    offset=12
    while offset<len(data):
      assert offset+8<=len(data)
      assert data[offset:offset+4] not in {b'EXIF',b'XMP ',b'ANIM',b'ANMF'}, file
      size=int.from_bytes(data[offset+4:offset+8],'little')
      offset+=8+size+(size%2)
    assert offset==len(data)
assert sample_files==set(Path('assets/examples').rglob('*.webp')), 'Unlisted example file'
assert built['diagramLicense']==Path('LICENSE').read_text('utf8')
vision=read('vision')
assert built['vision']=={**vision,**{k:v['signal'] for k,v in vector_assets.items()},
                         **{g['key']:vision[g['art']['work']] for g in guides if 'work' in g['art']}}
for v in works+guides:
 if v.get('image') or v.get('art',{}).get('work') or v.get('art',{}).get('sheet') or v.get('art',{}).get('vector'):
  signal=built['vision'][v['key']]
  assert [len(signal[k]) for k in ('tone','edge','angle','texture')]==[16,16,6,5]
assert 'dictionary' not in built
manifest=built['researchIndex']
payload=json.loads(Path('terms.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
assert payload['edition']==manifest['edition'] and manifest['count']==len(index)
assert manifest['groups']==list(dict.fromkeys(t['group'] for t in index))
assert all(re.fullmatch(r'aat-[0-9]{9}',t['key']) for t in index)
expected=[dict(t,example=connections[t['key']]) if t['key'] in connections else t for t in index]
assert payload['entries']==expected
fields={'title':'name','technique':'technique','culture':'place'}
picks=read('index-picks')
assert len(picks)==6 and manifest['picks']==[connections[k]['work'] for k in picks]
for work in manifest['picks']:
 assert asset('assets/index/'+work+'.webp').stat().st_size<80000
assert len(manifest['links'])==len(connections)
for t in expected:
 if 'example' in t:
  work,field=t['example']['work'],t['example']['field']
  assert objects[work][fields[field]]
  assert manifest['links'][work]==dict(key=t['key'],name=t['name'],field=field)
aliases=[s.lower() for g in guides for s in g['aliases']]
print('Guides',len(guides),'Aliases',len(aliases),len(set(aliases)),'distinct')
print('Index',Counter(v['group'] for v in index))
print('Connections',len(connections),len(set(v['work'] for v in connections.values())))
print('Museum',len(works),len(set(w['family'] for w in works)),'object types')
print('Shared names',set(d['name'].lower() for d in index)&set(g['name'].lower() for g in guides))
print('Artwork size',round(sum(f.stat().st_size for f in Path('assets').rglob('*.webp'))/1e6,1),'MB')
print('PASS')
