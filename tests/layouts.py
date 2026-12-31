"""Exercise the four layout links, the mobile search surface and an explicit handoff."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else Path.cwd().as_uri()+'/'
out=Path('_local/verification/layouts')
out.mkdir(exist_ok=True,parents=True)
errors=[]


def visit(file,width):
    p.set_viewport_size({'width':width,'height':844})
    p.goto('about:blank')
    p.goto(base+file)
    p.wait_for_selector('.layoutLinks')
    p.evaluate('document.fonts.ready')
    assert p.locator('.layoutLinks a').count()==3
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors[:4]


def act(selector):
    p.locator(selector).first.press('Enter')


def phone(width):
    for file,cover in [('index.html','.card .cover'),('directory.html','.lOpen')]:
        visit(file,width)
        assert p.locator(cover).first.bounding_box()['y']<=320
        assert p.locator('#query,#libSearch').first.bounding_box()['width']>=110
        act('.way summary')
        p.wait_for_selector('.wayList')
        assert p.locator(cover).first.bounding_box()['y']<=320
        p.keyboard.press('Escape')
        assert p.locator('.way:not([open]) summary:focus').count()
        p.screenshot(path=out/f'{file}-{width}.png')
    act('nav [data-act=discover]')
    p.wait_for_selector('.discoverPaths')
    assert p.locator('.discoverPaths a').count()==3
    assert p.evaluate('modal.scrollWidth<=modal.clientWidth')
    assert p.evaluate('Promise.all([...modal.querySelectorAll("img")].map(i=>i.decode())).then(()=>true)')
    p.screenshot(path=out/f'discover-{width}.png')
    p.keyboard.press('Escape')
    p.wait_for_selector('#modal:not([open])',state='attached')
    swatch=p.locator('.listing .lDots button').first
    box=swatch.bounding_box()
    assert min(box['width'],box['height'])>=24
    shade=swatch.get_attribute('data-value')
    swatch.tap()
    assert 'near='+shade.replace('#','%23') in p.url
    act('[data-lib=options]')
    assert p.locator('#viewExtras').is_visible()
    assert p.locator('#libSort').is_visible()
    act('[data-lib=options]')
    assert not p.locator('#viewExtras').is_visible()


def change_views(width):
    visit('index.html#explore',width)
    act('[data-act=filters]')
    p.select_option('.filterwell [data-filter=Medium]','d')
    p.fill('#query','quiet')
    act('[data-layout=directory]')
    assert 'quiet' not in p.url and 'quiet' not in p.locator('.layoutLinks').inner_html()
    p.keyboard.press('Escape')
    p.wait_for_selector('#modal:not([open])',state='attached')
    assert p.input_value('#query')=='quiet'
    act('[data-layout=directory]')
    p.get_by_role('link',name='Keep my search').press('Enter')
    p.wait_for_selector('.lOpen')
    assert p.input_value('#libSearch')=='quiet' and 'Medium=Desktop+app' in p.url
    before=p.evaluate('queue.map(g=>g.key)')
    act('[data-view-link=wall]')
    p.wait_for_selector('.pin')
    assert p.input_value('#libSearch')=='quiet'
    act('[data-layout=explore]')
    p.wait_for_selector('#query')
    assert p.input_value('#query')=='quiet' and p.evaluate('filters.Medium')=='d'
    assert p.evaluate('queue.map(g=>g.key)')==before[:32]
    p.go_back()
    p.wait_for_selector('#libSearch')
    assert p.input_value('#libSearch')=='quiet'
    p.go_forward()
    p.wait_for_selector('#query')
    assert p.input_value('#query')=='quiet' and p.evaluate('filters.Medium')=='d'
    assert 'quiet' not in p.evaluate('JSON.stringify(history.state)')
    visit('directory.html#view?set=guides&Hue=Blue',width)
    act('[data-layout=explore]')
    assert 'hue' in p.locator('#modal .reading').inner_text()
    act('#gridContinue')
    p.wait_for_selector('#query')
    p.go_back()
    p.wait_for_selector('#libSearch')
    assert 'Hue=Blue' in p.url
    assert not errors,errors[:4]


with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        p=browser.new_page(offline=base.startswith('file:'),has_touch=True,reduced_motion='reduce')
        p.set_default_timeout(20000 if base.startswith('https:') else 6500)
        p.on('pageerror',lambda err:errors.append(str(err)))
        for width in (320,390):
            phone(width)
        for width in (390,768,1440):
            change_views(width)
        print('Layout links, mobile controls, search privacy, criteria and browser Back passed.')
    finally:
        browser.close()
