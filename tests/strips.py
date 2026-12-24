"""Keep strip layouts legible in the profile, Mixer and offline prototype."""
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else Path.cwd().as_uri() + '/'
keys = [g['key'] for g in json.loads(Path('catalog/guides.json').read_text('utf8')) if g['layout'] == 'strips']
assert 'ikat' in keys
errors = []


def readable(proof, label):
    result = proof.evaluate(r"""root => {
        const cards = [...root.querySelectorAll('.entry')];
        const problems = [];
        function luminance(css) {
            const [r,g,b] = css.match(/\d+/g).slice(0,3).map(n => n/255)
                .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
            return .2126*r + .7152*g + .0722*b;
        }
        for (const card of cards) {
            const text = card.querySelector('.rName');
            const ink = getComputedStyle(text).color;
            const panel = getComputedStyle(card).backgroundColor;
            if (panel === ink || panel === 'transparent' || panel === 'rgba(0, 0, 0, 0)')
                problems.push('missing card background');
            if (panel.startsWith('rgb(') && ink.startsWith('rgb(')) {
                const a = luminance(panel), b = luminance(ink);
                if ((Math.max(a,b)+.05)/(Math.min(a,b)+.05) < 4.5)
                    problems.push('low title contrast');
            }
            const box = text.getBoundingClientRect();
            if (box.width < 12 || card.scrollWidth > card.clientWidth + 1)
                problems.push('squeezed or overflowing title');
        }
        return [cards.length, problems];
    }""")
    count, problems = result
    assert count > 1 and not problems, (label, count, problems[:3])


def tap(p, action, value=None):
    arg = f'[data-id="{value}"]' if value else ''
    p.locator(f'#modal [data-act="{action}"]{arg}').first.press('Enter')


out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw, TemporaryDirectory(dir=out) as temp:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=base.startswith('file:'), viewport={'width': 320, 'height': 850}, reduced_motion='reduce')
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.set_default_timeout(20000 if base.startswith('https:') else 7000)
        for key in keys:
            p.goto(base + 'index.html#style/' + key)
            p.locator(f'#modal [data-act=brief][data-id="{key}"]').wait_for()
            tap(p, 'pfFormat', 'm')
            p.evaluate('document.fonts.ready')
            readable(p.locator('#modal .pfDemo .proof.k-strips'), (key, 'profile'))

        p.goto(base + 'index.html#style/ikat')
        p.locator('#modal [data-act=brief][data-id=ikat]').wait_for()
        tap(p, 'pfFormat', 'm')
        tap(p, 'remix')
        stage = p.locator('#working .proof.k-strips')
        stage.wait_for()
        readable(stage, 'Mixer')
        stage.locator('.entry').nth(1).press('Enter')
        assert stage.locator('.entry.selected').nth(0).get_attribute('aria-pressed') == 'true'

        p.goto(base + 'index.html#style/ikat')
        tap(p, 'brief')
        tap(p, 'edit')
        p.fill('#edit [name=title]', 'Warp Notes')
        p.fill('#edit [name=list]', 'Plum | Sample 01 | First\nTeal | Sample 02 | Second\nOchre | Sample 03 | Third')
        p.locator('#edit button[type=submit]').press('Enter')
        with p.expect_download(timeout=30000) as grab:
            tap(p, 'prototype')
        path = Path(temp) / 'swatches.html'
        grab.value.save_as(path)
        demo = browser.new_page(offline=True, viewport={'width': 320, 'height': 820}, reduced_motion='reduce')
        demo.on('pageerror', lambda e: errors.append(str(e)))
        demo.goto(path.resolve().as_uri())
        for medium, width in [('m', 320), ('d', 390), ('w', 1200), ('d', 1200), ('p', 1080)]:
            demo.set_viewport_size({'width': width, 'height': 820})
            demo.select_option('#edition', medium)
            proof = demo.locator('#view .proof.k-strips')
            readable(proof, (medium, width))
            row = proof.locator('.entry').nth(1)
            if medium != 'p':
                row.press('Enter')
                assert row.evaluate("""n=>{
                    const css = getComputedStyle(n);
                    return n.matches(':focus-visible') && parseFloat(css.outlineOffset)<0
                           && css.outlineColor !== css.backgroundColor;
                }""")
            # The printed index is static and carries over the previous selection.
            assert row.get_attribute('aria-pressed') == 'true'
            name = row.locator('.rName')
            assert name.inner_text() == 'Teal'
            assert name.evaluate('n=>n.getBoundingClientRect().height <= parseFloat(getComputedStyle(n).lineHeight) * 1.25'), (medium, width)
            assert demo.evaluate('document.documentElement.scrollWidth<=innerWidth')
        demo.emulate_media(media='print')
        assert demo.locator('#view .page .entry').first.evaluate("n=>getComputedStyle(n).display==='flex'")
        demo.close()

        # More than twelve records switches to the scrolling register.
        tap(p, 'edit')
        p.fill('#edit [name=list]', '\n'.join(f'Swatch {i:02d} | Sample {i:02d} | Keep the edge sharp' for i in range(1, 16)))
        p.locator('#edit button[type=submit]').press('Enter')
        p.select_option('#briefMedium', 'm')
        with p.expect_download(timeout=30000) as grab:
            tap(p, 'prototype')
        register = Path(temp) / 'register.html'
        grab.value.save_as(register)
        demo = browser.new_page(offline=True, viewport={'width': 320, 'height': 820}, reduced_motion='reduce')
        demo.on('pageerror', lambda e: errors.append(str(e)))
        demo.goto(register.resolve().as_uri())
        shelf = demo.locator('.registerIndex')
        assert shelf.locator('.entry').count() == 15
        readable(shelf, 'register')
        shelf.locator('.entry.selected').press('End')
        assert shelf.locator('.entry.selected .rName').inner_text() == 'Swatch 15'
        assert not errors, errors
        print('PASS • strip cards in', len(keys), 'profiles, Mixer and offline formats')
    finally:
        browser.close()
