"""Check demand loading, aligned details, descriptions and keyboard access in six galleries."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json, sys

root = Path(__file__).resolve().parents[1]
target = sys.argv[1] if len(sys.argv)>1 else (root/'index.html').as_uri()
offline = target.startswith('file:')
out = root / '_local/verification/detail-pairs'
out.mkdir(parents=True, exist_ok=True)
examples = json.loads((root/'catalog/examples.json').read_text('utf8'))
keys = ['manual','filete','marquetry','illuminate','punch-card','panel']
errors = []


def trial(browser, width):
    p = browser.new_page(offline=offline, viewport=dict(width=width,height=822), reduced_motion='reduce')
    p.set_default_timeout(8500 if offline else 30000)
    requests = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('request', lambda req: requests.append(req.url))
    box = p.locator('.pfExamples')
    entry = box.locator('.pfDetailPair')
    button = entry.locator('summary')
    for key in keys:
        requests.clear()
        url = target+'#style/'+key+'/example-miss'
        p.goto(url)
        p.locator('.pfExamples[data-active=miss][data-picture=ready]').wait_for()
        assert p.url == url
        assert not entry.locator('img').count()
        assert not any('/'+key+'/repair.webp' in u for u in requests)
        button.press('Enter')
        expect(button).to_be_focused()
        figures = entry.locator('figure')
        expect(figures).to_have_count(2)
        shots = figures.locator('img')
        assert shots.evaluate_all('els=>Promise.all(els.map(el=>el.decode().then(()=>el.naturalWidth>900))).then(vals=>vals.every(Boolean))')
        assert shots.evaluate_all("els=>els.map(e=>e.getAttribute('src'))")==['assets/examples/'+key+'/'+name+'.webp' for name in ['miss','repair']]
        assert entry.locator('figcaption b').all_inner_texts()==['Miss','Repair']
        captions = entry.locator('figcaption').all_inner_texts()
        assert captions[0].removeprefix('Miss').strip() != captions[1].removeprefix('Repair').strip()
        dataset = examples[key]
        for sample in dataset['examples'][-2:]:
            for field in ['credit','rights']:
                assert sample.get(field,dataset[field]) in entry.inner_text()
        assert p.url==url
        sizes = entry.locator('figure>div').evaluate_all("""els=>els.map(b=>{
          const r=b.getBoundingClientRect(),a=b.firstElementChild.getBoundingClientRect()
          return [Math.round(r.width),Math.round(r.height),Math.round(a.width),Math.round(a.height),
            Math.round(a.x-r.x),Math.round(a.y-r.y),a.left<=r.left && a.right>=r.right && a.top<=r.top && a.bottom>=r.bottom]
        })""")
        assert len(sizes)==2 and sizes[0][0]>90 and sizes[0][-1] and sizes[1][-1],sizes
        assert all(abs(a-b)<=1 for a,b in zip(*sizes)),sizes
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1 && modal.scrollWidth<=modal.clientWidth+1')
        entry.screenshot(path=out/f'{key}-{width}.png')
        button.press('Space')
        expect(figures.first).to_be_hidden()
        button.press('Enter')
        expect(figures).to_have_count(2)
        p.locator('[data-act=pfExample][data-id=repair]').press('Enter')
        p.locator('.pfExamples[data-active=repair][data-picture=ready]').wait_for()
        assert entry.count()==1 and not entry.locator('img').count()
        button.press('Enter')
        expect(figures).to_have_count(2)
        p.locator('[data-act=pfExample][data-id=anchor]').press('Enter')
        p.locator('.pfExamples[data-active=anchor][data-picture=ready]').wait_for()
        assert not entry.count()
    p.goto(target+'#style/op-art/example-repair')
    p.locator('.pfPatternAlt').wait_for()
    assert not entry.count() and not box.locator('.pfExampleArt').is_visible()
    assert not any(u.startswith('http') and (offline or not u.startswith(target)) for u in requests)
    p.close()
    print(width, 'passed six pairs, lazy requests, stable link, credit, keyboard and hidden pattern')


def recovery(browser):
    p=browser.new_page(offline=True)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(8000)
    cdp=p.context.new_cdp_session(p)
    cdp.send('Network.enable')
    cdp.send('Network.setCacheDisabled', {'cacheDisabled':True})
    cdp.on('Fetch.requestPaused', lambda event: cdp.send('Fetch.failRequest',dict(requestId=event['requestId'],errorReason='Failed')))
    cdp.send('Fetch.enable', {'patterns':[{'urlPattern':'*/filete/repair.webp'}]})
    p.goto(target+'#style/filete/example-miss')
    p.locator('.pfExamples[data-active=miss][data-picture=ready]').wait_for()
    pair=p.locator('.pfDetailPair')
    toggle=pair.locator('summary')
    toggle.press('Space')
    expect(pair.get_by_role('status')).to_contain_text('Detail unavailable')
    assert pair.locator('img').count()==0
    assert p.locator('.pfExampleArt').is_visible()
    cdp.send('Fetch.disable')
    toggle.press('Space')
    toggle.press('Space')
    expect(pair.locator('img')).to_have_count(2)
    expect(pair.get_by_role('status')).to_be_empty()
    assert pair.locator('img').evaluate_all('els=>els.every(img=>img.complete && img.naturalWidth>0)')
    p.close()
    print('Missing counterpart leaves the original in place. Retry passed.')


with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        for width in [320,390,768,1440]:
            trial(browser,width)
        if offline:
            recovery(browser)
        assert not errors,errors
    finally:
        browser.close()
