"""Reloading an open public example should keep its place in browser history."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / 'index.html').as_uri()


def reload_sample(p):
    p.locator('#picModes').wait_for()
    assert p.url.endswith('#picture/rain')
    length = p.evaluate('history.length')
    for _ in range(2):
        p.reload()
        p.locator('#picModes').wait_for()
        assert p.url.endswith('#picture/rain')
        assert p.evaluate('history.length') == length
        assert p.evaluate('Object.keys(history.state)') == ['picVisit']


def check(browser, width, errors):
    p = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width': width, 'height': 850})
    p.set_default_timeout(8500)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    p.goto(url + '#saved')
    p.goto(url + '#picture/rain')
    reload_sample(p)
    p.go_back()
    p.locator('#pictureSearch').wait_for(state='hidden')
    assert p.url.endswith('#explore')
    p.go_back()
    p.wait_for_url('**#saved')
    p.goto(url + '#style/cma-152490')
    p.locator('#modal [data-act=picture]').press('Enter')
    reload_sample(p)
    p.go_back()
    p.locator('dialog[open] [data-act=share][data-id=cma-152490]').wait_for()
    assert p.url.endswith('#style/cma-152490')
    p.go_forward()
    p.locator('#picModes').wait_for()
    assert p.url.endswith('#picture/rain')
    p.close()


if __name__ == '__main__':
    failures = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            for w in (390, 1366):
                check(browser, w, failures)
            assert not failures, failures
        finally:
            browser.close()
    print('Sample reload and return from a linked museum work passed offline.')
