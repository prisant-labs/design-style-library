"""Exercise lazy profile examples, the same-scale comparison and private return paths."""
import json
from pathlib import Path
import sys
import time
import subprocess
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else Path.cwd().as_uri()+'/'
public = 'https://projects.prisantlabs.com/design-style-library/#style/'
groups = json.loads(Path('catalog/examples.json').read_text('utf8'))
assert {'art-deco','swiss-style','art-nouveau'} <= set(groups)
out = Path('_local/verification')
out.mkdir(parents=True,exist_ok=True)
errors,requests = [],[]


def button(action,key):
    return p.locator(f'#modal [data-act="{action}"][data-id="{key}"]')


def check_example_directory():
    cards = p.locator('.listing .lOpen')
    assert int(p.locator('#lAmount').text_content().split()[0]) == len(groups)
    while cards.count() < len(groups):
        prior = cards.count()
        p.locator('#libList .flowMore [data-lib=more]').press('Enter', timeout=5000)
        assert cards.count() > prior
        assert cards.nth(prior).evaluate('e=>document.activeElement===e')
    keys = cards.evaluate_all('items=>items.map(e=>e.dataset.id)')
    assert sorted(keys) == sorted(groups)
    assert keys == p.evaluate('queue.map(g=>g.key)')


def example(key,role):
    group = groups[key]
    entry = next(v for v in group['examples'] if v['key']==role)
    section = p.locator(f'.pfExamples[data-active="{role}"]')
    image = section.locator('img')
    image.wait_for()
    p.evaluate('document.fonts.ready')
    image.evaluate('i=>i.decode()')
    assert image.get_attribute('loading')=='lazy'
    assert image.get_attribute('src')==f'assets/examples/{key}/{role}.webp'
    assert image.get_attribute('alt')==entry['alt']
    assert image.evaluate('i=>Math.abs(i.naturalWidth/i.naturalHeight-1.5)<0.01')
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1')
    assert section.locator('.pfExampleRule').text_content()==group['rule']
    assert section.locator('.pfExampleChoices button').count()==5
    assert section.locator('.pfExampleChoices [aria-pressed=true]').get_attribute('data-id')==role
    assert button('pfExample',role).bounding_box()['height']>=44
    note = section.locator('.pfExampleNote')
    assert note.locator('h3').text_content()==entry['title']
    assert note.locator('p').text_content()==entry['caption']
    for field in ['credit','rights']:
        assert entry.get(field,group[field]) in note.text_content()
    if role=='miss':
        assert 'near miss' in note.text_content().lower()
    assert not errors,errors[:4]
    return image.bounding_box()


def project():
    return p.evaluate('[S.case,S.selected,S.medium,S.mix,S.locks,S.custom]')


with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        p=browser.new_page(offline=base.startswith('file:'),viewport={'width':1390,'height':870},
                           has_touch=True,reduced_motion='reduce')
        p.set_default_timeout(20000 if base.startswith('https:') else 8500)
        p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>window.lastCopy=t}})")
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        p.on('request',lambda r:requests.append(r.url.split('assets/examples/')[-1]) if '/assets/examples/' in r.url else None)

        p.goto(base+'index.html')
        p.wait_for_selector('main .cover')
        p.evaluate('document.fonts.ready')
        assert not requests,requests
        p.goto(base+'index.html#style/art-deco/example-miss')
        miss=example('art-deco','miss')
        assert len(requests)==2 and requests[0].startswith('art-deco/notes.js?v='),requests
        assert requests[1]=='art-deco/miss.webp',requests
        assert p.locator('.pfThumb').count()==4
        assert p.locator('.pfExampleChoices :focus').get_attribute('data-id')=='miss'
        p.screenshot(path=out/'examples-full.png')
        p.keyboard.press('ArrowRight')
        assert example('art-deco','repair')==miss
        assert sum('notes.js' in r for r in requests)==1
        assert p.url.endswith('#style/art-deco/example-repair')
        p.reload()
        example('art-deco','repair')
        assert p.locator('.pfExampleChoices :focus').get_attribute('data-id')=='repair'
        p.keyboard.press('Home')
        example('art-deco','anchor')
        p.keyboard.press('End')
        example('art-deco','repair')
        p.keyboard.press('ArrowLeft')
        example('art-deco','miss')
        p.locator('.pfUtils [data-act=share]').click()
        assert p.evaluate('window.lastCopy')==public+'art-deco/example-miss'
        button('pfView','sconce').click()
        button('pfTest','graphite').click()
        assert p.url.endswith('#style/art-deco/graphite')

        p.set_viewport_size({'width':320,'height':760})
        p.evaluate("S.case='Your content';S.custom.title='Private title'")
        before=project()
        for key,group in groups.items():
            prefix=base+'index.html#style/'+key+'/example-'
            p.goto(prefix+'anchor')
            if key in ('op-art','nonpareil','combed-paste','gen','ribbed-glass','lace','chevron','desktop-patterns','psychedelic-posters','light-pen','vaporwave','synthwave','tile','lotto','millefleurs','fish-repeat'):
                p.locator('.pfExamples[data-active=anchor]').wait_for()
                reveal=p.locator('[data-act=pfPattern]')
                assert p.locator('.pfExampleArt').is_hidden()
                assert p.locator('.pfPatternAlt').inner_text()==group['examples'][0]['alt']
                assert reveal.get_attribute('aria-expanded')=='false'
                reveal.press('Enter')
                assert reveal.get_attribute('aria-expanded')=='true'
            example(key,'anchor')
            assert p.locator('.pfIntro p').text_content()==group['rule']
            assert p.locator('.pfDo > button:first-child').get_attribute('data-id')=='examples'
            assert p.locator('.pfStart>small').evaluate('e=>parseFloat(getComputedStyle(e).fontSize)>=14')
            assert p.locator('.pfLaunch .black').inner_text().strip().startswith('Apply')
            for entry in group['examples']:
                role=entry['key']
                button('pfExample',role).tap()
                box=example(key,role)
                assert p.url==prefix+role
                if role=='miss':
                    miss=box
                elif role=='repair':
                    assert box==miss
            p.locator('[data-act=pfExampleCopy]').click()
            assert p.evaluate('window.lastCopy')==public+key+'/example-repair'
            assert project()==before
            assert p.evaluate("!JSON.stringify([history.state,location.href]).includes('Private title')")
            if key in ('op-art','nonpareil','combed-paste','gen','ribbed-glass','lace','chevron','desktop-patterns','psychedelic-posters','light-pen','vaporwave','synthwave','tile','lotto','millefleurs','fish-repeat'):
                reveal.press('Space')
                assert p.locator('.pfExampleArt').is_hidden()
                assert p.locator('.pfPatternAlt').inner_text()==entry['alt']
                assert p.evaluate("document.activeElement.dataset.act==='pfPattern'")
                reveal.tap()
                p.reload()
                p.locator('.pfExamples[data-active=repair]').wait_for()
                assert p.locator('.pfExampleArt').is_hidden()
                assert p.locator('.pfPatternAlt').inner_text()==entry['alt']
        p.goto(base+'index.html#style/art-deco/example-repair')
        example('art-deco','repair')
        p.screenshot(path=out/'examples-phone.png')
        p.locator('.pfLaunch [data-act=brief]').click()
        p.wait_for_selector('#briefMedium')
        p.locator('[data-act=pfReturn]').click()
        assert project()==before
        assert p.locator('.pfExamples').get_attribute('data-active')=='repair'
        button('pfFormat','p').tap()
        assert p.url.endswith('#style/art-deco')
        assert p.locator('.pfScreen .m-p').count()==1
        p.goto(base+'index.html#style/art-deco/example-invalid')
        p.wait_for_function("()=>location.hash==='#style/art-deco'")
        assert p.locator('.pfExamples').get_attribute('data-active')=='anchor'
        missing=next((k for k in p.evaluate('guides.map(g=>g.key)') if k not in groups),None)
        if missing:
            p.goto(base+'index.html#style/'+missing+'/example-miss')
            p.wait_for_function("k=>location.hash==='#style/'+k",arg=missing)
            assert not p.locator('.pfExamples').count()
            assert not button('pfJump','examples').count()

        p.set_viewport_size({'width':1390,'height':900})
        url=base+'directory.html#view?set=guides&Features=3D+examples'
        p.goto(url)
        p.locator('.lOpen[data-id=art-deco]').first.click()
        button('pfJump','examples').press('Enter')
        example('art-deco','anchor')
        p.keyboard.press('End')
        example('art-deco','repair')
        p.screenshot(path=out/'examples-side.png')
        for _ in range(2):
            # Click the sticky header in place. Locator.click would scroll to its original document position.
            target=p.locator('.pfSize').bounding_box()
            p.mouse.click(target['x']+target['width']/2,target['y']+target['height']/2)
            box=example('art-deco','repair')
            assert 0<box['y']<300
        assert p.url==url
        p.go_back()
        p.wait_for_selector('#modal[open]',state='hidden')
        p.go_forward()
        box=example('art-deco','repair')
        assert 0<box['y']<300 and p.url==url
        p.locator('.pfLaunch [data-act=remix]').click()
        p.wait_for_selector('#working')
        p.go_back()
        p.wait_for_selector('.pfDock')
        example('art-deco','repair')
        assert p.url==url
        p.reload()
        p.wait_for_selector('.lOpen')
        assert p.url==url and not p.locator('#modal[open]').count()

        p.goto(base+'index.html')
        p.fill('#query','art deco')
        p.locator('.cover[data-id=art-deco]').first.click()
        button('pfJump','examples').click()
        button('pfExample','variation').click()
        example('art-deco','variation')
        p.locator('[data-act=pfExampleCopy]').click()
        assert p.evaluate('window.lastCopy')==public+'art-deco/example-variation'
        p.go_back()
        p.wait_for_selector('#modal[open]',state='hidden')
        assert p.input_value('#query')=='art deco'
        p.goto(base+'index.html')
        p.locator('nav [data-act=discover]').press('Enter')
        sample_url = base+'directory.html#view?set=guides&Features=Five+examples'
        p.locator('.discoverPanel a[href*="Features="]').press('Enter')
        p.wait_for_url(sample_url)
        p.wait_for_selector('.listing .lOpen')
        assert p.locator('.libLaunch .hotPick').text_content()=='Five examples'
        check_example_directory()
        p.screenshot(path=out/'examples-directory.png')
        for width in (1440,390):
            p.set_viewport_size({'width':width,'height':844})
            opener=p.locator('.listing .lOpen').first
            key=opener.get_attribute('data-id')
            assert opener.get_attribute('aria-label').startswith('See five examples of ')
            opener.press('Enter')
            box=example(key,'anchor')
            assert 0<box['y']<320,box
            assert p.locator('.pfExampleChoices :focus').get_attribute('data-id')=='anchor'
            button('pfExample','transfer').press('Enter')
            assert button('pfExample','transfer').inner_text().endswith('Adapt')
            example(key,'transfer')
            assert p.locator('.pfExamples a[href*="Features="]').get_attribute('href')==sample_url[len(base):]
            p.go_back()
            p.wait_for_selector('#modal[open]',state='hidden')
            assert p.url==sample_url
            p.go_forward()
            example(key,'transfer')
            p.go_back()
            p.wait_for_selector('#modal[open]',state='hidden')
            p.reload()
            p.wait_for_selector('.listing .lOpen')
            check_example_directory()
        assert not errors,errors[:4]
        if base.startswith('file:'):
            # Hold an actual picture request. A delayed or failed repair must never
            # show the preceding image under its new caption.
            session=p.context.new_cdp_session(p)
            pending=[]
            session.on('Fetch.requestPaused',lambda event:pending.append(event['requestId']))
            session.send('Network.enable')
            session.send('Network.setCacheDisabled',{'cacheDisabled':True})
            session.send('Fetch.enable',{'patterns':[{'urlPattern':'*assets/examples/*/repair.webp*'}]})
            p.goto('about:blank')
            p.goto(base+'index.html#style/art-deco/example-miss')
            rect=example('art-deco','miss')
            p.keyboard.press('ArrowRight')
            section=p.locator('.pfExamples[data-active=repair]')
            section.wait_for()
            p.locator('.pfExamples[data-picture=loading]').wait_for()
            assert section.locator('img').is_hidden() and section.locator('.pfPictureState').is_visible()
            assert section.locator('.pfPictureFrame').bounding_box()==rect
            # The DOM can show the loading frame before Chromium reports the request.
            deadline=time.monotonic()+8
            while not pending and time.monotonic()<deadline:
                p.wait_for_timeout(20)
            assert len(pending)==1, 'Expected one held repair request'
            session.send('Fetch.failRequest',{'requestId':pending.pop(0),'errorReason':'Failed'})
            retry=section.locator('[data-act=pfRetryImage]')
            retry.wait_for()
            assert section.locator('img').is_hidden()
            assert section.locator('.pfPictureFrame').bounding_box()==rect
            session.send('Fetch.disable')
            retry.press('Enter')
            assert example('art-deco','repair')==rect
            assert p.evaluate("document.activeElement.dataset.id==='repair'")
            # A late failure from a discarded picture cannot replace the active one.
            p.evaluate("window.lastPicture=document.querySelector('.pfExampleArt')")
            p.keyboard.press('ArrowLeft')
            assert example('art-deco','miss')==rect
            p.evaluate("lastPicture.dispatchEvent(new Event('error'))")
            assert p.locator('.pfExamples[data-picture=ready]').count()==1
            session.send('Network.setCacheDisabled',{'cacheDisabled':False})
            session.detach()
        if base.startswith('file:'):
            # Hold the real file request so that a second guide can overtake it.
            p.add_init_script("""
              const insert = Element.prototype.append;
              const saved = [];
              Element.prototype.append = function(...nodes){
                const s=nodes[0]
                if(s?.src?.includes('/art-deco/notes.js')){
                  saved.push(s)
                  return
                }
                return insert.apply(this,nodes)
              }
              window.releaseNotes=()=>insert.call(document.head,saved.shift())
              window.failNotes=()=>saved.shift().dispatchEvent(new Event('error'))
            """)
            p.goto('about:blank')
            p.goto(base+'index.html#style/art-deco/example-repair')
            p.wait_for_selector('.pfExamples[aria-busy=true]')
            p.keyboard.press('Home')
            p.evaluate('failNotes()')
            p.locator('[data-act=pfRetry]').press('Enter')
            p.wait_for_selector('.pfExamples[aria-busy=true]')
            p.goto(base+'index.html#style/art-nouveau/example-variation')
            example('art-nouveau','variation')
            p.evaluate('releaseNotes()')
            p.locator('script[src*="art-deco/notes.js"]').wait_for(state='detached')
            example('art-nouveau','variation')
            p.goto(base+'index.html#style/art-deco/example-miss')
            example('art-deco','miss')
            assert not errors,errors[:4]
            subprocess.run(['node','tools/example-proof.cjs'],check=True)
            p.goto((out/'example-review.html').resolve().as_uri())
            assert p.locator('figure').count()==len(groups)*5
            p.locator('#blind').check()
            assert p.locator('figcaption:visible').count()==0
            p.locator('#blind').uncheck()
            p.locator('summary').first.press('Enter')
            p.locator('input[type=range]').first.press('End')
            pair=p.locator('.pair').first
            pair.evaluate('e=>Promise.all([...e.children].map(i=>i.decode()))')
            assert pair.evaluate('e=>getComputedStyle(e).getPropertyValue("--cut")==="100%"')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not errors,errors[:4]
        print(f'{len(groups)} five-example profiles passed. Checked lazy loading, attribution, scale, private return, links and keyboard.')
    finally:
        browser.close()
