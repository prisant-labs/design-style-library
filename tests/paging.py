"""Check incremental browsing, focus, history, dialog boundaries and manual fallback."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/')+'/' if len(sys.argv) > 1 else Path.cwd().as_uri()+'/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
errors = []


def visit(url):
    p.goto(base+url)
    p.wait_for_selector('.flowTop')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')


def reveal(n, selector='main'):
    p.locator(selector+' .flowEnd').evaluate("el=>el.scrollIntoView({block:'center'})")
    p.wait_for_function("([root,n])=>document.querySelector(root+' progress')?.value===n", arg=[selector+' .flowTop', n])


def keys():
    return p.evaluate('queue.map(g=>g.key)')


def capture(name):
    p.mouse.move(0,0)
    p.evaluate('document.fonts.ready')
    p.screenshot(path=out/('paging-'+name+'.png'))


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=base.startswith('file:'), viewport={'width': 1370, 'height': 855}, reduced_motion='reduce')
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('response', lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        p.set_default_timeout(16000 if base.startswith('https:') else 6000)
        switch = p.locator('main .flowTop input')
        visit('directory.html')
        assert not switch.is_checked() and len(keys()) == 36
        old = keys()
        p.locator('[data-lib=more]').click()
        assert len(keys()) == 72 and keys()[:36] == old
        assert p.evaluate('document.activeElement.dataset.id') == keys()[36]
        p.evaluate('scrollTo(0,0)')
        address = p.url
        switch.press('Space')
        assert switch.is_checked() and p.url == address
        p.reload()
        p.wait_for_selector('.flowTop')
        assert switch.is_checked() and len(keys()) == 36
        capture('directory')
        first = p.locator('.lOpen').first.element_handle()
        p.locator('#libSearch').focus()
        reveal(72)
        assert first.evaluate('el=>el.isConnected') and p.evaluate('document.activeElement.id') == 'libSearch'
        assert len(set(keys())) == len(keys()) == 72
        p.locator('.lOpen').nth(51).scroll_into_view_if_needed()
        p.locator('.flowDock:visible').wait_for()
        capture('dock')
        # The results grid changes width. Keep the selected card at the same
        # height on screen while open, then restore the original grid on Back.
        anchor = p.locator('.lOpen').nth(51)
        y = p.evaluate('scrollY')
        row = anchor.bounding_box()['y']
        anchor.click()
        p.wait_for_selector('dialog[open]')
        assert abs(anchor.bounding_box()['y']-row)<4
        p.go_back()
        p.wait_for_selector('dialog[open]',state='hidden')
        assert abs(p.evaluate('scrollY')-y)<4 and len(keys())==72
        assert first.evaluate('el=>el.isConnected')
        p.go_forward()
        p.wait_for_selector('dialog[open]')
        p.keyboard.press('Escape')
        p.wait_for_function("()=>!!history.state?.flowAt")
        assert len(keys())==72 and abs(p.evaluate('scrollY')-y)<4
        p.locator('[data-flow-pause]').click()
        assert not switch.is_checked() and len(keys())==72
        assert p.locator('[data-lib=more]').is_visible()
        p.locator('.flowEnd input').check()
        p.wait_for_selector('.flowTop progress[value="108"]',state='attached')
        reveal(144)
        reveal(174)
        assert len(keys()) == len(set(keys())) == 174
        assert p.locator('[data-flow-done]').is_visible()
        p.fill('#libSearch','no results zzzzxxy')
        assert not keys() and not p.locator('.flowTop').count()
        p.fill('#libSearch','')
        assert len(keys())==36
        p.locator('[data-lib=five]').click()
        assert len(keys())==5 and not p.locator('.flowTop').count()
        # Browse beyond the first batch without undocking the guide. Escape
        # should preserve the second card, even if the first was at the top.
        p.set_viewport_size({'width':1120,'height':890})
        visit('directory.html')
        p.locator('main .lOpen').first.click()
        p.wait_for_selector('.pfDock')
        reveal(72)
        deeper = p.locator('main .lOpen').nth(53)
        deeper.click()
        assert p.locator('.pfIntro h1').inner_text() == p.evaluate('queue[53].name')
        new_row = deeper.bounding_box()['y']
        p.keyboard.press('Escape')
        p.wait_for_function("()=>!modal.open && !!history.state?.flowAt")
        assert deeper.evaluate('c=>c===document.activeElement')
        assert abs(deeper.bounding_box()['y']-new_row)<4
        p.set_viewport_size({'width':1370,'height':855})
        # Switch views and close in one frame. Both queued close events
        # belong to one visit, so the second must not leave the results.
        visit('index.html#explore')
        p.evaluate("""()=>{
            const back=history.back.bind(history)
            window.backCount=0
            history.back=()=>{window.backCount++;back()}
            document.querySelector('.cover[data-id=y2k]').click()
            document.querySelector('[data-act=pfSize]').click()
            document.querySelector('#modal [data-act=close]').click()
        }""")
        p.wait_for_function("()=>!!history.state?.flowAt")
        assert p.evaluate('window.backCount===1 && !modal.open && page==="explore"')
        visit('wall.html')
        assert switch.is_checked()
        old = keys()
        first = p.locator('.pin').first.element_handle()
        capture('wall')
        reveal(72)
        reveal(108)
        assert first.evaluate('el=>el.isConnected')
        assert keys()[:len(old)] == old
        assert set(p.locator('.pin .lOpen').evaluate_all("a=>a.map(b=>b.dataset.id)")) == set(keys())
        p.locator('[data-flow-top]').click()
        assert switch.evaluate("e=>e===document.activeElement")
        p.set_viewport_size({'width':390,'height':844})
        visit('index.html#explore')
        assert switch.is_checked()
        capture('phone')
        reveal(72)
        assert p.locator('#results .card').count()==72
        p.locator('[data-act=section][data-id=works]').click()
        reveal(72)
        assert p.locator('#results .card').count()==72
        visit('index.html#index')
        reveal(72)
        assert p.locator('#indexRows .term').count()==72
        p.locator('#illustrated').check()
        reveal(72)
        assert p.locator('.wordCard').count()==72
        p.goto(base+'index.html#mixer')
        p.locator('[data-act=pick][data-id="1"]:visible').first.click()
        p.locator('[data-act=partScope][data-id=museum]').click()
        reveal(80,'dialog')
        assert p.locator('.partOption').count()==80
        p.keyboard.press('Escape')
        p.goto(base+'catalog.html')
        p.wait_for_selector('.lRow')
        assert not p.locator('main .flowTop').count()
        p.add_init_script("Object.defineProperty(window,'IntersectionObserver',{value:undefined})")
        visit('directory.html')
        assert not switch.count()
        p.locator('[data-lib=more]').click()
        assert len(keys())==72
        assert not errors, errors
        print('Infinite scroll and manual browsing passed across the library, Explore, Index and Mixer.')
    finally:
        browser.close()
