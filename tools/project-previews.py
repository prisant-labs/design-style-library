"""Capture project variations directly from the offline editors in a clean tab."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path('index.html').resolve().as_uri()
subjects = {
    'graphic': '.cpCard:first-child img',
    'interiors': '#rmStage',
    'objects': '#vsScene',
    'painting': '#vaArt svg',
}

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        tab = browser.new_page(offline=True, viewport={'width': 1340, 'height': 980},
                               reduced_motion='reduce')
        for project, selector in subjects.items():
            tab.goto(base+'#tools/project/'+project)
            settings = tab.locator('[data-preset]').evaluate_all('a=>a.map(b=>b.dataset.preset)')
            assert len(settings) == 3
            for i, preset in enumerate(settings):
                tab.goto(base+'#'+preset)
                subject = tab.locator(selector)
                subject.wait_for()
                tab.evaluate('document.fonts.ready')
                assert tab.url.endswith('#'+preset)
                if project == 'graphic':
                    assert tab.input_value('#cpTitle') == 'Hidden Flora'
                    subject.evaluate('i=>i.decode()')
                if project == 'objects':
                    tab.wait_for_selector('#vsScene[style*="--shelf"]')
                    tab.evaluate('async()=>{const i=new Image();i.src=FORMA_SHELF;await i.decode()}')
                ext = 'png' if project in ('graphic', 'painting') else 'jpg'
                output = Path('tour')/f'{project}-{i}.{ext}'
                subject.screenshot(path=output, style='.vsPlate{visibility:hidden}#rmStage{border-radius:0}',
                                   **({'quality': 92} if ext == 'jpg' else {}))
                print(output, preset, tab.locator('.rmRole code').all_text_contents())
    finally:
        browser.close()
