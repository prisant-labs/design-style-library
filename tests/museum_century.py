"""Regression for the museum century, its filter and ordering.

Point this standalone check at the directory containing the offline HTML.
The institutional display date stays unchanged. Catalog group membership and
the date filter should agree on unqualified century labels.
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

site = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
works = {w['key']: w for w in json.loads((site / 'catalog/objects.json').read_bytes())}
centuries = {k: obj['date'] for k, obj in works.items() if re.fullmatch(r'(?:1[5-9]|20)00s', obj['date'])}
errors = []
misses = []
wrong = []


def probe(page, args):
    page.goto((site / 'catalog.html').as_uri() + '#view?set=works&' + args, wait_until='networkidle')
    return page.locator('.lRows section[data-shelf]').evaluate_all("""
        sections => Object.fromEntries(sections.map(s => [s.dataset.shelf,
            Array.from(s.querySelectorAll('.rowName'), r => r.dataset.value)]))
    """)


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=True, reduced_motion='reduce')
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('requestfailed', lambda q: errors.append([q.url, q.failure]))
        page.on('request', lambda q: errors.append(q.url) if q.url.startswith(('https:', 'http:')) else None)
        groups = probe(page, 'group=era')
        assert {k for items in groups.values() for k in items} == set(works)
        for label in sorted(set(centuries.values())):
            subset = probe(page, 'When=' + label)
            chosen = {k for items in subset.values() for k in items}
            assert chosen == set(groups[label]), label
            for k, date in centuries.items():
                if date == label and k not in chosen:
                    misses.append((works[k]['name'], label))
        # These pairs share an alphabetical section in the catalog.
        # Each clearly labeled 1800s work follows a late 1700s work.
        pairs = [('cma-140348', 'cma-97061'), ('cma-95399', 'cma-96653')]
        for direction in ['early', 'late']:
            ordered = probe(page, 'sort=' + direction)
            for older, newer in pairs:
                section, = [items for items in ordered.values() if older in items and newer in items]
                if (section.index(older) < section.index(newer)) != (direction == 'early'):
                    wrong.append((direction, works[older]['name'], works[newer]['name']))
    finally:
        browser.close()

assert not errors, errors[:2]
print(len(works), 'works and', len(centuries), 'explicit centuries')
print('Missing from display century', misses)
print('Out of sequence', wrong)
assert not misses and not wrong, 'Object date differs from the museum label or sort order'
