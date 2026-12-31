"""Picture search, reveal, filtering, safe replay, handoff and keyboard controls."""
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs
import sys

from playwright.sync_api import sync_playwright

live = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') if live else Path.cwd().as_uri()
url = base + '/directory.html'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(viewport={'width': 1440, 'height': 980}, reduced_motion='reduce', offline=not live)
        p.set_default_timeout(18000 if live else 6000)
        p.on('pageerror', lambda ex: errors.append(str(ex)))
        p.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)

        def visit(params='', target='#clues'):
            p.goto(url + ('#view?' + params if params else ''))
            p.wait_for_selector(target)

        def control(action):
            return p.locator(f'[data-clue="{action}"]')

        def options():
            return control('pick').evaluate_all('buttons=>buttons.map(b=>b.dataset.key)')

        def results():
            p.wait_for_selector('.clueMatches')
            return p.evaluate('queue.map(g=>g.key)')

        def clues():
            return parse_qs(p.url.split('#view?')[-1])['clues'][0].split(',')

        def fits(width):
            p.set_viewport_size({'width': width, 'height': 870 if width<600 else 980})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width, p.url)

        def shot(name):
            p.mouse.move(1,1)
            p.evaluate('window.scrollTo(0,0)')
            p.evaluate("""async () => {
                await document.fonts.ready
                await Promise.all([...document.querySelectorAll('#clues img')].map(i=>i.decode()))
            }""")
            p.screenshot(path=out/('clues-'+name+'.png'),full_page=True)

        visit(target='#libList')
        p.evaluate("S.custom.title='Private example';persist()")
        mix = p.evaluate("S.mix.slice()")
        p.locator('[data-lib=clues]').press('Enter')
        p.wait_for_selector('#clues')
        first = options()
        assert len(set(first)) == 4
        assert p.evaluate("!guides.some(g=>document.querySelector('#clues').innerText.includes(g.name))")
        shot('palette')
        control('isolate').press('Enter')
        assert p.locator('.clueGrid.isolating .clueBars').count()==4
        assert control('isolate').get_attribute('aria-pressed')=='true'
        shot('color-only')
        control('more').click()
        assert control('isolate').get_attribute('aria-pressed')=='true'
        shuffled = options()
        assert set(first).isdisjoint(shuffled)
        control('pick').first.press('Enter')
        second = options()
        assert set(second).isdisjoint(shuffled)
        assert control('isolate').get_attribute('aria-pressed')=='false'
        shot('composition')
        control('isolate').click()
        assert p.locator('.clueGrid.isolating .clueArt .clueMatrix').count()==4
        shot('light-only')
        control('back').click()
        assert options() == shuffled
        control('pick').first.click()
        control('pick').nth(1).click()
        third = options()
        assert len(set(shuffled+second+third)) == 12
        shot('texture')
        control('isolate').click()
        assert p.evaluate("getComputedStyle(document.querySelector('.clueArt img')).transform==='none'")
        shot('full-texture')
        control('pick').last.click()
        found = results()
        assert len(set(found)) == 5 and set(found).isdisjoint(clues())
        assert clues() == [shuffled[0], second[1], third[-1]]
        assert 'Private' not in p.url
        assert p.locator('.clueMatches .clueRank').count() == 15
        assert p.locator('.clueMatches [data-act=compare]').first.is_visible()
        p.locator('.clueMatches [data-act=compare]').first.click()
        assert p.evaluate("S.compare") == [found[0]]
        assert control('lead').count()==5
        control('lead').nth(3).click()
        expected = p.evaluate('threeClues.recipe()')
        assert expected == [found[3], shuffled[0], second[1]]
        assert p.locator('#clues .proof.t-'+expected[0]+'.material-'+expected[1]+'.layout-'+expected[2]).count()==1
        assert p.evaluate("S.mix") == mix
        p.locator('[data-proof=clues] .pNext').click()
        assert p.evaluate("S.selected")==1
        original = p.url
        assert 'lead='+found[3] in original
        shot('reveal')
        p.reload()
        assert results() == found
        assert p.evaluate('threeClues.recipe()') == expected
        control('change').nth(1).click()
        control('cancel').click()
        assert results() == found
        assert p.evaluate('threeClues.recipe()') == expected
        control('change').nth(1).click()
        control('skip').click()
        assert clues() == [shuffled[0], '_', third[-1]]
        assert len(results()) == 5
        p.goto(original)
        assert results() == found
        p.locator('.clueMatches [data-act=detail]').first.click()
        assert p.locator('dialog[open]').is_visible()
        p.locator('dialog [data-act=affinity]').first.click()
        p.keyboard.press('Escape')
        control('save').click()
        assert set(found) <= set(p.evaluate('S.saved'))
        p.locator('.clueMatches [data-act=detail]').first.click()
        p.locator('dialog [data-act=next]').click()
        assert p.evaluate('current') == found[1]
        p.keyboard.press('Escape')
        assert p.evaluate("S.mix") == mix
        expected = p.evaluate('threeClues.recipe()')
        p.locator('#clues [data-act=brief]').click()
        brief = p.locator('#brief').input_value()
        assert all(t in brief for t in p.evaluate('threeClues.recipe().map(allName)'))
        with p.expect_download() as grab:
            p.locator('dialog [data-act=prototype]').click()
        with TemporaryDirectory() as tmp:
            dest = Path(tmp,'three.html')
            grab.value.save_as(dest)
            demo = browser.new_page(offline=True)
            try:
                demo.goto(dest.as_uri())
                demo.wait_for_selector('.proof.layout-'+expected[2])
            finally:
                demo.close()
        p.keyboard.press('Escape')
        p.locator('.clueMix [data-act=edit]').click()
        p.locator('#edit input[name=title]').fill('New private example')
        p.locator('#edit button[type=submit]').click()
        assert p.locator('[data-proof=clues] .proofTitle').text_content() == 'New private example'
        assert p.evaluate('S.mix')==mix and p.url==original
        control('mix').click()
        p.wait_for_selector('#working')
        assert p.evaluate('S.mix') == expected
        assert p.evaluate('S.custom.title') == 'New private example'
        p.go_back()
        assert results() == found
        control('exit').click()
        p.wait_for_selector('#libList')
        assert 'clues' not in p.url

        visit('set=guides&Medium=Desktop+app&Density=Dense&Mood=Quiet&omit=neon&clues=1')
        allowed = p.evaluate("guides.filter(g=>g.best.includes('d')&&g.density===3&&g.moods.includes('quiet')).map(g=>g.key)")
        for _ in range(3):
            assert set(options()) <= set(allowed)
            control('pick').first.click()
        assert set(results()) <= set(allowed)
        assert 'omit=neon' in p.url and 'cabinet' in allowed
        p.keyboard.press('/')
        assert p.evaluate("document.activeElement.id==='libSearch'")
        assert p.locator('#lOmit').input_value()=='neon'
        visit('set=guides&five=1', '.fiveList')
        previous = p.evaluate("queue.map(g=>g.key)")
        p.locator('[data-lib=clues]').click()
        control('exit').click()
        assert p.evaluate("queue.map(g=>g.key)") == previous
        visit('clues=missing,_,bogus')
        assert len(options()) == 4
        visit('clues=googie,googie,rinpa')
        assert len(options()) == 4
        visit('clues=_,_,_')
        assert len(options()) == 4
        visit('q=clearlynothingmatches&clues=1')
        assert p.locator('.clueEmpty').is_visible()
        visit('q=katagami&clues=1')
        assert p.locator('.clueEmpty').is_visible()

        p.evaluate("S.saved=['riso','googie'];persist()")
        visit('set=guides&saved=1&clues=1')
        assert len(options())==2
        control('pick').first.click()
        assert len(results())==1
        assert control('change').count()==1
        control('change').first.click()
        control('pick').first.click()
        assert len(results())==1
        p.evaluate('ids=>{S.saved=ids;persist()}',found)
        visit('set=guides&clues=1')
        for private in ('saved','unseen'):
            visit('set=guides&'+private+'=1&clues=1')
            for _ in range(3):
                control('pick').first.click()
            assert results()
            control('lead').last.click()
            assert 'lead=' not in p.url
            assert clues()==['1'] and not control('share').count()
            assert not any(key in p.url for key in found)
        visit('set=works&clues=_,_,cma-519603&lead=cma-156654')
        assert len(results())==5
        fits(320)
        for group in ('works','all','guides'):
            visit('set='+group+'&clues=1')
            fits(390)
            if group=='guides':
                shot('phone')
            control('skip').click()
            fits(320)
            control('skip').click()
            assert not control('skip').count() or control('skip').first.is_disabled()
            control('pick').last.click()
            assert len(set(results()))==5
            if group=='works':
                assert p.evaluate('queue.every(g=>g.image)')
                assert p.evaluate('!item(threeClues.recipe()[0]).image && !item(threeClues.recipe()[2]).image')
            control('lead').last.click()
            assert 'New private example' not in p.url
            for width in (320,390,768,900,1040,1280):
                fits(width)
                if group=='guides' and width==390:
                    shot('phone-reveal')
            control('restart').click()
            assert len(options())==4
        assert not errors, errors[:4]
        print('PASS • Three clues, filtering, replay, private views, small pools, export and Mixer')
    except Exception:
        p.screenshot(path=out/'clues-error.png')
        raise
    finally:
        browser.close()
