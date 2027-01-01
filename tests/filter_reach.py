"""Check keyboard focus across filter changes, short screens and the sidebar breakpoint."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
url = (root / 'directory.html').as_uri() + '#view?set=guides&Features=Five+examples'
quiet = '[data-check="Mood|Quiet"]'
errors = []


def visible_focus(p):
    issue = p.evaluate("""()=>{
        const a=document.activeElement, r=a.getBoundingClientRect()
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
        const panel=document.querySelector('.libDrawer[open]')||document.documentElement
        if(a.contains(hit)&&r.top>=-1&&r.bottom<=innerHeight+1&&panel.scrollWidth<=panel.clientWidth+1&&
           document.documentElement.scrollWidth<=innerWidth+1)return null
        return [a.dataset.check||a.dataset.flag||a.id||a.className,r.top,r.bottom,hit?.id||hit?.tagName]
    }""")
    assert not issue, (p.viewport_size, issue)


def tab_to(p, selector):
    for _ in range(120):
        p.keyboard.press('Tab')
        if p.evaluate('!!document.activeElement.closest("#libFacets")'):
            visible_focus(p)
        if p.evaluate('s=>document.activeElement.matches(s)', selector):
            visible_focus(p)
            return
    raise AssertionError('Cannot reach ' + selector)


def visit(browser, width, height, large=False):
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport=dict(width=width, height=height),
                         device_scale_factor=2 if width == 640 else 1)
    p.set_default_timeout(6500)
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.on('request', lambda req: errors.append(req.url) if req.url.startswith('http') else None)
    p.goto(url)
    p.locator('.lOpen').first.wait_for()
    p.evaluate('document.fonts.ready')
    if large:
        # Stress the controls separately from full-page zoom.
        p.add_style_tag(content="""
          #libFacets :is(.lCheck,summary),#drawerApply,.libDrawer .dialogbar h2,
          #libTools button,.lChip,.lClear,.lPreviews{font-size:21px!important}
          #libFacets small{font-size:18px!important}""")
    return p


def check(browser, width, height, large=False):
    p = visit(browser, width, height, large)
    trigger = p.locator('.showFacets')
    drawer = trigger.is_visible()
    if drawer:
        trigger.press('Enter')
    else:
        p.keyboard.press('/')
    tab_to(p, quiet)
    p.keyboard.press('Space')
    expect(p.locator(quiet)).to_be_checked()
    expect(p.locator(quiet)).to_be_focused()
    visible_focus(p)
    assert 'Mood=Quiet' in p.url
    if drawer:
        tab_to(p, '#drawerApply')
        p.keyboard.press('Enter')
        expect(trigger).to_be_focused()
        visible_focus(p)
        p.keyboard.press('Enter')
        tab_to(p, quiet)
        p.keyboard.press('Space')
        p.keyboard.press('Escape')
        expect(trigger).to_be_focused()
        visible_focus(p)
        assert 'Mood=Quiet' not in p.url
    position = p.url
    p.locator('#libSearch').press('ArrowDown')
    first = p.locator('.lOpen').first
    expect(first).to_be_focused()
    visible_focus(p)
    p.keyboard.press('Enter')
    p.locator('.pfExamples[data-active=anchor]').wait_for()
    p.go_back()
    expect(first).to_be_focused()
    visible_focus(p)
    assert p.url == position
    p.close()
    print(width, height, 'large text' if large else 'standard', 'passed')


def reflow(browser):
    p = visit(browser, 1120, 640)
    p.locator(quiet).press('Space')
    p.set_viewport_size(dict(width=520, height=320))
    expect(p.locator('.showFacets')).to_be_focused()
    visible_focus(p)
    p.keyboard.press('Enter')
    p.locator(quiet).press('Space')
    p.set_viewport_size(dict(width=1120, height=640))
    p.keyboard.press('Escape')
    expect(p.locator('#libFacets .lGroup summary').first).to_be_focused()
    visible_focus(p)
    p.close()
    print('Reflow between filter controls passed')


def early_blur(browser):
    # CSS may hide the sidebar and clear its focus before the resize event.
    p = visit(browser, 1120, 640)
    p.locator(quiet).press('Space')
    expect(p.locator(quiet)).to_be_focused()
    sheet = p.add_style_tag(content="""
        .libBody>#libFacets {display:none}
        [data-view=directory] .showFacets {display:inline-flex}
    """)
    expect(p.locator('.showFacets')).to_be_focused()
    visible_focus(p)
    sheet.evaluate('el=>el.remove()')
    expect(p.locator('#libFacets .lGroup summary').first).to_be_focused()
    visible_focus(p)
    p.locator('#libSearch').focus()
    p.set_viewport_size(dict(width=520, height=320))
    expect(p.locator('.showFacets')).to_be_visible()
    expect(p.locator('#libSearch')).to_be_focused()
    p.close()
    print('Early loss of focus and unrelated search focus passed')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for args in [(1024,600),(390,736),(640,360),(320,568,True),(1024,600,True)]:
            check(browser, *args)
        reflow(browser)
        early_blur(browser)
        assert not errors, errors
    finally:
        browser.close()
