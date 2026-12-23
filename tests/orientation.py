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


with sync_playwright() as pw:
    b = pw.chromium.launch()
    try:
        p = b.new_page(offline=not remote, viewport={'width':1360,'height':940}, reduced_motion='reduce')
        p.set_default_timeout(25000 if remote else 8000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('response', lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
        for dest in ['explore','atlas','drift','trails','mixer','index','library']:
            p.goto(base+('browse.html' if dest=='library' else 'index.html#'+dest))
            p.locator('.way summary').press('Enter')
            p.wait_for_selector('.wayList')
            assert p.locator('.wayList a').count()==7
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
        assert p.locator('.tkHelp').count()==p.locator('.tkGo').count()==24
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
        print('View chooser, 24 tool explanations, six comparisons, sketch and study downloads passed.')
    finally:
        b.close()
