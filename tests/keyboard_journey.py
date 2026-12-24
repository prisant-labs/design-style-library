"""Exercise filtered libraries through a profile, Mixer and back with keyboard input."""
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = (sys.argv[1] if len(sys.argv) > 1 else root.as_uri()).rstrip('/') + '/'
local = base.startswith('file:')
out = root / '_local' / 'verification'
out.mkdir(parents=True, exist_ok=True)
route = '#view?set=guides&Features=Five+examples'
errors = []


def open_library(browser, view, width, height, scale=1):
    p = browser.new_page(offline=local, reduced_motion='reduce', device_scale_factor=scale,
                         viewport={'width': width, 'height': height})
    p.set_default_timeout(5000 if local else 30000)
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.on('request', lambda req: errors.append(req.url) if req.url.startswith('http') and not req.url.startswith(base) else None)
    p.goto(base + view + '.html' + route)
    p.wait_for_selector('.rowName' if view == 'catalog' else '.lOpen')
    p.keyboard.press('/')
    focused(p, '#libSearch')
    p.keyboard.press('ArrowDown')
    focused(p, '.rowName' if view == 'catalog' else '.lOpen')
    return p


def focused(p, selector):
    # Native focus, a visible focus ring and an unobscured center are separate conditions.
    p.wait_for_function("""s => {
        const e = document.activeElement
        if(!e.matches(s) || !e.matches(':focus-visible')) return false
        const r = e.getBoundingClientRect()
        const c = getComputedStyle(e.matches('.flowToggle input') ? e.nextElementSibling : e.closest('.search') || e)
        const hit = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2)
        const within = node => !node || node.scrollWidth <= node.clientWidth+1
        return e.contains(hit) && c.outlineStyle !== 'none' && within(document.documentElement) &&
               within(document.querySelector('.pfPage[open]'))
    }""", arg=selector)


def tab_to(p, selector, backwards=False):
    for _ in range(60):
        if p.evaluate('s => document.activeElement.matches(s)', selector):
            focused(p, selector)
            return
        p.keyboard.press('Shift+Tab' if backwards else 'Tab')
        assert p.evaluate("() => document.activeElement.closest('dialog[open]') !== null")
    raise AssertionError('Did not reach ' + selector)


def journey(browser, view, width, height, scale=1, full=False):
    p = open_library(browser, view, width, height, scale)
    press = p.keyboard.press
    name = f'journey-{view}-{width}'
    row = view == 'catalog'
    if row and width >= 800:
        press('Tab')
        press('Tab')
        focused(p, '.lRow [data-act=detail]')
    origin = '.rowName' if row and width < 800 else '.lRow [data-act=detail]' if row else '.lOpen'
    key = p.evaluate('() => document.activeElement.dataset.id || document.activeElement.dataset.value')
    start = p.url
    press('Enter')
    modal = p.locator('.pfPage[open]')
    expect(modal).to_be_visible()
    assert modal.evaluate("m => m.matches(':modal')") == (width < 1120)
    assert modal.evaluate("m => getComputedStyle(m).animationName") == 'none'
    if row:
        tab_to(p, '[data-act=pfJump][data-id=examples]')
        press('Enter')
    focused(p, '[data-act=pfExample][data-id=anchor]')
    press('End')
    focused(p, '[data-act=pfExample][data-id=repair][aria-pressed=true]')
    p.wait_for_selector('.pfExamples[data-active=repair][data-picture=ready]')
    note = p.locator('.pfExampleNote[aria-live=polite][aria-atomic=true]')
    assert note.locator('h3').inner_text() in p.locator(':focus').get_attribute('aria-label')
    assert note.locator('p').inner_text()
    p.screenshot(path=out / f'{name}-repair.png')

    if width == 1320:
        for w, h, wide in [(640, 410, True), (width, height, False)]:
            p.set_viewport_size({'width': w, 'height': h})
            p.wait_for_function("v => document.querySelector('.pfPage').matches(':modal') === v", arg=wide)
            focused(p, '[data-act=pfExample][data-id=repair][aria-pressed=true]')
    if full:
        tab_to(p, '.pfBar [data-act=save]', backwards=True)
        press('Enter')
    else:
        press('s')
    expect(p.locator('dialog[open] #status[role=status]')).to_have_text('Saved to your collection')
    expect(p.locator('dialog[open] [data-act=save].saved')).to_be_visible()
    if full:
        tab_to(p, '.pfSize', backwards=True)
        press('Enter')
        focused(p, '.pfSize')
        assert modal.evaluate("m => m.matches(':modal')")
        assert p.locator('.pfExamples').get_attribute('data-active') == 'repair'
    apply = '.pfLaunch [data-act=remix]'
    tab_to(p, apply, backwards=not full)
    guide = p.locator('.pfIntro h1').inner_text()
    press('Enter')
    focused(p, 'main h1')
    assert p.url.endswith('#mixer')
    heading = p.locator('main .title h1')
    expect(heading).to_have_accessible_name('Style mixer')
    description = heading.get_attribute('aria-description')
    assert description.startswith(guide + ' applied · ')
    expect(heading).to_have_accessible_description(description)
    p.screenshot(path=out / f'{name}-mixer.png')
    press('Tab')
    focused(p, 'main .title button')

    # Headless Chromium exposes browser Back and Forward via the history API.
    p.go_back()
    focused(p, apply)
    assert p.url == start
    assert p.locator('.pfExamples').get_attribute('data-active') == 'repair'
    assert modal.evaluate("m => m.matches(':modal')") == (full or width < 1120)
    p.screenshot(path=out / f'{name}-returned.png')
    press('Escape')
    focused(p, origin)
    assert p.url == start and not modal.count()
    assert p.evaluate('() => document.activeElement.dataset.id || document.activeElement.dataset.value') == key
    expect(p.locator('#libList .bookmark.saved[data-id="' + key + '"]').first).to_be_visible()
    p.go_forward()
    focused(p, apply)
    press('Escape')
    focused(p, origin)
    print(name, 'passed')
    p.close()


def paging(browser, view):
    p = open_library(browser, view, 320, 535)
    press = p.keyboard.press
    top = p.locator('.flowTop input')
    count = p.locator('.flowTop progress')
    initial = int(count.get_attribute('value'))
    press('Shift+Tab')
    focused(p, '.flowTop input')
    assert not top.is_checked()
    press('Space')
    assert top.is_checked()
    press('Space')
    assert not top.is_checked()
    press('Shift+Tab')
    focused(p, '[data-flow-end]')
    press('Enter')
    focused(p, '.flowMore button')
    press('Tab')
    focused(p, '.flowEnd input')
    press('Tab')
    focused(p, 'footer a')
    assert int(count.get_attribute('value')) == initial
    p.screenshot(path=out / f'journey-{view}-footer.png')
    press('Shift+Tab')
    focused(p, '.flowEnd input')
    press('Space')
    focused(p, '.lOpen')
    assert top.is_checked() and int(count.get_attribute('value')) > initial
    print(view, 'paused paging, footer and resume passed')
    p.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        print('Chromium', browser.version)
        journey(browser, 'directory', 1320, 860)
        journey(browser, 'directory', 1160, 410, full=True)
        journey(browser, 'directory', 640, 410, scale=2)  # 1280 x 820 at 200% equivalent layout
        journey(browser, 'wall', 320, 560)
        journey(browser, 'catalog', 320, 560)
        journey(browser, 'catalog', 1280, 760, full=True)
        paging(browser, 'directory')
        paging(browser, 'wall')
        assert not errors, errors
    finally:
        browser.close()
