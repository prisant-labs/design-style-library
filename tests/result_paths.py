"""Search both sides of a linked picture and reach useful results without a mouse."""
import sys
from pathlib import Path
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright

from guide_counts import PICTURE_COUNT, guides, works


root = (sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1].as_uri()).rstrip('/') + '/'
work = 'cma-152490'  # Night Rain at Karasaki, the source for Rain Screen.
study = 'night-rain'
title = 'Night Rain at Karasaki'
other = 'cma-97313'  # Night Rain on the Karasaki Pine, a different print.
pictures = {g['key']: g['art'].get('work', g['key']) for g in guides}


def visit(p, view='directory', **filters):
    p.goto(root + view + '.html#view?' + urlencode({'set': 'all', **filters}, doseq=True))
    p.wait_for_selector('#libSearch')


def visible(p):
    keys = p.locator('.lGrid .lOpen,.pinGrid .lOpen,.lRows .rowName').evaluate_all(
        'nodes => nodes.map(n => n.dataset.id || n.dataset.value)')
    assert len(keys) == len({pictures.get(k, k) for k in keys}), 'A picture appeared twice'
    assert sorted(keys) == sorted(p.evaluate('queue.map(g=>g.key)'))
    return keys


def amount(p):
    return int(p.locator('#lAmount').text_content().split()[0].replace(',', ''))


def linked(p):
    for view in ('directory', 'wall', 'catalog'):
        visit(p, view, q=title)
        keys = visible(p)
        assert {work, other} <= set(keys), (view, title, keys)
        assert amount(p) == len(keys)
        field = p.locator('#libSearch')
        field.fill('Rain Screen')
        assert study in visible(p) and work not in visible(p)
        field.fill('Circular Landscape')
        assert 'moon-window' in visible(p) and other not in visible(p)
        field.fill('Hiroshige')
        assert work in visible(p)
        field.fill(title)
        p.reload()
        assert work in visible(p) and field.input_value() == title
    # A source-only swatch must still find the print behind the study.
    visit(p, q=title, Hue='Brown')
    assert work in visible(p)
    visit(p, q=title, Source='Object study')
    assert work not in visible(p)
    visit(p, q=title, Source='Museum original')
    assert {work, other} <= set(visible(p))
    visit(p, q=title, omit='karasaki')
    assert not visible(p) and not amount(p)


def titles(p):
    # The maker or description can match on both records. Prefer the named title.
    visit(p, q='Brocade')
    museum = 'cma-108099'  # Brocade, source for Kimkhwab Brocade.
    keys = visible(p)
    assert museum in keys and 'brocade' not in keys, ('Brocade', keys)
    p.fill('#libSearch', 'Kimkhwab Brocade')
    keys = visible(p)
    assert 'brocade' in keys and museum not in keys, ('Kimkhwab Brocade', keys)
    p.locator('#libList [data-act=save][data-id=brocade]').first.press('Enter')
    visit(p, saved=1, q='Brocade')
    assert visible(p) == ['brocade'] and amount(p) == 1
    visit(p, saved=1, q='Brocade', Source='Museum original')
    assert not visible(p) and not amount(p)


def all_titles(p):
    visit(p, 'catalog')
    report = p.evaluate("""() => {
        const field = document.getElementById('libSearch')
        const records = guides.filter(g=>g.art?.work).flatMap(g=>[g,item(g.art.work)])
        const missing = [], repeated = []
        for (const record of records) {
            field.value = record.name
            field.dispatchEvent(new Event('input',{bubbles:true}))
            const ids = queue.map(v=>v.art?.work||v.key)
            if(new Set(ids).size!==ids.length) repeated.push(record.name)
            if(!queue.includes(record)) missing.push(record.name)
        }
        return {checked:records.length, missing, repeated}
    }""")
    assert report['checked'] == 2 * sum('work' in g['art'] for g in guides)
    assert not report['missing'] and not report['repeated'], report
    print('Verified both titles for', report['checked']//2, 'linked pictures.')


def counts(p):
    visit(p, 'catalog')
    assert amount(p) == len(visible(p)) == PICTURE_COUNT
    visit(p)
    studies = {g['art']['work'] for g in guides if 'work' in g['art']}
    for value, count in [('Museum original', len(works)), ('Object study', len(studies))]:
        selector = f'.lCheck:has([data-check="Source|{value}"]) small'
        shown = int(p.locator(selector).first.text_content())
        assert shown == count, (value, shown, count)
        visit(p, Source=value)
        assert amount(p) == count
        assert all((key in pictures) == (value == 'Object study') for key in visible(p))
        visit(p)
    # A single image can have both records. Shared facet values count it only once.
    visit(p, Source=['Museum original', 'Object study'])
    assert amount(p) == len(works)
    for group in ('Light', 'Detail', 'Contrast'):
        options = p.locator(f'[data-group="{group}"] .lCheck').evaluate_all(
            'labels => labels.map(n=>[n.querySelector("span").textContent,+n.querySelector("small").textContent])')
        assert len(options) == 3
        for value, count in options:
            visit(p, Source=['Museum original', 'Object study'], **{group: value})
            assert amount(p) == count, (group, value, count, amount(p))
        visit(p, Source=['Museum original', 'Object study'])


def jump(p, field, query, selector, skip=False):
    p.fill(field, query)
    if skip:
        p.keyboard.press('Tab')
        p.keyboard.press('Enter')
    else:
        p.keyboard.press('ArrowDown')
    current = p.evaluate('document.activeElement.outerHTML.slice(0, 180)')
    assert p.evaluate('s => document.activeElement.matches(s)', selector), (query, current)


def suggestions(p):
    p.set_viewport_size({'width': 320, 'height': 640})
    for page, field in [('index', '#query'), ('directory', '#libSearch')]:
        p.goto(root + page + '.html')
        jump(p, field, 'Art Decco', '[data-act=correctSearch]')
        p.keyboard.press('Enter')
        assert p.input_value(field) == 'Art Deco'
        jump(p, field, 'furniture design', '.projectSuggestion a', skip=True)
        jump(p, field, 'tenebrism', '[data-act=lookup]')
        p.keyboard.press('Enter')
        p.wait_for_selector('#indexRows')
        assert p.input_value('#query') == 'tenebrism'


def term(p):
    p.set_viewport_size({'width': 320, 'height': 640})
    p.goto(root + 'index.html')
    for skip in (False, True):
        jump(p, '#query', 'drypoint', '.wordHint', skip)
        assert not p.evaluate('queue.length')
        p.keyboard.press('Enter')
        p.wait_for_selector('dialog[open] .studyFull')
        p.keyboard.press('Escape')
        assert p.input_value('#query') == 'drypoint'
    # Aquatint has a guide and a picture-index entry. The guide still comes first.
    jump(p, '#query', 'aquatint', '#results .card .cover')
    assert p.locator('.wordHint').count() and p.evaluate('queue.length') == 1


def main():
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            for case in (linked, titles, all_titles, counts, term, suggestions):
                p = browser.new_page(offline=root.startswith('file:'), reduced_motion='reduce',
                                     viewport={'width': 1400, 'height': 900})
                p.set_default_timeout(5500 if root.startswith('file:') else 30000)
                p.on('pageerror', lambda err: errors.append(str(err)))
                try:
                    case(p)
                    print('Passed', case.__name__)
                except AssertionError as exc:
                    print('Failed', case.__name__, str(exc))
                    errors.append(case.__name__)
                finally:
                    p.context.close()
        finally:
            browser.close()
    assert not errors, errors
    print('Linked pictures, facet counts and keyboard search recovery passed.')


if __name__ == '__main__':
    main()
