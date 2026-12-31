"""Check published guidance against the offline edition, without requesting the site."""
from pathlib import Path
import re
from urllib.parse import parse_qs, unquote, urljoin, urlsplit
from playwright.sync_api import sync_playwright
from guide_counts import GUIDE_COUNT, PICTURE_COUNT, works

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://projects.prisantlabs.com/design-style-library/'


def counts(doc, text, rules):
    for pattern, expected in rules:
        for claim in re.finditer(pattern, text, re.I):
            assert int(claim[1].replace(',', '')) == expected, (doc, claim[0], 'expected', expected)


def destination(doc, href):
    """Resolve local and published paths identically. Never follow external references."""
    assert href and href != '#', (doc, href)
    url = urlsplit(urljoin(SITE + doc, href))
    if url.netloc != urlsplit(SITE).netloc:
        assert url.scheme == 'https' and not url.path.startswith(urlsplit(SITE).path), (doc, href)
        return None, url
    assert url.scheme == 'https' and url.path.startswith(urlsplit(SITE).path), (doc, href)
    path = ROOT / unquote(url.path[len(urlsplit(SITE).path):])
    if url.path.endswith('/'):
        path = path / 'index.html'
    resolved = path.resolve()
    assert resolved.is_relative_to(ROOT) and resolved.is_file(), (doc, href)
    assert path.as_posix() == resolved.as_posix(), ('Check filename case', doc, href)
    return path, url


def check(page):
    # All four entry points must download the branch served by Pages.
    prefix = 'https://codeload.github.com/prisant-labs/design-style-library/zip/refs/heads/'
    for doc in ('README.md', 'browse.html', 'overview.html', 'catalog/gallery.md'):
        source = (ROOT / doc).read_text('utf8')
        assert source.count(prefix) == 1, doc
        assert source.split(prefix)[1].startswith(('main)', 'main"')), doc

    readme = (ROOT / 'README.md').read_text('utf8')
    links = [('README.md', href) for href in re.findall(r'\]\(([^\s()]+)\)', readme)]
    page.goto((ROOT / 'tour.html').as_uri())
    anchors = page.locator('[id]').evaluate_all('els => els.map(e => e.id)')
    assert len(set(anchors)) == len(anchors), 'Duplicate tour anchors'
    stops = page.locator('section[id]').count()
    counts('tour.html', (ROOT / 'tour.html').read_text('utf8'), [(r'([\d,]+) stops\b', stops)])
    returns = set()
    for href, owner in page.locator('a[href]').evaluate_all(
            """els => els.map(e => [e.getAttribute('href'), e.closest('section,#projects')?.id])"""):
        links.append(('tour.html', href))
        url = urlsplit(href)
        if owner and url.path in ('index.html', 'browse.html', 'directory.html'):
            assert parse_qs(url.query).get('tour') == [owner], (owner, href)
        if 'tour' in parse_qs(url.query):
            returns.add(parse_qs(url.query)['tour'][0])
    # Exercise the return allowlist, including the projects aside, on the lightweight chooser.
    assert returns and returns <= set(anchors), returns - set(anchors)
    for stop in sorted(returns):
        page.goto((ROOT / 'browse.html').as_uri() + '?tour=' + stop)
        assert page.locator('.wayBack').evaluate_all('els => els.map(e => e.getAttribute("href"))') == [
            'tour.html#' + stop], stop
    page.locator('.way summary').press('Enter')
    page.wait_for_selector('.wayExamples a')
    for href in page.locator('a[href]').evaluate_all('els => els.map(e => e.getAttribute("href"))'):
        links.append(('browse.html', href))

    # Directory loads the same Tools route plus the filter vocabulary used in links.
    page.goto((ROOT / 'directory.html').as_uri() + '#tools')
    cards = page.locator('.tkGo').evaluate_all('els => els.map(e => e.dataset.tool)')
    help_text = page.evaluate('orientation.tools')
    assert cards and sorted(cards) == sorted(help_text), (
        'Tool registry and orientation', 'missing help', set(cards) - help_text.keys(),
        'missing card', help_text.keys() - set(cards), 'duplicates', {k for k in cards if cards.count(k) > 1})
    for key, lines in help_text.items():
        assert isinstance(lines, list) and len(lines) == 2 and all(isinstance(s, str) and s.strip() for s in lines), key
    links.extend(('index.html', href) for href in page.locator('.tkGo[href],.tkMore').evaluate_all(
        'els => els.map(e => e.getAttribute("href"))'))
    data = page.evaluate("""() => ({
        guides: guides.length, works: works.length, galleries: Object.keys(LIBRARY.examples).length,
        classified: new Set(Object.values(LIBRARY.disciplines).flat().map(v => v.key)).size,
        pairs: guides.filter(g => pairs.find(g.key)).length, filters: library.searchOptions.choices
    })""")
    assert (data['guides'], data['works']) == (GUIDE_COUNT, len(works))
    for doc in ['README.md', 'index.html', 'browse.html', 'tour.html']:
        counts(doc, (ROOT / doc).read_text('utf8'), [
            (r'([\d,]+) (?:illustrated|design) guides\b', GUIDE_COUNT),
            (r'(?:all|through) ([\d,]+) guides\b(?! (?:in|with|for)\b)', GUIDE_COUNT),
            (r'([\d,]+) guides in Look twice', data['pairs']),
            (r'([\d,]+) (?:museum|open-access) works\b', len(works)),
            (r'([\d,]+) distinct pictures\b', PICTURE_COUNT),
            (r'([\d,]+) (?:example galleries|guides with five examples)\b', data['galleries']),
            (r'pilot covers ([\d,]+) guides', data['classified']),
            (r'([\d,]+) unclassified', GUIDE_COUNT - data['classified']),
        ])

    routes = set()
    for doc, href in links:
        path, url = destination(doc, href)
        if not path or not url.fragment:
            continue
        fragment = unquote(url.fragment)
        if path.name == 'tour.html':
            assert fragment in anchors, (doc, href)
        elif path.suffix == '.md':
            headings = re.findall(r'^#+ (.+)$', path.read_text('utf8'), re.M)
            assert fragment in [re.sub(r'[^\w -]', '', h.lower()).replace(' ', '-') for h in headings], (doc, href)
        elif path.name in ('directory.html', 'catalog.html', 'wall.html'):
            assert url.fragment.startswith('view?'), (doc, href)
            for key, values in parse_qs(url.fragment[5:]).items():
                if key[0].isupper():
                    assert set(values) <= set(data['filters'].get(key, [])), (doc, href)
        elif path.name == 'index.html':
            routes.add('#' + url.fragment)
    assert any('/example-' in route for route in routes), 'No example links found'

    # Use the same router as a pasted link. Some shortcuts intentionally change the hash.
    # A bad example suffix can leave the URL intact but select the default profile.
    # Limit rapid same-document history writes before each fresh load.
    batch = 35
    for start in range(0, len(routes), batch):
        page.goto((ROOT / 'index.html').as_uri() + '?batch=' + str(start))
        bad = page.evaluate("""hashes => hashes.filter(hash => {
            history.replaceState({}, '', hash)
            urlChange()
            const [route, id, ...parts] = hash.slice(1).split('/')
            if (route === 'style' && profiles.fragment(id) !== (parts.length ? '/' + parts.join('/') : '')) return true
            if (route === 'picture') return !document.querySelector('#pictureSearch[open]') ||
                (id && !LIBRARY.details.some(d => d.id === id))
            if (route === 'search' && !Object.hasOwn(presets, id)) return true
            const shortcut = {trail:'#trails', mix:'#mixer', search:'#explore', studies:'#explore'}
            const target = shortcut[route] || hash
            return location.hash !== target && !(id === undefined && location.hash.startsWith(hash + '/'))
        })""", sorted(routes)[start:start + batch])
        assert not bad, ('Broken application links', bad)
    print(f"{len(cards)} guided tools, {len(returns)} tour returns, {len(routes)} app routes, "
          f"{GUIDE_COUNT} guides and {data['galleries']} galleries checked offline.")


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            page = browser.new_page(offline=True)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            check(page)
            assert not errors, errors
        finally:
            browser.close()
