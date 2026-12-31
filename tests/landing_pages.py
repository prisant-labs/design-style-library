"""Check each homepage against this checkout's catalog and actual Tools view."""
import re
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'labs/landing-pages'
HOME = ('folio', 'bench', 'brief')
LIGHT = ('studio', 'color', 'look', 'trips')
PAGES = (*HOME, *LIGHT, 'index', 'credits', 'earlier')


def catalog(name):
    return json.loads((ROOT / 'catalog' / (name + '.json')).read_bytes())


def check_counts():
    guides = catalog('guides')
    examples = catalog('examples')
    assert set(examples) == {g['key'] for g in guides}
    sizes = [len(group['examples']) for group in examples.values()]
    assert set(sizes) == {5}
    expected = [len(guides), sum(sizes), len(catalog('pairs'))]
    stale = {}
    for home in HOME:
        text = (LAB / (home + '.html')).read_text('utf8')
        visible = [int(n.replace(',', '')) for n in re.findall(r'<(?:b|span) data-old="[^"]+">([\d,]+)<', text)]
        if visible != expected:
            stale[home] = visible
    assert not stale, ('Static lab edition mismatch', expected, stale)
    return expected


def tools_from_app(context):
    page = context.new_page()
    try:
        page.goto((ROOT / 'index.html').as_uri() + '#tools')
        page.locator('#toolSearch').wait_for()
        def keys():
            names = page.locator('.tkGo').evaluate_all('rows=>rows.map(a=>a.dataset.tool).sort()')
            assert len(names) == len(set(names))
            return names
        actual = page.locator('.tkGo').evaluate_all(
            'rows => Object.fromEntries(rows.map(a => [a.dataset.tool, a.href || location.href]))')
        assert sorted(actual) == keys()
        outputs = {}
        choices = page.locator('#toolOutput option').evaluate_all('opts=>opts.map(x=>x.value)')
        for choice in choices:
            if choice in ('', 'All'):
                continue
            page.select_option('#toolOutput', value=choice)
            outputs[choice] = keys()
        assert outputs and actual
        page.wait_for_load_state('networkidle')
        return actual, outputs
    finally:
        page.close()


def controls(page, enabled, actual, outputs):
    def keys():
        return page.locator('[data-tool]:visible').evaluate_all('rows=>rows.map(a=>a.dataset.tool).sort()')
    assert page.locator('.finder').is_visible() == enabled
    links = page.locator('[data-tool]').evaluate_all(
        'rows => Object.fromEntries(rows.map(a => [a.dataset.tool, a.href]))')
    assert links == actual and keys() == sorted(actual)
    counts = page.locator('.counts b').all_text_contents()
    assert counts[2:] == [f"{len(catalog('objects')):,}", f"{len(catalog('lexicon')):,}", str(len(actual))]
    if not enabled:
        return 0
    opts = page.locator('#format option').evaluate_all('opts=>opts.map(x=>x.value).filter(Boolean).sort()')
    assert opts == sorted(outputs), (opts, sorted(outputs))
    for label, wanted in outputs.items():
        page.select_option('#format', value=label)
        assert keys() == wanted, ('Lab output mismatch', page.url, label, wanted, keys())
    page.fill('.finder input', 'invalid %#/><')
    assert not keys()
    page.locator('.finder button').press('Enter')
    assert keys() == sorted(actual) and page.locator('.finder input').evaluate('i=>i===document.activeElement')
    return len(outputs)


def study(page, name, enabled, actual, outputs, totals):
    sized = page.locator('.shelves summary').all_text_contents()
    expected = [*totals[:2], len(catalog('objects')), len(actual)]
    assert [int(s.split()[0].replace(',', '')) for s in sized] == expected
    choices = page.locator('[data-switch] input')
    visible = page.locator('[data-panel]:visible')
    keys = choices.evaluate_all('els=>els.map(e=>e.value)')
    assert len(keys) == {'studio': 4, 'color': 8, 'look': 3, 'trips': 3}[name]
    assert page.locator('[data-switch]').is_visible() == enabled
    assert visible.count() == (1 if enabled else len(keys))
    if enabled:
        for i, key in enumerate(keys):
            if i:
                choices.nth(i - 1).press('ArrowRight')
            assert visible.get_attribute('data-panel') == key
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    if name == 'studio':
        page.locator('.files summary').press('Enter')
        links = page.locator('[data-entry]').evaluate_all(
            'els=>Object.fromEntries(els.map(a=>[a.dataset.entry,a.href]))')
        assert links == actual
        if enabled:
            for choice, result in outputs.items():
                page.select_option('.files select', value=choice)
                matches = page.locator('[data-entry]:visible').evaluate_all(
                    'els=>els.map(a=>a.dataset.entry).sort()')
                assert matches == result, (choice, matches, result)
            return len(outputs)
        assert page.locator('[data-entry]:visible').count() == len(actual)
    if name == 'color':
        for key in keys:
            panel = page.locator(f'[data-panel="{key}"]')
            assert panel.locator('.swatch-set a').count() == 3
            assert panel.locator('.link').get_attribute('href').endswith('&Hue=' + key)
    if name == 'look':
        slider = page.locator('input[type=range]')
        if enabled:
            for key, split in [('End', '100%'), ('Home', '0%')]:
                slider.last.press(key)
                assert slider.last.get_attribute('aria-valuetext').startswith(split)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        else:
            assert page.locator('.comparison img:visible').count() == 2 * len(keys)
    if name == 'trips':
        assert page.locator('.stop').count() == 5 * len(keys)
        visible.first.locator('.stop summary').nth(1).press('Enter')
        assert visible.first.locator('.stop .link').nth(1).is_visible()
    return 0


def check_credit_focus(page):
    # Use ordinary tabbing. Centering the link would hide clipped outlines.
    links = page.locator('p:has(> a[href^="https://clevelandart.org/art/"]) > a.line')
    count = links.count()
    assert count
    for _ in range(page.locator('a').count() + 1):
        page.keyboard.press('Tab')
        if links.first.evaluate('a => a === document.activeElement'):
            break
    else:
        raise AssertionError('Museum credits unreachable by keyboard')

    for step in range(2 * count - 1):
        if step:
            page.keyboard.press('Tab' if step < count else 'Shift+Tab')
        index = step if step < count else 2 * count - 2 - step
        link = links.nth(index)
        assert link.evaluate('a => a === document.activeElement')
        bounds = link.evaluate(r'''a => {
            const box = a.getBoundingClientRect(), style = getComputedStyle(a);
            const gap = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
            const visible = a.matches(':focus-visible') && style.outlineStyle !== 'none'
                && box.left >= gap && box.right + gap <= innerWidth
                && box.top >= gap && box.bottom + gap <= innerHeight;
            const overlap = [];
            for (const node of a.parentNode.childNodes) {
                const text = node.textContent;
                if (node === a || !text.trim()) continue;
                const range = new Range();
                range.selectNodeContents(node);
                if (node.nodeType === Node.TEXT_NODE) {
                    range.setStart(node, text.search(/\S/));
                    range.setEnd(node, text.trimEnd().length);
                }
                for (const r of range.getClientRects()) {
                    const dx = Math.min(r.right, box.right + gap) - Math.max(r.left, box.left - gap);
                    const dy = Math.min(r.bottom, box.bottom + gap) - Math.max(r.top, box.top - gap);
                    if (dx > 0.1 && dy > 0.1) overlap.push([text.trim().slice(0, 18), dx, dy]);
                }
            }
            return {visible, overlap, target: box.height >= 44 && box.width >= 44};
        }''')
        assert bounds['visible'] and bounds['target'] and not bounds['overlap'], (index, bounds)


def check():
    totals = check_counts()
    visits = filters = 0
    problems = []
    def watch(page):
        page.on('pageerror', lambda e: problems.append(str(e)))
        page.on('requestfailed', lambda r: problems.append((r.failure, r.url)))
        page.on('request', lambda r: problems.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            c = browser.new_context(offline=True, reduced_motion='reduce')
            try:
                c.on('page', watch)
                actual, outputs = tools_from_app(c)
            finally:
                c.close()
            for width in [320, 1440]:
                for enabled in [False, True]:
                    context = browser.new_context(offline=True, viewport={'width': width, 'height': 850},
                                                  java_script_enabled=enabled, reduced_motion='reduce')
                    try:
                        page = context.new_page()
                        watch(page)
                        for name in PAGES:
                            page.goto((LAB / (name + '.html')).as_uri())
                            page.evaluate("async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))}")
                            assert page.locator('h1').is_visible()
                            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                            for href in page.locator('a').evaluate_all("a=>a.map(i=>i.getAttribute('href'))"):
                                link = urlsplit(href)
                                if link.scheme:
                                    assert link.scheme == 'https'
                                elif link.path:
                                    dest = (LAB / unquote(link.path)).resolve()
                                    assert dest.is_relative_to(ROOT) and dest.is_file(), href
                                elif link.fragment:
                                    assert page.evaluate('f=>!!document.getElementById(f)',unquote(link.fragment)), href
                            if name in HOME:
                                filters += controls(page, enabled, actual, outputs)
                            if name == 'index':
                                assert page.locator('a.edition').count() == len(HOME) + len(LIGHT)
                            if name in LIGHT:
                                filters += study(page, name, enabled, actual, outputs, totals)
                            if name == 'brief':
                                page.locator('input[value=graphic]').press('ArrowRight')
                                assert page.locator('.job:visible').get_attribute('data-job') == 'interiors'
                            if name == 'credits':
                                check_credit_focus(page)
                                works = {w['url']: w for w in catalog('objects')}
                                records = page.locator('a[href^="https://clevelandart.org/art/"]')
                                assert records.count()
                                for link in records.all():
                                    work = works[link.get_attribute('href')]
                                    credit = link.locator('..').text_content()
                                    assert (work['artist'] or 'Maker unlisted') in credit
                                    assert work['accession'] in credit and work['credit'] in credit
                            if name == 'earlier':
                                assert page.locator('h2').count() >= 8
                            visits += 1
                    finally:
                        context.close()
        finally:
            browser.close()
    assert not problems, problems[:4]
    print('Static edition, app inventory and lab filters verified', totals, len(actual), visits, filters)


if __name__ == '__main__':
    check()
