"""Back from filtered works and terms should stay in the results even without paging."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1].as_uri() + '/'
work = 'cma-152490'
term = 'aat-300053242'


def quick_tab(browser, width, key, errors):
    """The next key after Escape belongs to the results, even before Back finishes."""
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width': width, 'height': 850})
    try:
        p.set_default_timeout(6000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
        p.goto(base + 'index.html#explore')
        p.fill('#query', 'Risograph')
        card = p.locator('.cover[data-id=riso]').first
        card.press('Enter')
        p.locator('dialog[open] .pinProfile>summary').press('Enter')
        # Hold only the request. Release it through the original browser method.
        p.evaluate("""() => {
            const back = history.back.bind(history)
            history.back = () => {
                history.back = back
                window.finishReturn = back
            }
        }""")
        p.keyboard.press('Escape')
        p.wait_for_function("() => !modal.open && !!window.finishReturn && !!history.state?.flowDetail")
        p.keyboard.press(key)
        assert card.evaluate("""el => {
            window.nextResult = document.activeElement
            return nextResult !== el && nextResult !== document.body
        }""")
        p.evaluate("() => window.finishReturn()")
        p.wait_for_function("() => !!history.state?.flowAt")
        assert p.evaluate("() => document.activeElement === window.nextResult"), (width, key)
        assert p.input_value('#query') == 'Risograph'
        p.go_forward()
        p.locator('dialog[open] .pinProfile>summary').wait_for()
        p.go_back()
        p.wait_for_function("() => !modal.open && !!history.state?.flowAt")
        assert card.evaluate('el => el === document.activeElement')
    finally:
        p.close()


def results(browser, width, view, errors, grid=False, arrow=False):
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width': width, 'height': 850})
    p.set_default_timeout(6000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    p.goto(base + view + '.html#saved')
    if view == 'index' and not grid:
        p.goto(base + 'index.html#index')
        field = '#query'
        key = term
        button = '#indexRows .term .name[data-id="' + key + '"]'
        query = 'aquatint'
    elif grid:
        p.goto(base + 'index.html#explore')
        p.locator('[data-act=section][data-id=works]').first.press('Enter')
        field = '#query'
        key = work
        button = '#results .cover[data-id="' + key + '"]'
        query = 'Night Rain at Karasaki'
    else:
        p.goto(base + view + '.html#view?set=works')
        field = '#libSearch'
        key = work
        button = ('#libList .rowName[data-value="' + key + '"]' if view == 'catalog'
                  else '#libList .lOpen[data-id="' + key + '"]')
        query = 'Night Rain at Karasaki'
    p.fill(field, query)
    p.locator(button).first.wait_for()
    assert not p.locator('main .flowTop').count()
    address = p.url
    length = p.evaluate('history.length')
    if view == 'catalog':
        p.locator(button).first.press('Shift+ArrowRight')
        assert not p.locator('dialog[open]').count()
    p.locator(button).first.press('ArrowRight' if arrow or view == 'catalog' and width >= 800 else 'Enter')
    p.locator('dialog[open] [data-act=share][data-id="' + key + '"]').wait_for()
    assert p.url == address
    assert p.evaluate('history.length') == length + 1, (view, width)
    assert p.evaluate('Object.keys(history.state)') == ['flowDetail']
    p.go_back()
    p.locator('dialog[open]').wait_for(state='hidden')
    assert p.evaluate('!!history.state?.flowAt')
    assert p.url == address and p.input_value(field) == query
    assert p.locator(button).first.evaluate('el=>el===document.activeElement')
    p.go_forward()
    record = p.locator('dialog[open] [data-act=share][data-id="' + key + '"]')
    record.wait_for()
    tool = 'dialog [data-act=useTerm]' if key == term else 'dialog a[href^="#lesson/cabinet"]'
    p.locator(tool).press('Enter')
    p.wait_for_url('**#mixer' if key == term else '**#lesson/cabinet/**')
    p.go_back()
    record.wait_for()
    assert p.input_value(field) == query
    assert query not in p.evaluate('JSON.stringify(history.state)')
    with p.expect_event('framenavigated', predicate=lambda frame: frame == p.main_frame):
        p.keyboard.press('Escape')
    assert p.evaluate('!modal.open && !!history.state?.flowAt')
    assert p.url == address and p.input_value(field) == query
    p.go_back()
    p.wait_for_url('**#saved')
    assert p.evaluate("page==='saved'")
    p.close()


if __name__ == '__main__':
    failures = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            for w in (390, 1366):
                for key in ('Tab', 'Shift+Tab'):
                    quick_tab(browser, w, key, failures)
                if w == 390:
                    results(browser, w, 'catalog', failures, arrow=True)
                results(browser, w, 'index', failures, grid=True)
                for library in ('directory', 'wall', 'catalog', 'index'):
                    results(browser, w, library, failures)
            assert not failures, failures
        finally:
            browser.close()
    print('Short filtered result dialogs return to the selected row with Back and Forward.')
