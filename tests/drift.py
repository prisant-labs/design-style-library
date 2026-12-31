"""Drift, object studies and cross-surface publishing checks."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json
root=Path('_local/verification')
root.mkdir(parents=True,exist_ok=True)
remote=len(sys.argv)>1
url=sys.argv[1] if remote else Path('index.html').resolve().as_uri()
errors=[]
requests=[]
with sync_playwright() as p:
 browser=p.chromium.launch()
 try:
  t=browser.new_page(viewport={'width':1376,'height':962},offline=not remote)
  t.set_default_timeout(18000)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
  t.on('request',lambda r:requests.append(r.url))
  t.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  def click(action,which=None):
   scope='dialog[open] ' if t.locator('dialog[open]').count() else 'main '
   t.locator(scope+'[data-act="'+action+'"]'+('[data-id="'+which+'"]' if which else '')).first.click()
  def shot(name):
   t.mouse.move(2,2)
   t.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getClientRects().length&&i.getBoundingClientRect().top<innerHeight).map(i=>{i.loading='eager';return i.decode()}))}")
   t.wait_for_timeout(480)
   t.screenshot(path=root/(name+'.png'))
  def width():
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'), t.url
  t.goto(url,wait_until='domcontentloaded')
  t.wait_for_selector('.card')
  click('tryBridge')
  t.wait_for_selector('.crossing')
  assert t.locator('.crossing article').count()==5
  assert t.evaluate("new Set(queue.map(g=>g.key)).size===5")
  print('Path',t.evaluate("queue.map(g=>g.name)"))
  shot('bridge')
  click('endpoint','to')
  t.fill('#endpointSearch','analog synthesizer')
  click('setEndpoint','synth')
  assert t.evaluate("driftTo==='synth'")
  click('lens','form')
  click('saveCross')
  assert t.evaluate('queue.every(g=>S.saved.includes(g.key))')
  target=t.url
  t.reload()
  assert t.url==target
  recipe=t.evaluate('bridgeRecipe(queue)')
  click('mixCross')
  assert t.evaluate('S.mix')==recipe
  t.go_back()
  t.wait_for_selector('.crossing')
  click('leaveBridge')
  click('lens','balance')
  shot('drift')
  print('Neighbors',t.evaluate('queue.slice(1,7).map(g=>g.name)'))
  variants=[]
  for method in ['hue','form','grain','surprise']:
   click('lens',method)
   variants.append(t.evaluate('queue.slice(1,5).map(g=>g.key).join()'))
  assert len(set(variants))==4
  t.select_option('#driftSource','guides')
  assert t.evaluate('queue.slice(1).every(g=>g.art)')
  t.locator('.driftTile').first.click()
  t.go_back()
  t.wait_for_selector('.dTitle')
  assert t.evaluate('driftFrom')=='swan'
  click('inspect')
  t.keyboard.press('ArrowRight')
  t.keyboard.press('+')
  assert t.locator('#zoom').input_value()=='2.5'
  click('original')
  assert t.locator('#zoom').input_value()=='1'
  t.keyboard.press('Escape')
  t.locator('nav [href="#explore"]').click()
  click('section','studies')
  click('detail','night-rain')
  shot('study')
  click('inspect')
  shot('inspect')
  click('detail')
  click('brief')
  assert 'Night Rain' in t.input_value('#brief')
  t.keyboard.press('Escape')
  click('picture')
  with t.expect_file_chooser() as fc:t.locator('.dropImage').click()
  fc.value.set_files('assets/objects/152490.webp')
  t.wait_for_selector('#picModes')
  click('findLens','form')
  assert t.locator('#picResults .name').first.inner_text()=='Rain Screen'
  t.keyboard.press('Escape')
  if not remote:
   for n in [320,390,768,820,1024,1440,1920]:
    t.set_viewport_size({'width':n,'height':872})
    for route in ['#drift/night-rain//balance/all','#drift/ikat/synth/form/all','#studies']:
     t.goto(url+route)
     t.wait_for_timeout(150)
     width()
     if n==390:shot('phone-'+route[1:11].replace('/','-'))
   print('All viewport widths passed')
  assert not errors,errors[:4]
  assert not [r for r in requests if r.startswith('http') and not r.startswith(url.split('index.html')[0])], 'External request'
  print('Drift checks passed')
 except Exception:
  t.screenshot(path=root/'drift-error.png')
  print('failed',errors[:5])
  raise
 finally:
  browser.close()
