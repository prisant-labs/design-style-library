"""Hand-picked positive and negative controls for the illustrated discipline pilot."""
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
import json
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
hosted = len(sys.argv) > 1
base = sys.argv[1] if hosted else root.as_uri() + '/'
groups = json.loads((root / 'catalog/disciplines.json').read_text('utf-8'))
expected = {
    'Graphics': {
        'orphism',
        'low-poly', 'duotone', 'futurist-typography',
        'acid-graphics', 'chrome-type', 'variable-type', 'gradient-mesh',
        'min', 'ency', 'symbolist', 'synthwave',
        'street', 'constructivism', 'stipple', 'aquatint', 'acanthus-cut', 'crow', 'pixel-art', 'mezzotint',
        'gantry', 'precisionism', 'chalk-profile', 'future-noir', 'desert-ocean-worlds',
        'night-rain', 'cyber', 'noir',
        'swiss-style', 'riso', 'map', 'sachplakat', 'luggage-label',
        'news', 'zine', 'new-wave-typo', 'op-art', 'seed-packet', 'isotype', 'blue',
        'topo', 'teletext', 'cabinet', 'press', 'executive', 'mag', 'menu', 'filete',
        'geological-section', 'chicha', 'rotulo', 'planisphere', 'apothecary', 'gis-layout',
        'exploded-axonometric', 'wood-type-broadside', 'library-checkout', 'nautical-chart',
        'ghana-cinema', 'matchbox-label', 'vienna-secession', 'rubric', 'punch-card',
        'weather-station', 'manual', 'data', 'one-bit', 'psychedelic-posters', 'motion-study',
    },
    'Interiors': {
        'liminal', 'ma', 'organic', 'space', 'bauhaus',
        'iso', 'de-stijl', 'metabolism', 'architectural-cutaway', 'shaker-peg-rail',
        'conversation-pit', 'atomic', 'arcade', 'museum', 'surrealism',
        'victorian-conservatory', 'horror', 'saas',
    },
    'Physical objects': {
        'trestle', 'nonpareil', 'chevron', 'tile', 'soft',
        'lace', 'type', 'moon-window', 'photomontage',
        'spot-marbling', 'pulled-paste', 'dutch-gilt', 'shamsa', 'bookplate', 'mola',
        'concrete', 'art-nouveau', 'streamline', 'fluted-body', 'y2k',
        'gothic-chair', 'tubular-seating', 'bentwood-seating', 'marquetry', 'cloisonne',
        'leaded-lampshade', 'repousse-granulation', 'imari-porcelain', 'coral', 'lacquer',
        'red-figure', 'bottle-form', 'low-jar', 'trumpet-mouth', 'pedestal-form', 'stem-cup',
        'natural', 'wood', 'ikat', 'googie', 'solar', 'art-deco', 'prairie', 'split-flap',
        'craft', 'memphis', 'cyano', 'katagami', 'seven-segment', 'concertina-panorama',
        'sketch', 'truck', 'barkcloth', 'boteh', 'iznik', 'brocade', 'velvet',
        'glass-trail', 'ribbed-glass', 'fish-repeat', 'combed-paste', 'italian-block',
    },
    'Painting': {
        'fauvism', 'color-field-painting',
        'sky-shape', 'lost-edge', 'night-reserve', 'bamboo', 'pith',
        'album', 'procession', 'colorfield', 'collage', 'rinpa', 'grisaille-gold', 'pointillism',
        'wash-distance', 'lighthouse', 'ink-diagonal',
    },
}
# Positives and unclassified controls all qualify for the same mood and medium.
# Establish this independently before checking the discipline intersection.
cross_checks = (
    ('Painting', 'quiet', 'p', 'PDF', {'bamboo', 'rinpa', 'grisaille-gold'}, 'tone-scale', 'rinpa'),
    ('Interiors', 'spatial', 'w', 'Website', {'iso', 'arcade', 'conversation-pit'}, 'graph', 'iso'),
    ('Physical objects', 'ornate', 'p', 'PDF', {
        'art-nouveau', 'art-deco', 'craft', 'gothic-chair', 'imari-porcelain', 'iznik', 'truck', 'brocade', 'velvet', 'shamsa', 'lace', 'tile',
    }, 'chintz', 'truck'),
    ('Graphics', 'technical', 'd', 'Desktop app', {
        'blue', 'geological-section', 'gis-layout', 'exploded-axonometric', 'nautical-chart',
        'weather-station', 'manual', 'motion-study', 'cyber',
    }, 'light-pen', 'weather-station'),
)
assert {k: {a['key'] for a in v} for k, v in groups.items()} == expected
assert all(len(groups[label]) == len(keys) for label, keys in expected.items())
samples = {a['key']: a for rows in groups.values() for a in rows}
assert len(samples) == sum(map(len, expected.values())) == 166
for key in ('gantry', 'precisionism', 'chalk-profile', 'future-noir', 'desert-ocean-worlds', 'noir'):
    assert samples[key].get('example') == 'transfer'
for key in ('night-rain', 'cyber'):
    assert samples[key].get('example') == 'repair'
assert not {'postmodernism', 'wet-pavement'} & samples.keys()
for key in ('spot-marbling', 'shamsa', 'bookplate', 'mola', 'min', 'ency', 'symbolist', 'lace'):
    assert samples[key].get('example') == 'transfer'
for key in ('street', 'constructivism', 'stipple', 'aquatint', 'acanthus-cut', 'crow', 'pixel-art',
            'mezzotint', 'type', 'moon-window', 'photomontage'):
    assert samples[key].get('example') == 'transfer'
assert samples['pulled-paste'].get('example') == 'repair'
assert samples['dutch-gilt'].get('example') == 'variation'
for key in ('nonpareil', 'chevron'):
    assert samples[key]['example'] == 'variation'
for key in ('tile', 'trestle', 'synthwave', 'soft'):
    assert samples[key]['example'] == 'transfer'
assert not {'lotto', 'illuminate'} & samples.keys()
assert samples['iso'].get('example') == 'variation'
assert samples['blue'].get('example') == 'anchor'
assert samples['art-deco'].get('scene') == 'sconce'
assert not ({'scene', 'example'} & set(samples['rinpa']))
errors = []


def href(key):
    record = samples[key]
    target = 'example-' + record['example'] if 'example' in record else record.get('scene')
    return '#style/' + key + ('/' + target if target else '')


def visit(view, fragment=''):
    p.goto('about:blank')
    p.goto(base + view + '.html' + fragment)
    p.locator('#query,#libSearch').first.wait_for()
    p.evaluate('document.fonts.ready')


def library_url(**filters):
    return '#view?' + urlencode({'set': 'guides', **filters}, doseq=True)


def keys():
    return set(p.evaluate('queue.map(g=>g.key)'))


def check_results(values):
    got = keys()
    assert got == values, (got, values)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors, errors


def filter_grid(name, value):
    p.locator(f'.filterwell [data-filter="{name}"]').select_option(value)


def link(key):
    return p.locator(f'a[data-application][data-id="{key}"]:visible').first


def verify_evidence(key):
    record = samples[key]
    if 'example' in record:
        selector = '.pfExamples[data-active="' + record['example'] + '"] .pfExampleArt[src]'
        if key in ('future-noir', 'desert-ocean-worlds'):
            caption = p.locator('.pfExampleNote p')
            caption.wait_for(state='visible')
            details = ('24', 'Harbor Steps', 'Here now') if key == 'future-noir' else ('46°', 'Ridge Station', '9°', 'Harbor Station')
            assert all(detail in caption.inner_text() for detail in details)
        assert p.locator(selector).get_attribute('src') == 'assets/examples/' + key + '/' + record['example'] + '.webp'
        assert p.locator('.pfExampleChoices [aria-pressed=true]').get_attribute('data-id') == record['example']
    else:
        selector = '.pfShowcase .pfImage img'
        if 'scene' in record:
            assert p.locator('.pfStrip [aria-pressed=true]').get_attribute('data-id') == record['scene']
        else:
            assert p.locator('.pfStrip [aria-pressed=true]').get_attribute('data-id') == 'original'
    p.locator(selector).first.evaluate('el=>el.decode()')
    assert p.evaluate('current') == key
    if key in ('op-art', 'lace', 'nonpareil', 'chevron', 'tile', 'synthwave'):
        assert not p.locator(selector).is_visible()
        assert p.locator('.pfPatternAlt').inner_text().strip()
        reveal = p.locator('.pfOptical [data-act=pfPattern]')
        assert reveal.get_attribute('aria-expanded') == 'false'
        reveal.press('Enter')
        assert reveal.get_attribute('aria-expanded') == 'true'
        assert p.locator(selector).is_visible()
        reveal.press('Enter')
        assert reveal.get_attribute('aria-expanded') == 'false'
        assert not p.locator(selector).is_visible()
    assert not errors, errors


def all_pages(discipline):
    if p.locator('#query').count() and len(expected[discipline]) > 32:
        # Exercise the second page of a filtered result before checking all links.
        more = p.locator('[data-act=more]:visible')
        assert len(keys()) == 32
        more.press('Enter')
        p.wait_for_function('expected=>queue.length===expected', arg=len(expected[discipline]))
    elif len(keys()) < len(expected[discipline]):
        # Directory and Moodboard show 36 cards. Catalog can show the entire list.
        assert len(keys()) == 36
        p.locator('[data-lib=more]:visible').press('Enter')
        p.wait_for_function('expected=>queue.length===expected', arg=len(expected[discipline]))
    check_results(expected[discipline])


def verify_link_set(discipline):
    all_pages(discipline)
    records = p.locator('a[data-application]').evaluate_all("""nodes=>nodes.map(a=>[
        a.dataset.id,a.dataset.application,a.getAttribute('href'),a.getAttribute('aria-label'),
        a.querySelector('img')?.getAttribute('src')
    ])""")
    assert {row[0] for row in records} == expected[discipline]
    # The room name and the ends of a diagram must survive mobile or masonry crops.
    assert p.locator('.lOpen[data-application] img').evaluate_all("""imgs=>imgs.every(i=>{
        const box=i.getBoundingClientRect()
        return getComputedStyle(i).objectFit==='contain' && (!box.width || Math.abs(box.width / box.height - 1.5)<.03)
    })"""), discipline
    if discipline == 'Graphics' and p.url.split('#')[0].endswith('catalog.html'):
        row = p.locator('.rowName[data-value="op-art"]')
        assert 'Pattern hidden' in row.get_attribute('aria-label')
        assert 'Pattern hidden' in row.inner_text()
        assert not row.locator('img').count()
    elif discipline == 'Graphics':
        ticket = link('op-art')
        assert ticket.locator('img').count() == 0
        assert 'Pattern hidden' in ticket.inner_text()
        assert 'Read description' in ticket.inner_text()
    # Both image cards and compact Catalog rows must keep the description-first choice.
    guarded = {'Graphics': ['op-art', 'psychedelic-posters', 'synthwave'],
               'Physical objects': ['ribbed-glass', 'fish-repeat', 'combed-paste', 'lace',
                                    'nonpareil', 'chevron', 'tile']}
    for ident in guarded.get(discipline, []):
        if p.url.split('#')[0].endswith('catalog.html'):
            tile = p.locator(f'.rowName[data-value="{ident}"]')
        else:
            tile = link(ident)
        assert 'Pattern hidden' in tile.get_attribute('aria-label')
        assert tile.locator('img').count() == 0
        # On touch and focus, card controls must leave both lines readable.
        if tile.evaluate("a=>a.matches('.lOpen')"):
            tile.focus()
            assert tile.evaluate("""a=>{
                const rect=n=>n.getBoundingClientRect()
                const text=a.querySelector('.applicationNotice')
                const range=document.createRange()
                range.selectNodeContents(text)
                const lines=Array.from(range.getClientRects()).filter(r=>r.width)
                const card=a.closest('article')
                const controls=Array.from(card.querySelectorAll('.pinActions,.pinTitle,.lOverlay')).map(rect)
                const bounds=rect(a)
                return lines.length>=2 && lines.every(r=>r.left>=bounds.left-1 && r.right<=bounds.right+1 &&
                  r.top>=bounds.top-1 && r.bottom<=bounds.bottom+1 &&
                  controls.every(c=>c.bottom<=r.top || c.top>=r.bottom || c.right<=r.left || c.left>=r.right))
            }"""), ident
    for key, label, target, alt, picture in records:
        assert label == discipline and target == href(key) and samples[key]['note'] in alt
        if picture:  # Catalog rows can also have an icon link.
            record = samples[key]
            path = (f"examples/{key}/{record['example']}" if 'example' in record else
                    f"transfers/{record['scene']}" if 'scene' in record else f"covers/{key}")
            assert picture == f'assets/{path}.webp'
    assert f'pilot ({len(expected[discipline])})' in p.inner_text('#libTags' if p.locator('#libTags').count() else '[data-act=clearDiscipline]')


def inspect_and_return(key):
    url = p.url
    link(key).press('Enter')
    verify_evidence(key)
    p.go_back()
    p.wait_for_function('!document.querySelector("#modal[open]")')
    assert p.url == url
    assert p.evaluate('document.activeElement.dataset.id') == key
    p.go_forward()
    verify_evidence(key)
    p.go_back()
    p.wait_for_function('!document.querySelector("#modal[open]")')
    assert p.url == url


def run():
    p.set_default_timeout(30000 if hosted else 8000)
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    # Replacing the Moodboard feed can cancel its still-pending lazy artwork.
    p.on('requestfailed', lambda req: errors.append((req.url.rsplit('/', 1)[-1], req.failure))
         if req.failure != 'net::ERR_ABORTED' else None)
    # A compact row and the larger preview must both respect a description-first application.
    requests = []
    def observe(req):
        if '/assets/examples/op-art/' in req.url:
            requests.append(req.url)
    p.on('request', observe)
    visit('catalog', '#view?set=guides&Discipline=Graphics&q=Op+Art')
    row = p.locator('.rowName[data-value="op-art"]')
    row.focus()
    assert not row.locator('img').count() and not requests, requests
    p.remove_listener('request', observe)
    visit('index')
    assert p.evaluate('LIBRARY.disciplines') == groups
    assert p.evaluate('applications.size') == len(samples)
    assert p.evaluate('guides.filter(g=>!searchFields(g).Discipline.length).length') == p.evaluate('guides.length') - len(samples)
    for *_, withheld, _ in cross_checks:
        assert p.evaluate("key=>searchFields(item(key)).Discipline.length", withheld) == 0
    for withheld in ('lotto', 'max', 'tone-scale', 'vaporwave', 'desktop-patterns'):
        assert p.evaluate("key=>searchFields(item(key)).Discipline.length", withheld) == 0
    # The thistle packet still fits quiet PDFs. Its illustrated use is Graphics.
    assert p.evaluate("searchFields(item('stipple')).Discipline") == ['Graphics']
    assert p.evaluate("searchFields(item('synthwave')).Discipline") == ['Graphics']
    for key in ('prairie', 'art-deco', 'trestle', 'nonpareil', 'chevron', 'tile', 'soft'):
        assert p.evaluate("key=>searchFields(item(key)).Discipline", key) == ['Physical objects']
    assert p.evaluate("!('Discipline' in searchFields(works[0]))")
    p.locator('button[data-act=filters]').press('Enter')
    assert str(p.evaluate("guides.length") - len(samples)) + ' are unclassified' in p.inner_text('#disciplineInfo')
    for discipline in groups:
        filter_grid('Discipline', discipline)
        verify_link_set(discipline)
    filter_grid('Discipline', 'Physical objects')
    filter_grid('Features', '3D examples')
    check_results({'y2k', 'natural', 'art-deco'})
    assert 'pilot (3)' in p.inner_text('[data-act=clearDiscipline]')
    inspect_and_return('y2k')
    filter_grid('Features', '')
    all_pages('Physical objects')
    inspect_and_return('trestle')
    inspect_and_return('nonpareil')
    inspect_and_return('soft')
    filter_grid('Discipline', 'Graphics')
    all_pages('Graphics')
    inspect_and_return('synthwave')
    filter_grid('Discipline', 'Interiors')
    inspect_and_return('bauhaus')
    filter_grid('Mood', 'quiet')
    filter_grid('Medium', 'p')
    check_results({'ma', 'organic', 'museum'})
    p.fill('#neg', 'organic')
    check_results({'ma', 'museum'})
    p.fill('#query', 'Organic modern')
    check_results(set())
    assert 'pilot' in p.inner_text('.searchEmpty')
    p.fill('#neg', '')
    p.locator('[data-act=clearDiscipline]').press('Enter')
    assert p.evaluate("document.activeElement.id==='query'&&filters.Medium==='p'&&filters.Mood==='quiet'")
    assert p.input_value('#query') == 'Organic modern'
    check_results({'organic'})

    for discipline, mood, medium, _, positives, withheld, sample in cross_checks:
        visit('index')
        p.locator('button[data-act=filters]').press('Enter')
        filter_grid('Mood', mood)
        filter_grid('Medium', medium)
        assert positives | {withheld} <= keys()
        if discipline == 'Painting':
            assert 'stipple' in keys()
        filter_grid('Discipline', discipline)
        check_results(positives)
        inspect_and_return(sample)
        check_results(positives)

    # Details toggle events are queued. A keyboard user can act before one arrives.
    visit('directory')
    p.locator('[data-lib=open]:visible').first.press('Enter')
    focus = p.locator('#modal details[data-group=Discipline]').evaluate("""d=>{
        d.open=true
        const el=d.querySelector('[data-check="Discipline|Interiors"]')
        el.focus()
        el.click()
        return document.activeElement.dataset.check
    }""")
    assert focus == 'Discipline|Interiors', focus
    assert p.locator('[data-check="Discipline|Interiors"]:visible').is_checked()

    for view in ('directory', 'wall', 'catalog'):
        # The default Moodboard contains both guides and works. Its counts must
        # include every eligible guide, even if the source work appears first.
        visit(view)
        p.locator('[data-lib=open]:visible').first.press('Enter')
        panel = p.locator('#modal details[data-group=Discipline]')
        if not panel.evaluate('n=>n.open'):
            panel.locator('summary').press('Enter')
        for label, positives in expected.items():
            option = panel.locator(f'.lCheck:has([data-check="Discipline|{label}"]) small')
            assert option.text_content() == str(len(positives)), (view, label, option.text_content())
        panel.locator('[data-check="Discipline|Interiors"]').press('Space')
        assert p.evaluate("document.activeElement.dataset.check==='Discipline|Interiors'")
        p.locator('#drawerApply').press('Enter')
        verify_link_set('Interiors')
        assert 'set=guides' in p.url and 'Discipline=Interiors' in p.url
        inspect_and_return('bauhaus')
        for discipline in groups:
            visit(view, library_url(Discipline=discipline))
            verify_link_set(discipline)
        for discipline, mood, _, medium, positives, withheld, sample in cross_checks:
            visit(view, library_url(set='guides', Mood=mood.title(), Medium=medium))
            assert positives | {withheld} <= keys()
            if discipline == 'Painting':
                assert 'stipple' in keys()
            visit(view, library_url(Discipline=discipline, Mood=mood.title(), Medium=medium))
            check_results(positives)
            inspect_and_return(sample)
            check_results(positives)
        # Every illustrated use now has its own five-picture study.
        # The hand-selected records above are independent of gallery metadata.
        for discipline in expected:
            visit(view, library_url(Discipline=discipline, Features='Five examples'))
            all_pages(discipline)
        visit(view, library_url(Discipline='Physical objects', Features='3D examples'))
        check_results({'y2k', 'natural', 'art-deco'})
        visit(view, library_url(Discipline='Painting', Features='Value studio'))
        check_results({'sky-shape', 'lost-edge', 'night-reserve', 'wash-distance', 'ink-diagonal'})
        visit(view, library_url(Discipline='Interiors', Mood='Quiet', Medium='PDF', omit='organic'))
        check_results({'ma', 'museum'})
        p.fill('#libSearch', 'Organic modern')
        check_results(set())
        assert 'pilot' in p.inner_text('.searchEmpty')
        p.locator('.searchEmpty [data-lib=reset]').press('Enter')
        assert 'Discipline=' not in p.url and p.input_value('#libSearch') == ''
        visit(view, library_url(Discipline='Bad label', q='Art Deco'))
        check_results({'art-deco'})
        assert 'Discipline=' not in p.url
        visit(view, library_url(set='works', Discipline='Graphics'))
        assert p.evaluate('queue.length>0&&queue.every(g=>g.image)')
        assert 'Discipline=' not in p.url

    # Pasted links name an actual gallery role, 3D view or guide source.
    for key in samples:
        visit('index', href(key))
        verify_evidence(key)

    # Handoff preserves single facets and requires confirmation before moving
    # private Grid terms to a shareable library URL.
    visit('index')
    p.locator('[data-act=filters]').press('Enter')
    filter_grid('Discipline', 'Physical objects')
    filter_grid('Features', 'Five examples')
    p.fill('#query', 'Streamline')
    check_results({'streamline'})
    assert 'Streamline' not in p.url
    p.locator('[data-layout=directory]').press('Enter')
    assert 'Streamline' not in p.url
    p.get_by_role('link', name='Keep my search').press('Enter')
    p.locator('#libSearch').wait_for()
    for view in ('directory', 'wall', 'catalog'):
        if view != 'directory':
            p.locator(f'[data-view-link="{view}"]').press('Enter')
            p.wait_for_url('**/' + view + '.html#**')
        fields = parse_qs(urlsplit(p.url).fragment.split('?', 1)[1])
        assert fields['Features'] == ['Five examples'] and fields['Discipline'] == ['Physical objects']
        assert fields['q'] == ['Streamline']
        check_results({'streamline'})
    p.reload()
    check_results({'streamline'})
    p.locator('[data-layout=explore]').press('Enter')
    p.locator('#query').wait_for()
    assert p.input_value('#query') == 'Streamline'
    assert p.evaluate("filters.Features==='Five examples'&&filters.Discipline==='Physical objects'")
    assert 'Streamline' not in p.evaluate('location.href+JSON.stringify(history.state)')
    p.go_back()
    p.locator('#libSearch').wait_for()
    check_results({'streamline'})
    p.go_forward()
    p.locator('#query').wait_for()
    check_results({'streamline'})

    # Multi-select is a union within a library facet, never a silent first choice in Grid.
    p.set_viewport_size({'width': 1440, 'height': 1024})
    visit('directory', library_url(Discipline=['Interiors', 'Painting']))
    check_results(expected['Interiors'] | expected['Painting'])
    inspect_and_return('organic')
    p.locator('[data-layout=explore]').press('Enter')
    assert 'discipline' in p.locator('#modal .reading').inner_text().lower()
    p.keyboard.press('Escape')
    check_results(expected['Interiors'] | expected['Painting'])
    p.locator('[data-lib=remove][data-value="Discipline|Painting"]').press('Enter')
    check_results(expected['Interiors'])
    assert p.evaluate("document.activeElement.id==='libSearch'")
    print('Illustrated discipline pilot passed in all four views.')


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not hosted, viewport={'width': 320, 'height': 850}, reduced_motion='reduce')
        run()
    finally:
        browser.close()
