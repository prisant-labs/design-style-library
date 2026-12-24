"""Exercise shared guide ranking, correction choices and empty states offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path.cwd().as_uri() + '/'
proof = Path('_local/verification')
proof.mkdir(parents=True, exist_ok=True)
queries = [
    'quiet dense desktop app no neon', 'quiet, uncanny, dense, no neon',
    'Art Deco', 'art nouveau', 'Swiss', 'Swiss Style', 'graphic design',
    'interiors', 'interior design', 'furniture', 'painting', 'poster',
    'physical objects', 'Bauhaus', 'Impressionism', 'Gothic Revival',
    'Risograph', 'brutalism', 'glassmorphism', 'teal', 'Mid Century Modern',
    'Art Decco', 'cubism', 'ukiyo-e', 'minimalist', 'surrealism', 'dark mode',
    'zzzx_missingstyle'
]
errors = []


def compare(p, directory):
    return p.evaluate("""([directory, queries])=>{
      const input=document.querySelector(directory?'#libSearch':'#query')
      const summary=directory?'.lSummary [role=status]':'.resultline .switch .active span'
      function results(text){
        input.value=text
        input.dispatchEvent(new Event('input',{bubbles:true}))
        const count=parseInt(document.querySelector(summary).textContent,10)
        return [count,queue.slice(0,32).map(g=>g.key)]
      }
      for (const g of guides){
        const [count,keys]=results(g.name)
        if (count!==1||keys.length!==1||keys[0]!==g.key)throw Error(g.name+' returned '+keys)
      }
      return queries.map(results)
    }""", [directory, queries])


def recovery(p, directory, width):
    field = p.locator('#libSearch' if directory else '#query')
    field.fill('Art Decco')
    offer = p.locator('[data-act=correctSearch]')
    assert offer.inner_text() == 'Art Deco'
    assert p.evaluate('!queue.length') and field.input_value() == 'Art Decco'
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    p.screenshot(path=proof / f'guide-correction-{width}.png')
    offer.press('Enter')
    assert field.evaluate("el=>el===document.activeElement&&el.value==='Art Deco'")
    assert p.evaluate('queue.map(g=>g.key)') == ['art-deco']
    assert not p.locator('[data-act=correctSearch]').count()
    field.fill('Y2K')
    assert p.evaluate("queue.map(g=>g.key)") == ['y2k']
    field.fill('International Typographic Style')
    assert p.evaluate('queue[0].key') == 'swiss-style'
    field.fill('Mid Century Modern')
    assert p.evaluate('queue[0].name') == 'Mid-Century Modern'
    field.fill('Ukiyo-e')
    assert p.evaluate('queue.map(g=>g.key)') == ['wood']
    assert '1 exact title' in p.inner_text('.matchCounts')
    field.fill(queries[0])
    assert p.evaluate("""queue.every(g=>g.moods.includes('quiet') && g.best.includes('d')
        && g.density===3 && !g.moods.includes('neon'))""")
    field.fill(p.evaluate('presets.cabinet'))
    assert p.evaluate('queue.map(g=>g.key)') == ['cabinet']
    p.locator('.matchCounts summary').press('Enter')
    near = p.locator('.matchCounts details button')
    assert near.inner_text() == 'Natural History Illustration'
    assert 'hours' in p.inner_text('.matchCounts details')
    assert p.evaluate('queue.length===1')
    near.press('Enter')
    p.wait_for_selector('#modal[open]')
    assert p.evaluate('current') == 'natural'
    p.keyboard.press('Escape')
    assert field.input_value() == p.evaluate('presets.cabinet')
    assert p.evaluate('queue.length===1')
    for query, project in [('physical objects', 'objects'), ('painting', 'painting'),
                           ('graphic design', 'graphic'), ('furniture', 'interiors')]:
        field.fill(query)
        task = p.locator('.projectSuggestion a')
        assert task.get_attribute('href') == '#tools/project/' + project
    assert 'Reading room' in p.inner_text('.projectSuggestion')
    assert p.evaluate("queue[0].key") == 'gothic-chair'
    field.fill('furniture design')
    assert p.evaluate('queue.length===0')
    assert 'Reading room' in p.inner_text('.projectSuggestion')
    p.screenshot(path=proof / f'guide-project-{width}.png')
    task.press('Enter')
    p.locator('[data-project=interiors]').wait_for()
    p.go_back()
    assert field.input_value() == 'furniture design'
    field.fill('Gothic Revival')
    assert p.evaluate("queue[0].key") == 'gothic-chair'
    field.fill('Impressionism')
    assert not p.locator('.projectSuggestion,.spelling').count()
    assert p.evaluate('!queue.length')
    p.locator('.empty [data-act=lookup]').press('Enter')
    p.wait_for_selector('#indexRows')
    assert p.input_value('#query') == 'Impressionism'
    assert p.evaluate('document.activeElement.id') == 'query'


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        pairs = []
        for directory, width in [(False, 320), (True, 390)]:
            p = browser.new_page(offline=True, viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
            p.set_default_timeout(8000)
            p.on('pageerror', lambda error: errors.append(str(error)))
            p.goto(root + ('directory.html' if directory else 'index.html'))
            pairs.append(compare(p, directory))
            p.set_viewport_size({'width': width, 'height': 844})
            recovery(p, directory, width)
            p.close()
        p = browser.new_page(offline=True, reduced_motion='reduce')
        p.set_default_timeout(8000)
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.goto(root + 'directory.html#view?set=guides&q=Art+Decco&omit=neon&five=1')
        p.locator('[data-act=correctSearch]').press('Enter')
        assert 'omit=neon' in p.url and 'five=1' in p.url
        p.reload()
        assert p.evaluate("queue.map(g=>g.key)") == ['art-deco']
        assert p.input_value('#libSearch') == 'Art Deco'
        p.goto(root + 'directory.html#view?set=guides&q=Art+Decco&omit=gold')
        assert not p.locator('.spelling').count() and p.evaluate('!queue.length')
        p.goto(root + 'index.html')
        p.fill('#query', '<em>missing-style</em>')
        assert not p.locator('#results em').count()
        p.close()
        assert pairs[0] == pairs[1], [q for q, a, b in zip(queries, *pairs) if a != b]
        assert pairs[0][0] == [4, ['natural', 'cabinet', 'ency', 'tone-scale']]
        assert pairs[0][1][0] == 2
        assert pairs[0][queries.index('teal')][0] > 0
        assert pairs[0][-1] == [0, []]
        assert not errors, errors
        print('Guide names, shared guide results, related entries, project links and recovery passed.')
    finally:
        browser.close()
