"""Local Chromium regression checks. Run from the project root."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time,sys,shutil,re
work=Path('_local/verification')
work.mkdir(parents=True,exist_ok=True)
url=Path('index.html').resolve().as_uri()
errors=[]
report={}
def inspect(page):
 page.set_default_timeout(8500)
 page.on('pageerror',lambda err:errors.append(str(err)+' '+str(err.stack)[:350]))
 page.on('console',lambda m:errors.append(m.text[:260]) if m.type=='error' else None)
def checks():
 pg.goto(url)
 pg.wait_for_selector('.card')
 perf=pg.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd")
 report['dom_ms']=round(perf)
 assert count('.card')==32
 shot('home')
 pg.keyboard.press('/')
 assert pg.evaluate("document.activeElement.id")=='query'
 query('xyzzplugh')
 assert count('.card')==0
 click('reset')
 query(pg.evaluate("presets.cabinet"))
 assert pg.locator('.card .name').first.inner_text()=='Museum After Hours'
 assert pg.evaluate("rank(q).every(x=>!tags(x.g).includes('neon'))")
 report['cabinet']=pg.locator('.card .name').all_inner_texts()[:5]
 shot('after-hours')
 # The complete brief has one full match. Exercise profile navigation on two.
 assert count('.card')==1 and count('.matchCounts details')==1
 query('quiet uncanny dense')
 assert count('.card')==2
 click('detail','cabinet')
 pg.keyboard.press('ArrowRight')
 assert pg.evaluate("current")!='cabinet'
 pg.keyboard.press('ArrowLeft')
 pg.keyboard.press('s')
 assert pg.evaluate("S.saved.includes('cabinet')")
 click('remix','cabinet')
 assert count('.entry')==12
 assert count('.m-d')==1
 shot('register')
 click('export','mix')
 with pg.expect_download() as reg:click('prototype')
 reg.value.save_as(work/'night-archive.html')
 museum=b.new_page(offline=True)
 inspect(museum)
 museum.goto((work/'night-archive.html').resolve().as_uri())
 museum.locator('.entry').last.click()
 assert museum.locator('.visual img').evaluate('e=>e.decode().then(()=>e.naturalWidth>0)')
 assert museum.locator('.entry').count()==12
 museum.close()
 pg.keyboard.press('Escape')
 pg.locator('.entry').nth(2).click()
 # The two-column cabinet follows the visual row and column.
 pg.keyboard.press('ArrowDown')
 assert pg.evaluate("S.selected")==4
 pg.keyboard.press('ArrowUp')
 assert pg.evaluate("S.selected")==2
 pg.keyboard.press('ArrowRight')
 assert pg.evaluate("S.selected")==3
 assert pg.locator('.entry.selected').evaluate("el=>el===document.activeElement")
 nav('explore')
 query(pg.evaluate('presets.fusion'))
 click('recipe','0')
 assert pg.evaluate("S.mix")==['news','synth','map']
 pg.locator('.steps button').nth(1).click()
 assert pg.locator('.lead strong').inner_text()=='Painted fern'
 shot('instrument')
 click('medium','p')
 shot('spread')
 click('saveMix')
 click('lock','0')
 click('roll')
 assert pg.evaluate("S.mix[0]")=='news'
 pg.keyboard.press('Control+z')
 assert pg.evaluate("S.mix")==['news','synth','map']
 click('brief','mix')
 assert 'Analog Synthesizer' in pg.locator('#brief').input_value()
 print('brief',pg.locator('#brief').input_value()[:700],flush=True)
 with pg.expect_download() as event:click('md')
 event.value.save_as(work/'example.md')
 assert 'PDF' in (work/'example.md').read_text('utf8')
 with pg.expect_download() as event:click('json')
 event.value.save_as(work/'example.json')
 data=json.loads((work/'example.json').read_bytes())
 assert data['medium']=='p' and data['tokens']['display']=='Grenze'
 with pg.expect_download() as event:click('prototype')
 event.value.save_as(work/'field-guide.html')
 prototype=b.new_page(viewport={'width':1200,'height':900},offline=True)
 inspect(prototype)
 prototype.goto((work/'field-guide.html').resolve().as_uri())
 assert 'SIL Open Font License' in prototype.locator('style').first.text_content()
 assert prototype.locator('.m-p').count()==1
 prototype.select_option('#edition','m')
 prototype.locator('.steps button').nth(3).click()
 assert prototype.locator('.lead strong').inner_text()=='Ghost orchid'
 assert prototype.locator('.steps button').nth(3).evaluate("el=>el.classList.contains('lit')")
 for med in ['d','w','p']:prototype.select_option('#edition',med)
 prototype.emulate_media(media='print')
 assert prototype.locator('.page:visible').count()==7
 assert prototype.locator('.entry').evaluate_all("els=>els.every(el=>getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)')")
 pdf=prototype.pdf(prefer_css_page_size=True,print_background=True)
 print('print pages',len(re.findall(rb'/Type\s*/Page\b',pdf)),flush=True)
 (work/'field-guide.pdf').write_bytes(pdf)
 assert len(re.findall(rb'/Type\s*/Page\b',pdf))==7
 report['print_pages']=len(re.findall(rb'/Type\s*/Page\b',pdf))
 prototype.close()
 pg.keyboard.press('Escape')
 pg.reload()
 nav('saved')
 assert count('.savedMix')==1 and count('.card [data-id=cabinet]')>0
 nav('explore')
 click('filters')
 pg.locator('.filterwell [data-filter=Mood]').select_option('quiet')
 pg.locator('.filterwell [data-filter=Material]').select_option('wood')
 pg.locator('.filterwell [data-filter=Era]').select_option('1800s')
 pg.locator('.filterwell [data-filter=Density]').select_option('dense')
 pg.locator('.filterwell [data-filter=Medium]').select_option('d')
 pg.fill('#neg','neon')
 assert pg.locator('.card .name').first.inner_text()=='Museum After Hours'
 click('reset')
 started=time.monotonic()
 click('surprise')
 pg.evaluate("async()=>{await Promise.all([...document.querySelectorAll('.journey img')].map(n=>n.decode()))}")
 report['five_total_ms']=round((time.monotonic()-started)*1000)
 assert count('.journey .card')==5
 assert len(set(pg.locator('.journey .name').all_inner_texts()))==5
 print('wandering',pg.locator('.journey .name').all_inner_texts(),flush=True)
 click('saveTrail')
 click('trailCompare')
 assert count('.comparison article')==3
 click('medium','w')
 pg.locator('.entry').nth(1).click()
 assert pg.locator('.selected').count()==3
 for m in ['m','w','p','d']:
  click('medium',m)
  assert count('.m-'+m)==3
  assert len(set(pg.locator('.caption strong').all_inner_texts()))==1
 click('edit')
 pg.fill('input[name=title]','Tide & Stone')
 pg.fill('textarea[name=list]','Anchor | Sept 10 | Upper platform\nA long one '+('checking word wrapping '*5)+'| | Private <script> markup')
 pg.fill('textarea[name=brief]','For two field researchers')
 pg.locator('#edit button').click()
 pg.locator('.entry').nth(1).click()
 assert 'Private <script>' in pg.locator('.lead .caption').first.inner_text()
 click('brief')
 assert 'For two field researchers' in pg.locator('#brief').input_value()
 pg.keyboard.press('Escape')
 nav('index')
 pg.check('#illustrated')
 shot('index')
 query('aquatint')
 click('detail')
 assert count('.studyFull')==1
 click('borrow')
 assert pg.evaluate("S.mix[1].startsWith('cma-')")
 nav('explore')
 click('picture')
 with pg.expect_file_chooser() as fc:pg.locator('.dropImage').click()
 fc.value.set_files('assets/plates/1.webp')
 pg.wait_for_selector('.sourcePic')
 assert count('dialog .card')==12
 shot('finder')
 pg.keyboard.press('Escape')
 click('section','works')
 click('detail')
 assert count('.museum')==1
 click('affinity')
 assert count('dialog .card')==9
 pg.keyboard.press('Escape')
 nav('trails')
 click('curated','0')
 shot('trail')
 click('newTrail')
 pg.select_option('#hold','quiet')
 assert pg.evaluate("trail.steps.length===5&&trail.steps.every(g=>tags(g).includes('quiet'))")
 nav('mixer')
 pg.select_option('#scenario','Field guide')
 click('load')
 click('recipe','0')
 click('medium','w')
 pg.evaluate("S.compare=[];persist()")
 nav('compare')
 shot('compare')
 print('preflight complete',flush=True)
 for width in [320,390,768,1024,1366,1920]:
  pg.set_viewport_size({'width':width,'height':860})
  for key in ['explore','trails','index','saved','compare','mixer']:
   nav(key)
   h=pg.evaluate("document.documentElement.scrollWidth-innerWidth")
   if h>1:errors.append(f'{key} overflow {width} by {h}')
   if width==390 and key=='explore':shot('phone')
 pg.set_viewport_size({'width':390,'height':844})
 click('medium','m')
 shot('mobile-mix')
 nav('explore')
 click('detail','natural')
 shot('mobile-detail')
 pg.keyboard.press('Escape')
 print('layout complete',flush=True)
 report['catalog']=pg.evaluate("""()=>{
 let failures=[],surfaces=0
 for(const g of guides){
  for(const m in media){
   const mix=getMix(g.key),z=tokens(mix),txt=brief(mix,m)
   if(contrast(z.paper,z.ink)<4.5||contrast(z.accent,z.marked)<4.5||txt.includes('undefined')||!txt.includes(g.name)||!txt.includes(mediumNames[m]))failures.push(g.key+' '+m)
   const demo=proof(mix,m)
   if(!demo.includes('Moss garden')||!demo.includes('Salt marsh'))failures.push('sample '+g.key)
   surfaces++
  }
 }
 return {guides:guides.length,surfaces,works:works.length,lexicon:dictionary.length,links:dictionary.filter(t=>t.example).length,failures}
 }""")
 assert not report['catalog']['failures'],report['catalog']['failures']
 assert not errors,errors
 report['errors']=errors
 print('PASS',report)
 (work/'checks.json').write_text(json.dumps(report,indent=2),'utf8')
def nav(k):
 if k in ('atlas','drift','trails'):
  pg.locator('#bar [data-act=discover]').click()
  pg.locator('.discoverPaths [href="#'+k+'"]').click()
 else:
  pg.locator('#bar [href="#'+k+'"]').last.click()
def count(s):return pg.locator(s).count()
def query(s):pg.locator('#query').fill(s)
def click(act,k=None):
 scope='dialog ' if count('dialog[open]') else 'main '
 pg.locator(scope+'[data-act="'+act+'"]'+('' if k==None else '[data-id="'+k+'"]')).first.click()
def shot(n):
 pg.mouse.move(2,2)
 pg.evaluate("document.querySelector('#status').textContent=''")
 pg.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getClientRects().length&&i.getBoundingClientRect().top<innerHeight).map(i=>{i.loading='eager';return i.decode()}))}")
 pg.wait_for_timeout(480)
 pg.screenshot(path=work/(n+'.png'))
with sync_playwright() as p:
 b=p.chromium.launch()
 try:
  pg=b.new_page(viewport={'width':1440,'height':1024},offline=True)
  inspect(pg)
  checks()
 except Exception:
  print(errors[:8])
  pg.screenshot(path=work/'failure.png')
  raise
 finally:b.close()
