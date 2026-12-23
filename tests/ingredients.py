"""Borrow one role, inspect a new palette, recover old mixes and verify offline credit."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import sys

from playwright.sync_api import sync_playwright

live = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') if live else Path.cwd().as_uri()
url = base + '/index.html'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not live, reduced_motion='reduce', viewport={'width': 1440, 'height': 990})
        p.set_default_timeout(18000 if live else 5500)
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)

        def button(action, key=None):
            attr = '' if key is None else f'[data-id="{key}"]'
            return p.locator(f'[data-act="{action}"]'+attr+':visible').first

        def tap(action, key=None):
            button(action, key).click()

        def shot(name):
            p.mouse.move(1, 1)
            p.evaluate("""async () => {
                await document.fonts.ready
                const imgs=document.querySelectorAll('dialog[open] img,.desk img')
                await Promise.all([...imgs].filter(el=>el.getBoundingClientRect().top<innerHeight).map(el=>el.decode()))
            }""")
            p.screenshot(path=out/('ingredient-'+name+'.png'))

        def fits(w):
            p.set_viewport_size({'width':w,'height':855 if w<550 else 990})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if p.locator('dialog[open]').count():
                assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1'), w

        def state():
            return p.evaluate('[S.mix,S.locks]')

        def download(act, folder):
            with p.expect_download() as result:
                tap(act)
            f = Path(folder, result.value.suggested_filename)
            result.value.save_as(f)
            return f

        legacy=['news','synth','map']
        old=[legacy,[True,False,False]]
        p.goto(url+'#mixer')
        p.wait_for_selector('#working')
        p.evaluate("""() => {
            S.mix=['news','synth','map']; S.locks=[true,false,false]
            S.mixes=[S.mix.slice()]; S.medium='m'
            S.custom.title='Hidden test title'; S.custom.brief='Stay on device'
            persist()
        }""")
        p.reload()
        p.wait_for_selector('#working')
        assert state()==old
        p.goto(url+'#style/riso')
        p.wait_for_selector('.partTray')
        assert p.locator('.partTray [data-act=audition]').count()==4
        shot('guide')
        button('audition','riso|3').press('Enter')
        p.wait_for_selector('#partProof')
        assert state()==old
        assert p.locator('#partProof .material-synth.layout-map.t-news').count()==1
        before = p.evaluate('tokens(S.mix)')
        color = p.evaluate("tokens(getMix('riso')).paper")
        assert p.locator('#partProof .proof').evaluate("n=>n.style.getPropertyValue('--paper')")==color
        tap('contrastPart')
        assert p.locator('#partProof .proof').evaluate("n=>n.style.getPropertyValue('--paper')")==before['paper']
        tap('contrastPart')
        shot('preview')
        for w in [320,390,750,900,1160,1440]:
            fits(w)
            if w==390:
                shot('phone')
        tap('backPart')
        assert p.locator('.partTray').is_visible() and state()==old
        tap('audition','riso|3')
        tap('usePart')
        p.wait_for_selector('#working')
        separated=[legacy+['riso'],[True,False,False,True]]
        assert state()==separated
        assert p.evaluate('S.custom.title')=='Hidden test title'
        tap('saveMix')
        tap('roll')
        assert p.evaluate("S.mix[0]==='news' && S.mix[3]==='riso'")
        tap('undo')
        assert state()==separated
        tap('rejoin')
        assert state()==old
        p.keyboard.press('Control+z')
        assert state()==separated
        tap('redo')
        assert state()==old
        tap('undo')
        assert state()==separated
        p.reload()
        p.wait_for_selector('#working')
        assert state()==separated
        shot('mixer')
        for w in [320,390,720,820,920,1090,1440]:
            fits(w)
            if w==390:
                assert p.locator('#working').bounding_box()['y']<600
                shot('mobile-mixer')
                tap('jumpParts')
                assert p.locator('.desk aside h2').bounding_box()['y']<500
                tap('jumpProof')
                p.evaluate('scrollTo(0,0)')
        p.goto(url+'#style/wood')
        tap('audition','wood|0')
        assert 'locked' in p.locator('.partChange').inner_text().lower()
        p.keyboard.press('Escape')
        assert state()==separated
        p.goto(url+'#style/rinpa')
        tap('audition','rinpa|2')
        tap('usePart')
        assert state()==[['news','synth','rinpa','riso'],[True,False,True,True]]
        tap('undo')
        assert state()==separated
        tap('pick',0)
        assert p.locator('.partSpecimen').count()>=8
        shot('type')
        tap('ingredient','news')
        assert state()==separated
        tap('nextPart')
        assert p.locator('#partProof .proof').count()==1
        tap('prevPart')
        tap('backPart')
        p.keyboard.press('Escape')
        tap('pick',2)
        p.locator('#query:visible').fill('connected stops')
        assert button('ingredient','map').count()==1
        tap('close')
        tap('pick',3)
        tap('partScope','museum')
        assert p.locator('.partOption').count()>=24
        shot('palettes')
        for mode in ['dark','light','strong']:
            p.select_option('#paletteFilter',mode)
            assert p.locator('.partOption').count()>0
            assert p.evaluate("""mode=>[...document.querySelectorAll('.partOption')].every(b=>{
                const t=tokens(['news',b.dataset.id,'map'])
                return mode==='strong'?contrast(t.paper,t.ink)>=7:(lum(t.paper)<.18)===(mode==='dark')
            })""",mode)
        p.select_option('#paletteFilter','near')
        tap('partScope','guides')
        assert p.locator('.partOption').first.get_attribute('data-id')=='riso'
        p.select_option('#paletteFilter','all')
        p.locator('#query:visible').fill('cyanotype')
        tap('ingredient','cyano')
        tap('backPart')
        assert p.locator('#query:visible').input_value()=='cyanotype'
        tap('ingredient','cyano')
        assert state()==separated
        tap('usePart')
        assert state()[0][-1]=='cyano'
        tap('undo')
        assert state()==separated
        tap('brief','mix')
        assert 'Palette from Risograph' in p.locator('#brief').input_value()
        with TemporaryDirectory() as folder:
            css = download('css',folder).read_text('utf8')
            assert color in css and '--forma-paper' in css and 'Risograph' in css
            assert 'Stay on device' not in css and 'Hidden test title' not in css
            record = json.loads(download('json',folder).read_text('utf8'))
            assert [r['key'] for r in record['ingredients']]==separated[0]
            assert record['ingredients'][3]['role']=='palette' and record['tokens']['paper']==color
            assert all(d['version']==1 for d in record['ingredients'])
            path = download('prototype',folder)
            demo = browser.new_page(offline=True, viewport={'width':390,'height':860})
            try:
                demo.goto(path.as_uri())
                demo.wait_for_selector('#view .proof')
                info = demo.locator('.projectCredits').inner_text()
                assert all(label in info for label in ['Newspaper','Typography','Material','Structure','Palette','Risograph'])
                for medium in 'pwdm':
                    demo.select_option('#edition',medium)
                    assert demo.locator('#view .proof').first.evaluate("n=>n.style.getPropertyValue('--paper')")==color
                    assert demo.evaluate('document.documentElement.scrollWidth<=innerWidth')
            finally:
                demo.close()
        p.keyboard.press('Escape')
        tap('recipeCard')
        p.wait_for_selector('.sharedRecipe')
        link=p.url
        assert link.endswith('#recipe/news,synth,map,riso') and 'Hidden' not in link
        assert state()==separated
        p.evaluate("window.copy=t=>{window.copied=t}")
        tap('copyRecipe')
        assert p.evaluate('window.copied').endswith('/#recipe/news,synth,map,riso')
        p.locator('.sharedRecipe .entry').nth(2).click()
        assert p.evaluate('S.selected')==2
        for w in [1440,930,820,720,390,320]:
            fits(w)
            if w in [1440,390]:
                shot('shared-'+str(w))
        fits(1440)
        p.evaluate("S.mix=['news','synth','map'];S.locks=[false,false,false];persist()")
        p.reload()
        p.wait_for_selector('.sharedRecipe')
        assert state()[0]==legacy and p.evaluate('S.custom.title')=='Hidden test title'
        tap('brief','recipe')
        assert 'Palette from Risograph' in p.locator('#brief').input_value()
        p.keyboard.press('Escape')
        tap('useRecipe')
        assert state()[0]==separated[0]
        tap('undo')
        assert state()[0]==legacy
        for suffix in ['news,synth','news,synth,map,bogus','news,synth,map,riso,wood','news,synth,map/riso']:
            p.goto(url+'#recipe/'+suffix)
            p.wait_for_selector('.recipeError')
            assert state()[0]==legacy
        p.goto(url+'#saved')
        tap('savedMix',1)
        assert state()[0]==legacy
        p.goto(url+'#saved')
        tap('savedMix',0)
        assert state()==separated
        work=p.evaluate('works[0].key')
        p.goto(url+'#style/'+work)
        tap('audition',work+'|3')
        tap('usePart')
        assert state()[0]==legacy+[work]
        tap('brief','mix')
        with TemporaryDirectory() as folder:
            source=download('prototype',folder).read_text('utf8')
            assert p.evaluate('works[0].accession') in source and 'CC0' in source
        p.keyboard.press('Escape')
        p.evaluate("""() => {
            S.mixes.push(['news','gone','map'],null,['news','synth','map','<foreign>'])
            S.mix=['news','gone','map'];S.locks=[true,false,false];persist()
        }""")
        p.reload()
        p.wait_for_selector('.mixRepair')
        assert 'Material' in p.locator('.mixRepair').text_content()
        fits(390)
        shot('recovery')
        tap('pick',1)
        tap('ingredient','synth')
        p.wait_for_selector('#working')
        assert state()==old
        p.goto(url+'#saved')
        assert p.locator('[data-act=savedMix]').count()==5
        tap('savedMix',4)
        p.wait_for_selector('.mixRepair')
        assert not p.locator('foreign').count()
        tap('rejoin')
        assert state()[0]==legacy
        p.goto(url+'#saved')
        tap('savedMix',3)
        assert p.locator('.mixRepair').is_visible()
        tap('fillParts')
        assert state()[0]==legacy
        for broken in ["[works[0].key,'synth','map']", "['news','synth']", 'null']:
            p.evaluate('S.mix='+broken+';persist()')
            p.reload()
            p.wait_for_selector('.mixRepair')
            tap('fillParts')
            assert state()[0]==legacy
        assert p.evaluate("S.custom.title==='Hidden test title'")
        assert not errors,errors[:3]
        print('PASS • ingredient preview, locks, separate palette, undo, saved recipes, CSS, credits and recovery')
    except Exception:
        p.screenshot(path=out/'ingredient-error.png')
        raise
    finally:
        browser.close()
