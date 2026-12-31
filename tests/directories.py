"""Filter, browser history, shared saves and visual checks for the three library views."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json
from guide_counts import GUIDE_COUNT, PICTURE_COUNT
folder=Path('_local/verification')
folder.mkdir(parents=True,exist_ok=True)
remote=len(sys.argv)>1
base=sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
views=['directory','wall','catalog']
errors=[]
requests=[]
with sync_playwright() as pw:
 b=pw.chromium.launch()
 try:
  pg=b.new_page(offline=not remote,viewport={'width':1440,'height':975})
  pg.set_default_timeout(15000 if remote else 5000)
  pg.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
  pg.on('pageerror',lambda er:errors.append(str(er)))
  pg.on('request',lambda req:requests.append((req.url,req.method)))
  pg.on('response',lambda resp:errors.append((resp.status,resp.url)) if resp.status>=400 else None)
  def visit(v):
   pg.goto(base+v+'.html',wait_until='domcontentloaded')
   pg.wait_for_selector('#libList img')
  def see(query):return pg.locator(query).first
  def tap(act,arg=None):
   sel='[data-lib="'+act+'"]'
   if arg!=None:sel+='[data-value="'+arg+'"]'
   pg.locator(sel+':visible').first.click()
  def toggle(key):pg.locator('[data-check="'+key+'"]:visible').check()
  def shot(name):
   pg.mouse.move(0,0)
   pg.evaluate("""async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getClientRects().length&&i.getBoundingClientRect().top<innerHeight).map(i=>{i.loading='eager';return i.decode()}))}""")
   pg.wait_for_timeout(450)
   pg.screenshot(path=folder/(name+'.png'))
  def results():return int(see('.lSummary span').text_content().split(' ')[0])
  def keys():return pg.evaluate('queue.map(g=>g.key)')
  def open_group(name):
   el=pg.locator('details[data-group="'+name+'"]:visible').first
   if not el.evaluate('e=>e.open'):el.locator('summary').click()
  for view in views:
   visit(view)
   shot('v-'+view)
   assert results()==(PICTURE_COUNT if view=='wall' else GUIDE_COUNT)
   assert not errors,errors
  visit('directory')
  pg.keyboard.press('/')
  assert pg.evaluate('document.activeElement.id')=='libSearch'
  pg.fill('#libSearch','nonexistentxyz')
  assert results()==0
  tap('reset')
  toggle('Medium|Desktop app')
  toggle('Mood|Quiet')
  open_group('Density')
  toggle('Density|Dense')
  pg.fill('#lOmit','neon')
  assert 'cabinet' in keys()
  assert pg.evaluate("queue.every(g=>g.moods.includes('quiet')&&g.best.includes('d')&&g.density===3&&!g.moods.includes('neon'))")
  k=keys()
  print('Filtered',k,flush=True)
  pg.reload()
  assert keys()==k
  tap('savedViews')
  pg.fill('#libSave input','Dense and quiet')
  pg.locator('#libSave button').click()
  pg.locator('[data-view-link=wall]').click()
  pg.wait_for_selector('.pinGrid')
  assert set(keys())==set(k)
  tap('labels')
  tap('like','cabinet')
  assert keys()[0]=='cabinet'
  tap('reset')
  assert results()==GUIDE_COUNT
  tap('savedViews')
  tap('restore','0')
  assert set(keys())==set(k)
  tap('reset')
  tap('source','all')
  tap('switch','Hue|Blue')
  assert 0<results()<PICTURE_COUNT
  tap('reset')
  tap('source','works')
  assert results()==601
  tap('open')
  open_group('Process')
  if not pg.locator('[data-check="Process|Woodblock"]:visible').count():tap('expandGroup','Process')
  toggle('Process|Woodblock')
  pg.locator('#drawerApply').click()
  assert pg.evaluate('queue.length>0&&queue.every(w=>w.technique.toLowerCase().includes("woodblock"))')
  tap('reset')
  tap('shuffle')
  pg.locator('#libSort').select_option('early')
  assert pg.evaluate('queue.every((w,i)=>i===0||w.year>=queue[i-1].year)')
  visit('catalog')
  tap('jump','S')
  assert pg.locator('.lSpecimen h2').inner_text().startswith('S')
  pg.keyboard.press('ArrowDown')
  assert pg.locator('.currentRow .rowName span').inner_text()==pg.locator('.lSpecimen h2').inner_text()
  tap('group','era')
  assert pg.locator('[data-shelf="1920s"]').count()
  tap('group','family')
  tap('select','news')
  pg.locator('.lSpecimen [data-act=save]').click()
  pg.locator('.lSpecimen [data-act=detail]').last.click()
  assert pg.locator('dialog h1').first.inner_text()=='Newspaper'
  pg.keyboard.press('Escape')
  pg.wait_for_function("()=>!modal.open && !!history.state?.flowAt && location.hash.startsWith('#view?')")
  visit('directory')
  pg.locator('[data-flag=saved]').check()
  assert keys()==['news']
  tap('reset')
  tap('more')
  assert len(keys())==72
  tap('size','0')
  pg.locator('[data-near]').first.evaluate("el=>{el.value='#222222';el.dispatchEvent(new Event('change',{bubbles:true}))}")
  assert 'near=' in pg.url
  tap('reset')
  for i in range(6):
   tap('start',str(i))
   assert results()>0
  tap('reset')
  pg.locator('.lOverlay .cmp').first.focus()
  pg.keyboard.press('Enter')
  assert pg.evaluate('S.compare.length')==1
  pg.locator('a[href="#compare"]').click()
  pg.wait_for_selector('.comparison')
  pg.go_back()
  pg.wait_for_selector('#libFacets')
  print('Shared filters, color, ordering, anchors, compare, saved searches passed',flush=True)
  for width in ([390] if remote else [390,320,360,600,768,820,940,1024,1240,1440,1920]):
   pg.set_viewport_size({'width':width,'height':885})
   for v in views:
    visit(v)
    assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),(width,v)
    assert pg.evaluate("[...document.querySelectorAll('.libLaunch button')].every(el=>el.clientWidth>=el.scrollWidth-1)"),(width,v)
    if width==390:
     shot('phone-lib-'+v)
     tap('open')
     open_group('Contrast')
     toggle('Contrast|High')
     pg.locator('#drawerApply').click()
     assert results()>0 and pg.evaluate("queue.every(g=>measured(g).texture[1]>=72)")
     tap('reset')
     if v=='directory':
      tap('open')
      pg.fill('#lOmit','blue')
      pg.keyboard.press('Escape')
      tap('open')
      assert pg.locator('#lOmit').input_value()=='blue'
      pg.locator('#drawerApply').click()
  assert not errors,errors[:8]
  assert all(m=='GET' for u,m in requests)
  print('PASS',len(requests),'requests')
 except Exception:
  print(errors[:8])
  pg.screenshot(path=folder/'library-failure.png')
  raise
 finally:b.close()
