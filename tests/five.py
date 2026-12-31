"""Exercise shortlists with the local catalog or an explicit public base URL."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

folder = Path('_local/verification')
folder.mkdir(parents=True, exist_ok=True)
live = len(sys.argv) > 1
base = sys.argv[1].rstrip('/') if live else Path.cwd().as_uri()
directory = base + '/directory.html'
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=not live, viewport={'width': 1440, 'height': 1050})
        page.set_default_timeout(18000 if live else 5500)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)

        def visit(url):
            page.goto(url)
            page.wait_for_selector('#libList')

        def action(name):
            return page.locator(f'[data-lib="{name}"]:visible').first

        def keys():
            return page.evaluate('queue.map(g => g.key)')

        def shot(name):
            page.mouse.move(1, 1)
            page.evaluate("""async () => {
                await document.fonts.ready
                await Promise.all([...document.querySelectorAll('#libList img')].map(i => {
                    i.loading = 'eager'
                    return i.decode()
                }))
            }""")
            page.screenshot(path=folder / f'{name}.png')

        visit(directory)
        action('five').focus()
        page.keyboard.press('Enter')
        assert len(set(keys())) == 5
        assert page.evaluate('new Set(queue.map(g => g.family)).size') == 5
        first = keys()
        action('keep').click()
        action('again').click()
        assert keys()[0] == first[0] and set(keys()[1:]).isdisjoint(first)
        prior = keys()
        action('swap').click()
        assert len(set(prior) & set(keys())) == 4 and keys()[0] == first[0]
        chosen = keys()
        link = page.url
        assert 'five=1' in link
        shot('five')
        fresh = browser.new_page(offline=not live)
        fresh.goto(link)
        fresh.wait_for_selector('.fiveList')
        assert fresh.evaluate('queue.map(g => g.key)') == chosen
        fresh.close()
        action('saveFive').click()
        assert page.evaluate('queue.every(g => S.saved.includes(g.key))')
        action('five').click()
        assert len(keys()) > 5 and 'five=1' not in page.url
        page.locator('[data-flag="saved"]').first.check()
        action('five').click()
        assert set(keys()) == set(chosen)
        assert 'picks=' not in page.url and 'held=' not in page.url

        specimen = directory + '#view?set=guides&Medium=Desktop+app&Mood=Quiet&Density=Dense&omit=neon&five=1'
        visit(specimen)
        before = keys()
        assert 'cabinet' in before and len(before) <= 5
        assert page.evaluate("""queue.every(g=>g.best.includes('d') && g.density===3 &&
            g.moods.includes('quiet') && !g.moods.includes('neon'))""")
        # A fixture independent of future guide count exercises voluntary relaxation.
        visit(directory + '#view?set=guides&q=risograph&Density=Airy&five=1')
        assert not keys()
        action('relax').click()
        assert 'riso' in keys() and 'risograph' in page.url
        action('undoRelax').click()
        assert not keys() and 'Density=Airy' in page.url
        visit(specimen)
        if len(before) < 5:
            action('relax').click()
            assert set(before) <= set(keys()) and len(keys()) > len(before)
            assert 'omit=neon' in page.url and 'Mood=Quiet' in page.url
            action('undoRelax').click()
            assert keys() == before
        shot('five-brief')
        visit(directory + '#view?set=guides&five=1&picks=wood,wood,missing,cma-95381&held=missing')
        assert len(set(keys())) == 5 and page.evaluate('queue.every(g=>!g.image)')
        visit(directory + '#view?set=works&five=1')
        assert len(keys()) == 5 and page.evaluate('queue.every(g=>g.image)')
        visit(directory + '#view?set=guides&five=1')
        for width in [320, 390, 600, 738, 820, 1024, 1366]:
            page.set_viewport_size({'width': width, 'height': 900})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
            if width == 390:
                shot('five-phone')
                action('keep').click()
                action('again').click()
                assert page.locator('[data-lib="keep"][aria-pressed="true"]').count() == 1
        assert not errors, errors[:5]
        print('PASS • Five distinct directions, replacement, locking, saved sets, private filters, recovery and replays')
    except Exception:
        print(errors[:5])
        page.screenshot(path=folder/'five-failed.png')
        raise
    finally:
        browser.close()
