"""The public name, its home link and files made under the former name. All data is synthetic."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import re

root = Path(__file__).resolve().parents[1]
disk = root.as_uri() + '/'
name, errors = 'Design Style Library', []
shells = {'index.html': name, 'directory.html': 'Directory · ' + name, 'wall.html': 'Moodboard · ' + name,
          'catalog.html': 'Catalog · ' + name, 'browse.html': 'Browse · ' + name, 'tour.html': 'Illustrated tour · ' + name}
views = {'compare': 'Compare', 'mix/instrument': 'Mixer', 'index': 'Design index', 'saved': 'Saved', 'trail/0': 'Visual trails', 'tools': None}
saved = ['swiss-style', 'aat-300019031', 'cma-95381']
# These files keep the format name that earlier downloads carry.
backup = dict(format='forma-backup', version=1, saved=saved, mixes=[['news', 'synth', 'map']], locks=[[False, True, False]],
              preferences=dict(small=True, medium='d', infinite=False))
collection = dict(saved=[dict(key=k) for k in saved], mixes=[[dict(key=k) for k in ('news', 'synth', 'map')]], sourceKeys=[['news', 'synth', 'map']], locks=[[False, True, False]])
former = re.compile(r'\b(?:Forma|FORMA)\b(?! contributors)')


def wordmark(p):
    link = p.locator('header').get_by_role('link', name=name, exact=True)
    assert link.count() == 1
    assert link.locator('img[src="assets/mark.svg"][alt=""]').count() == 1
    shape = link.evaluate("""x => {
      const box = x.getBoundingClientRect(), range = document.createRange()
      range.selectNodeContents(x.querySelector('span'))
      const lines = [...range.getClientRects()].filter(r => r.width)
      const others = [...document.querySelectorAll('header a, header button')].filter(y => y !== x && y.offsetWidth).map(y => y.getBoundingClientRect())
      return { words: x.innerText.trim(), oneLine: lines.length === 1 && lines[0].right <= box.right + 1,
        apart: others.every(b => b.left >= box.right || b.right <= box.left || b.top >= box.bottom || b.bottom <= box.top),
        inside: box.left >= 0 && box.bottom <= document.querySelector('header').getBoundingClientRect().bottom,
        size: box.width >= 44 && box.height >= 44, fits: document.documentElement.scrollWidth <= innerWidth + 1,
        ink: getComputedStyle(x).color, font: getComputedStyle(x).fontFamily }
    }""")
    assert shape['words'] == name and shape['font'].startswith('DM'), shape
    assert all(shape[k] for k in ('oneLine', 'apart', 'inside', 'size', 'fits')), shape
    return shape['ink']


def clear(p, where):
    found = former.findall(p.evaluate('document.title + "\\n" + document.body.innerText'))
    assert not found, (where, found)


def page(browser, width=1440):
    p = browser.new_page(viewport=dict(width=width, height=900), offline=True, reduced_motion='reduce')
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.on('request', lambda req: errors.append(req.url) if req.url.startswith(('http:', 'https:')) else None)
    p.set_default_timeout(9000)
    return p


# The names in the files are right before any script runs.
for file, title in shells.items():
    text = (root / file).read_text('utf8')
    assert re.findall('<title>(.*?)</title>', text) == [title], file
    assert not former.search(re.sub(r'<script.*?</script>|<style.*?</style>', '', text, flags=re.S)), file

# No script writes the former name into a page, a printed sheet or a download name. Credits remain intact.
for file in sorted(root.glob('*.js')):
    text = file.read_text('utf8')
    notes = former.findall(text)
    downloads = re.findall(r'(?<!-)\bforma-(?!backup\b|contributors\b)[a-z-]+', text)
    assert not notes and not downloads, (file.name, notes[:3], downloads[:3])

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width in (1440, 768, 390, 320):
            p = page(browser, width)
            for file, title in shells.items():
                p.goto(disk + file)
                p.locator('header .logo').wait_for()
                p.evaluate('document.fonts.ready')
                ink = wordmark(p)
                if file in ('index.html', 'directory.html', 'wall.html', 'catalog.html'):
                    active = p.locator('header nav a.active')
                    assert active.inner_text() == 'Explore'
                    assert active.evaluate("""link => {
                        const line = getComputedStyle(link, '::after')
                        const height = link.getBoundingClientRect().height
                        const offset = parseFloat(line.top) - height / 2
                        const em = parseFloat(getComputedStyle(link).fontSize)
                        return line.content !== 'none' && parseFloat(line.height) >= 2 &&
                            offset >= .7 * em && offset <= em && parseFloat(line.top) + parseFloat(line.height) <= height
                    }"""), (file, width, 'active underline')
                    assert p.locator('#bar').evaluate('''bar => {
                        const mark = bar.querySelector('.logo').getBoundingClientRect()
                        const actions = bar.querySelector('.actions').getBoundingClientRect()
                        return actions.left > mark.right && actions.top < mark.bottom
                    }'''), (file, width)
                assert (ink == 'rgb(255, 255, 255)') == (file == 'wall.html'), (file, ink)
                assert p.title() == title, (file, p.title())
                clear(p, file)
            p.close()

        # Wider text spacing makes the header taller. The entire name stays inside it.
        for width in (1440, 1024, 390):
            p = page(browser, width)
            for file in shells:
                p.goto(disk + file)
                p.locator('header .logo').wait_for()
                p.evaluate("()=>{const s=document.createElement('style');s.textContent='*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}';document.head.append(s)}")
                box = p.evaluate("""() => {
                  const h = document.querySelector('header').getBoundingClientRect(), l = document.querySelector('header .logo').getBoundingClientRect()
                  return [l.top - h.top, h.bottom - l.bottom]
                }""")
                assert min(box) >= 0, (file, width, box)
            p.close()

        # A long home link must not push Compare off the right edge.
        p = page(browser)
        for file in shells:
            p.goto(disk + file)
            p.locator('header .logo').wait_for()
            p.evaluate('document.fonts.ready')
            for style in ('header *{letter-spacing:.12em!important;word-spacing:.16em!important;line-height:1.5!important}',
                          'header a,header nav button{font-size:200%!important}'):
                stress = p.add_style_tag(content=style)
                for width in (320, 390, 801, 820, 821, 1024, 1440):
                    p.set_viewport_size(dict(width=width, height=900))
                    outside = p.locator('header').evaluate("""el => {
                        const h = el.getBoundingClientRect()
                        const items = [...el.querySelectorAll('a,button')].filter(x=>x.offsetWidth)
                        return items.filter((x,i) => {
                            const a = x.getBoundingClientRect()
                            return a.left < -1 || a.right > innerWidth+1 || a.top < h.top-1 || a.bottom > h.bottom+1 ||
                                items.slice(i+1).some(y => {
                                    const b = y.getBoundingClientRect()
                                    return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
                                           Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
                                })
                        }).map(x=>x.innerText)
                    }""")
                    assert not outside, (file, width, outside)
                stress.evaluate("s => s.remove()")
        p.close()

        # Every shell leads home, by keyboard too. The header survives a save, a new view and a reload.
        p = page(browser, 390)
        for file in shells:
            p.goto(disk + file + ('#style/swiss-style' if file == 'directory.html' else ''))
            if file == 'directory.html':
                p.locator('#modal[open]').wait_for()
                p.keyboard.press('Escape')
            home = p.locator('header .logo')
            home.focus()
            assert home.evaluate("x => x.matches(':focus-visible') && getComputedStyle(x).outlineStyle !== 'none'"), file
            p.keyboard.press('Enter')
            p.wait_for_function("() => document.title === 'Design Style Library' && document.querySelector('#query')")
            assert p.url.split('/')[-1] in ('index.html', 'index.html#explore', file + '#explore'), p.url
        for route, label in views.items():
            p.goto(disk + 'index.html#' + route)
            p.locator('main h1').first.wait_for()
            assert p.title() == label + ' · ' + name if label else p.title().endswith(' · ' + name), (route, p.title())
            wordmark(p)
            clear(p, route)
        p.goto(disk + 'index.html')
        p.locator('.card [data-act=save]').first.click()
        wordmark(p)
        p.locator('header a[href="#saved"]').click()
        p.wait_for_function("() => document.title.startsWith('Saved')")
        p.go_back()
        p.wait_for_function("() => document.title === 'Design Style Library'")
        p.reload()
        wordmark(p)
        # The About panel identifies the library.
        p.evaluate("actions.about()")
        about = p.locator('#modal').inner_text()
        assert 'About the library' in about and not former.search(about)
        p.close()

        # Files saved under the former name restore into an empty browser and keep their format.
        for file, data in (('forma-backup.json', backup), ('forma-collection.json', collection)):
            p = page(browser, 390)
            p.goto(disk + 'index.html#saved')
            p.locator('[data-act=portable]').click()
            p.locator('#chooseBackup').wait_for()
            p.locator('#backupFile').set_input_files(dict(name=file, mimeType='application/json', buffer=json.dumps(data).encode()))
            p.locator('#dialog-title', has_text='Review restore').wait_for()
            assert not former.search(p.locator('#modal').inner_text().replace(file, ''))
            p.locator('[data-confirm]').click()
            p.locator('#undoRestore').wait_for()
            kept = p.evaluate("JSON.parse(localStorage.getItem('forma.v1'))")
            assert sorted(kept['saved']) == sorted(saved) and kept['mixes'] == [['news', 'synth', 'map']], kept
            p.reload()
            p.locator('[data-act=portable]').wait_for()
            assert sorted(p.evaluate('S.saved')) == sorted(saved)
            p.context.close()

        # An unusable file gets a plain message without either product name.
        p = page(browser, 390)
        p.goto(disk + 'index.html#saved')
        p.locator('[data-act=portable]').click()
        p.locator('#backupFile').set_input_files(dict(name='notes.json', mimeType='application/json', buffer=b'{"hello":1}'))
        p.wait_for_function("() => /Choose a (complete )?backup or collection/i.test(modal.innerText)")
        assert not former.search(p.locator('#modal').inner_text())
        assert not p.evaluate('S.saved.length')
        p.close()
    finally:
        browser.close()
assert not errors, errors
print('naming passed')
