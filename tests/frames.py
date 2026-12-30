"""Reviewed picture framing, descriptive text and the relationship to a study."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else Path.cwd().as_uri() + '/'
data = {k: json.loads(Path('catalog/'+f+'.json').read_text('utf8')) for k,f in [('guides','guides'), ('works','objects')]}
items = [w for w in data['works'] if 'alt' in w]
assert {'cma-152989','cma-166699','cma-153015','cma-131365'} <= {w['key'] for w in items}
assert all(w['alt'].strip() and w['alt'] != w['name'] for w in items)
assert {'cma-152989','cma-131365'} <= {w['key'] for w in items if w.get('wholeCard')}
unreviewed = next((w for w in data['works'] if not w.get('alt') and w['accession'].strip()), None)
reviewed = {'gothic-chair':'rule', 'architectural-cutaway':'exercise', 'imari-porcelain':'refs', 'grisaille-gold':'refs'}
failures = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=base.startswith('file:'),reduced_motion='reduce')
        p.on('pageerror',lambda e:failures.append(str(e)))
        address = base+'index.html'
        for width in (320,1400):
            p.set_viewport_size({'width':width,'height':940})
            p.goto('about:blank')
            p.goto(address)
            p.locator('[data-act=section][data-id=works]').press('Enter')
            for o in items + ([unreviewed] if unreviewed else []):
                p.locator('#query').fill(o['accession'])
                card=p.locator('.card .cover[data-id="'+o['key']+'"]').first
                card.wait_for()
                card.hover()
                pic=card.locator('img')
                pic.evaluate('e=>e.decode()')
                assert pic.get_attribute('alt')==o.get('alt',o['name'])
                assert pic.evaluate('e=>getComputedStyle(e).objectFit')==('contain' if o.get('wholeCard') else 'cover')
                if o.get('wholeCard'):
                    assert card.locator('.art').evaluate('e=>getComputedStyle(e).transform')=='none'
                card.press('Enter')
                modal=p.locator('#modal')
                focus=modal.locator('.museum').first
                focus.wait_for()
                assert focus.get_attribute('alt')==o.get('alt',o['name'])
                assert o['credit'] in modal.inner_text()
                assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
                p.keyboard.press('Escape')
                modal.wait_for(state='hidden')
                # Escape also steps Back, just after the record closes. Opening an
                # address before that lands would close the guide it opens.
                p.wait_for_function("()=>!modal.open && !history.state?.flowDetail")
            for key,field in reviewed.items():
                p.goto(address+'#style/'+key)
                p.locator('.pfIntro h1').wait_for()
                g=next(g for g in data['guides'] if g['key']==key)
                assert p.locator('.pfIntro h1').inner_text()==g['name']
                body=p.locator('#modal').text_content()
                if field=='refs':
                    assert p.locator('.pfRefs .sourceLook').all_text_contents()==[r['note'] for r in g['refs']]
                    assert p.locator('.pfRefs a').evaluate_all('a=>a.map(e=>e.href)')==[r['url'] for r in g['refs']]
                else:
                    assert g[field] in body,key
                assert p.evaluate('modal.scrollWidth<=modal.clientWidth+1')
                p.keyboard.press('Escape')
                p.locator('#modal').wait_for(state='hidden')
        assert not failures,failures
        print('Passed reviewed picture descriptions, hover framing, full records and guide sources at 320 and 1400 px.')
    finally:
        browser.close()
