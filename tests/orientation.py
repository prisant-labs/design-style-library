"""Check view choices, all tool explanations and portable sketch comparisons."""
from pathlib import Path
from xml.etree import ElementTree as ET
import sys
from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
errors = []


def shot(name):
    p.evaluate('document.fonts.ready')
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    p.screenshot(path=out/('guide-'+name+'.png'))


def va(action, value=''):
    p.locator(f'[data-va="{action}"][data-val="{value}"]').click()


def save(kind):
    with p.expect_download() as result:
        va('save', kind)
    d = result.value
    d.save_as(out/d.suggested_filename)
    return d.suggested_filename, d.path().read_bytes()


def check_tour():
    # Every stop must work directly, without the chooser or a previous visit.
    stops = 'explore drift studies trails compare mixer index vessel values profiles media atlas libraries tools'.split()
    p.set_viewport_size({'width':360,'height':800})
    for stop in stops:
        p.goto('about:blank')
        p.goto(base+'tour.html#'+stop)
        assert p.locator('section').evaluate_all('nodes=>nodes.map(node=>node.id)') == stops
        assert p.locator('#stops a').evaluate_all('nodes=>nodes.map(node=>node.hash.slice(1))') == stops
        p.evaluate('document.fonts.ready')
        target = p.locator('section:target')
        assert target.locator('h2').evaluate('el=>el.getBoundingClientRect().bottom>0 && el.getBoundingClientRect().top<innerHeight'),stop
        assert target.locator(f'a[href*="?tour={stop}"]').count()>=2,stop
        target.locator('img').evaluate_all('imgs=>Promise.all(imgs.map(i=>i.decode()))')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),stop
        target.locator('a[href="#stops"]').press('Enter')
        p.wait_for_selector('#stops:target')
        p.locator(f'#stops a[href="#{stop}"]').press('Enter')
        p.wait_for_selector(f'#{stop}:target')

    # Check the actual work and both browser directions for each new task.
    for stop,chooser,control in [
        ('atlas','index.html#atlas','[data-act=atlasSheet]'),
        ('libraries','browse.html','.fiveList'),
        ('tools','index.html#tools','#cpTitle')
    ]:
        p.goto(base+chooser)
        p.locator('.way summary').press('Enter')
        p.locator(f'.wayExamples a[href="tour.html#{stop}"]').press('Enter')
        section = p.locator(f'section#{stop}:target')
        p.wait_for_selector(f'section#{stop}:target:focus')
        assert section.evaluate('el=>el===document.activeElement')
        p.keyboard.press('Tab')
        assert section.locator('div>a').first.evaluate('el=>el===document.activeElement')
        p.keyboard.press('Enter')
        p.wait_for_selector(control)
        p.go_back()
        section.wait_for()
        p.go_forward()
        p.wait_for_selector(control)
        if stop=='atlas':
            p.locator(control).first.press('Enter')
            p.wait_for_selector('.atPaper')
            assert p.locator('.atPaper img').count()==5
            p.wait_for_selector('dialog [data-act=print]:enabled')
            p.keyboard.press('Escape')
        elif stop=='libraries':
            assert p.evaluate("queue.length===5 && queue.every(g=>g.best.includes('d') && g.density===3 && !g.moods.includes('neon'))")
            p.locator('.fiveList [data-lib=keep]').first.press('Enter')
            assert p.locator('.fiveList [data-lib=keep][aria-pressed=true]').count()==1
        else:
            p.fill('#cpTitle','A private poster')
            assert p.locator('.cpCard').count()==3 and 'private' not in p.url
        p.locator(f'.wayBack[href="tour.html#{stop}"]').press('Enter')
        p.wait_for_selector(f'section#{stop}:target:focus')
        assert section.evaluate('el=>el===document.activeElement')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        shot('tour-'+stop)

    p.goto(base+'tour.html#profiles')
    p.goto(base+'index.html?tour=__proto__#style/no-longer-listed')
    p.wait_for_selector('.wayNotice')
    assert p.url.endswith('#explore') and not p.locator('.wayBack').count()
    assert 'no-longer-listed' not in p.inner_text('body')
    p.locator('.wayNotice button').press('Enter')
    assert p.evaluate('document.activeElement.id')=='query'
    assert not p.locator('.wayNotice').count()
    p.fill('#query','quiet')
    p.wait_for_selector('#results .card')
    p.go_back()
    p.wait_for_selector('#profiles:target')
    p.go_forward()
    p.wait_for_selector('#query')
    assert p.url.endswith('#explore')
    p.goto(base+'index.html#style/__proto__')
    p.locator('.wayNotice a[href="#index"]').press('Enter')
    p.wait_for_selector('#indexRows')
    p.goto(base+'index.html#style/natural')
    p.wait_for_selector('dialog.pfPage[open]')
    assert not p.locator('.wayNotice').count()
    p.set_viewport_size({'width':1360,'height':940})


with sync_playwright() as pw:
    b = pw.chromium.launch()
    try:
        p = b.new_page(offline=not remote, viewport={'width':1360,'height':940}, reduced_motion='reduce')
        p.set_default_timeout(25000 if remote else 8000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('response', lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
        check_tour()
        for dest in ['explore','atlas','drift','trails','mixer','index','library']:
            p.goto(base+('browse.html' if dest=='library' else 'index.html#'+dest))
            p.locator('.way summary').press('Enter')
            p.wait_for_selector('.wayList')
            assert p.locator('.wayList a').count()==7
            assert p.locator('.wayExamples a').count()==3
            assert dest in p.inner_text('.wayList [aria-current] strong').lower().replace('libraries','library')
            p.evaluate('Promise.all([...document.querySelectorAll(".wayList img")].map(i=>i.decode()))')
            if dest=='explore':
                shot('views')
            p.locator('.way summary').click()
        p.set_viewport_size({'width':360,'height':800})
        p.locator('.way summary').click()
        p.wait_for_selector('.wayList a')
        shot('phone')
        p.locator('.wayList a[href="index.html#explore"]').click()
        p.locator('#bar .tkLaunch').click()
        p.wait_for_selector('.tkHelp')
        total = p.evaluate('Object.keys(orientation.tools).length')
        assert total >= 24 and p.locator('.tkHelp').count()==p.locator('.tkGo').count()==total
        for summary in p.locator('.tkHelp summary').all():
            summary.press('Enter')
            assert p.locator('.tkHelp[open] p').is_visible()
            summary.press('Space')
        p.locator('.tkHelp summary').first.click()
        shot('tools')
        p.goto(base+'index.html#values/sky-shape/paint/2')
        assert p.locator('[data-va=review]').is_disabled()
        va('base')
        paper=p.locator('#vaPaper')
        paper.press('3')
        paper.press('Shift+ArrowRight')
        va('review')
        va('gray')
        assert p.locator('.vaWindow > svg rect').first.get_attribute('fill')==p.locator('#vaArt rect').first.get_attribute('fill')
        va('export')
        assert p.locator('[data-va=target][aria-pressed=true]').get_attribute('data-val')=='sketch'
        name, data=save('svg')
        assert name.endswith('-sketch.svg') and b'<polyline' in data
        va('target','study')
        name, data=save('svg')
        assert name.endswith('-pass-2.svg') and b'<polyline' not in data
        va('target','pair')
        shot('pair-phone')
        assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
        name, data=save('svg')
        doc=ET.fromstring(data)
        assert name.endswith('-comparison-2.svg') and doc.find(".//*[@id='sketch']//{*}polyline") is not None
        assert doc.find(".//*[@id='study']//{*}polyline") is None and b'CC0' in data
        assert b'clevelandart.org/art/' in data and b'<image' not in data and b'href=' not in data
        name, png=save('png')
        assert name.endswith('-comparison-2.png') and png.startswith(b'\x89PNG') and int.from_bytes(png[16:20],'big')==2400
        p.keyboard.press('Escape')
        va('against')
        va('export')
        assert p.locator('[data-va=target][aria-pressed=true]').get_attribute('data-val')=='study'
        p.keyboard.press('Escape')
        va('gray')
        p.set_viewport_size({'width':1350,'height':950})
        for key in ['sky-shape','chalk-profile','lost-edge','ink-diagonal','wash-distance','night-reserve']:
            va('pick',key)
            va('mode','paint')
            va('base')
            va('review')
            va('export')
            va('target','pair')
            assert p.evaluate("""[...document.querySelectorAll('.vaProof text')].every(t=>
              t.getBoundingClientRect().right <= document.querySelector('.vaProof>svg').getBoundingClientRect().right+1)""")
            if key in ('night-reserve','sky-shape'):
                shot('pair-'+key)
            p.keyboard.press('Escape')
        assert 'polyline' not in p.evaluate('JSON.stringify([location.href,history.state,localStorage,sessionStorage])')
        assert not errors,errors[:3]
        print(f'Fourteen tour stops, task returns, guide recovery, view chooser, {total} tool explanations, six comparisons, sketch and study downloads passed.')
    finally:
        b.close()
