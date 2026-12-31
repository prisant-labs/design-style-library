"""Verify the six museum comparisons and each downloadable design diagram."""
from pathlib import Path
import json
import sys
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') + '/' if remote else Path.cwd().as_uri() + '/'
proofs = Path('_local/verification')
proofs.mkdir(parents=True, exist_ok=True)
errors = []
series = {
    'lotto': 'millefleurs', 'black-figure': 'red-figure', 'boteh': 'chintz',
    'glass-trail': 'ribbed-glass', 'mezzotint': 'chiaroscuro', 'photomontage': 'fish-repeat'
}

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=not remote, viewport={'width': 1440, 'height': 990}, reduced_motion='reduce')
        page.set_default_timeout(18000 if remote else 5000)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)

        def ready():
            page.wait_for_selector('#pairArt')
            page.locator('.pairPicture img').evaluate_all('imgs=>Promise.all(imgs.map(i=>i.decode()))')
            page.evaluate('document.fonts.ready')

        def fits(width):
            page.set_viewport_size({'width': width, 'height': 940})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (key, width)
            assert page.evaluate("""Array.from(document.querySelectorAll('.pairPicture')).every(b=>{
              const a=b.querySelector('img').getBoundingClientRect()
              const r=b.querySelector('.structure svg').getBoundingClientRect()
              return Math.abs(a.width-r.width)+Math.abs(a.height-r.height)<2
            })""")

        page.goto(base + 'directory.html#view?set=guides&Features=Structure+diagram')
        page.wait_for_selector('#libSearch')
        ids = page.evaluate('queue.map(g=>g.key)')
        assert set(ids) == set(series) | set(series.values()), len(ids)
        page.locator('.lOpen[data-id=millefleurs]').first.click()
        assert page.locator('dialog .guideBand .materialBand').count() == 1
        with page.expect_download() as grab:
            page.locator('dialog .guideBand [data-act=saveBand]').click()
        assert grab.value.suggested_filename == 'design-style-library-millefleurs-border.svg'
        page.locator('dialog [href="#pair/lotto"]').click()
        ready()
        page.go_back()
        page.wait_for_selector('#libSearch')
        assert page.evaluate('queue.map(g=>g.key)') == ids
        page.goto(base + 'directory.html#view?set=guides&Era=Ancient&sort=early')
        ancient = page.evaluate('queue.map(g=>g.key)')
        catalog = json.loads(Path('catalog/guides.json').read_text('utf8'))
        assert sorted(ancient) == sorted(g['key'] for g in catalog if g['era'] == 'Ancient')
        # Keep an independent chronology check as other ancient studies are added.
        chronology = ['stem-cup', 'black-figure', 'red-figure', 'repousse-granulation', 'glass-trail', 'pedestal-form']
        assert [key for key in ancient if key in chronology] == chronology, ancient
        page.goto(base + 'browse.html')
        page.locator('a[href$="#pair/lotto"]').first.click()
        ready()
        mix = page.evaluate('S.mix.slice()')
        seen = set()
        for key, other in series.items():
            page.goto(base + 'index.html#pair/' + key)
            ready()
            both = [key, other]
            assert page.evaluate('queue.map(g=>g.key)') == both
            assert page.locator('.pairStage .structure svg').count() == 2
            assert page.locator('.pairStage a[href*="clevelandart.org"]').count() == 2
            assert page.locator('.pairStage img').evaluate_all('imgs=>imgs.every(i=>i.alt.length>30)')
            assert page.locator('.pairNav [aria-current=page]').get_attribute('href') == '#pair/' + key
            sliders = page.locator('.diagramRange')
            assert sliders.count() == 2 and sliders.first.input_value() == '0'
            sliders.first.press('End')
            assert sliders.last.input_value() == '100'
            sliders.last.press('ArrowLeft')
            assert sliders.first.input_value() == '99'
            for i, guide in enumerate(both):
                article = page.locator('.pairStage article').nth(i)
                article.locator('[data-act=seeDiagram]').click()
                assert sliders.first.input_value() == sliders.last.input_value() == '100'
                with page.expect_download() as grab:
                    article.locator('[data-act=saveDiagram]').click()
                data = grab.value.path().read_text('utf8')
                svg = ET.fromstring(data)
                assert svg.attrib['viewBox'] == '0 0 300 200'
                assert svg.find('{*}title').text and svg.find('{*}desc').text
                meta = svg.find('{*}metadata').text
                url = page.evaluate('k=>item(item(k).art.work).url', guide)
                assert url in meta and 'CC0' in meta and 'MIT License' in meta and 'Forma contributors' in meta
                assert not any(tag in data for tag in ('<script', '<image', 'href=', 'onload=', '<foreignObject'))
                assert len(list(svg.iter())) >= 8
                seen.add(svg.find('{*}desc').text)
                article.locator('[data-act=seePhoto]').click()
                assert sliders.last.input_value() == '0'
                article.locator('.pairPicture').click()
                assert page.locator('#zoom').input_value() == '2'
                assert page.locator('dialog a[href="' + url + '"]').count() == 1
                page.keyboard.press('Escape')
                page.locator('dialog').wait_for(state='hidden')
            # A queued close event must not steal focus from the next keyboard action.
            page.locator('.pairPicture').last.click()
            page.wait_for_selector('dialog[open] #zoom')
            focus=page.evaluate("""()=>new Promise(resolve=>{
              const dialog=document.querySelector('dialog'),button=document.querySelector('[data-act=traces]')
              dialog.addEventListener('close',()=>resolve(document.activeElement===button),{once:true})
              dialog.close()
              button.focus()
            })""")
            assert focus, 'Closing the inspector moved focus away from Trace the lines'
            page.locator('[data-act=traces]').press('Enter')
            page.locator('.trace').last.wait_for(state='visible')
            assert page.locator('[data-act=traces]').get_attribute('aria-pressed') == 'true'
            fits(1440)
            page.locator('.pairStage').screenshot(path=proofs / ('objects-trace-' + key + '.png'))
            page.locator('[data-act=traces]').click()
            page.locator('[data-act=seeDiagram]').first.click()
            page.locator('.pairStage').screenshot(path=proofs / ('objects-drawing-' + key + '.png'))
            sliders.first.fill('50')
            assert page.url.endswith('/50')
            if key == 'lotto':
                page.reload()
                ready()
                assert sliders.last.input_value() == '50'
                page.screenshot(path=proofs / 'objects-wide.png')
            for width in [320, 390, 605, 830, 1024, 1440]:
                fits(width)
                if width == 390 and key in ('lotto', 'black-figure'):
                    page.mouse.move(0, 0)
                    page.evaluate('window.scrollTo(0,0)')
                    page.screenshot(path=proofs / ('objects-mobile-' + key + '.png'))
            for medium in 'wmdp':
                page.select_option('#pairMedium', medium)
                assert page.locator('.pairProof .m-' + medium).count()
                assert page.locator('.pairProof .materialBand').count() == 1
            for i, guide in enumerate(both):
                page.locator('.pairMix [data-role="1"]').nth(i).click()
                assert page.url.endswith('/50')
                assert page.locator('.pairProof .material-' + guide + ' .materialBand').count() == 1
                page.locator('[data-act=brief]').click()
                assert page.evaluate('k=>document.querySelector("#brief").value.includes(diagrams.notes[k])', guide)
                with page.expect_download() as grab:
                    page.locator('dialog [data-act=saveBand]').click()
                svg = ET.fromstring(grab.value.path().read_text('utf8'))
                assert svg.attrib['viewBox'] == '0 0 600 40'
                assert 'CC0' in svg.find('{*}metadata').text and 'MIT License' in svg.find('{*}metadata').text
                assert len(list(svg.iter())) >= 8
                page.keyboard.press('Escape')
                page.locator('dialog').wait_for(state='hidden')
            assert page.evaluate('S.mix') == mix
        assert len(seen) == 12
        page.locator('[data-act=brief]').click()
        brief = page.locator('#brief').input_value()
        assert 'Cleveland Museum of Art' in brief and 'CC0' in brief
        with page.expect_download() as grab:
            page.locator('dialog [data-act=prototype]').click()
        offline = browser.new_page(offline=True)
        try:
            with TemporaryDirectory() as folder:
                path = Path(folder) / 'frieze.html'
                grab.value.save_as(path)
                offline.goto(path.as_uri())
                offline.wait_for_selector('.material-fish-repeat .materialBand')
                assert 'CC0' in offline.locator('.projectCredits').inner_text()
        finally:
            offline.close()
        page.keyboard.press('Escape')
        page.goto(base + 'index.html#pair/lotto/010/999')
        ready()
        assert page.locator('.diagramRange').first.input_value() == '0'
        page.goto(base + 'index.html#pair/googie')
        ready()
        assert not page.locator('.structure').count()
        assert not errors, errors[:5]
        print('PASS • 12 museum guides, source records, 6 comparisons, linked controls and SVG downloads')
    finally:
        browser.close()
