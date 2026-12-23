"""Decorated paper discovery, measurement, one-sheet output and tab-only copy."""
from pathlib import Path
import re
import sys
from xml.etree import ElementTree as ET

from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
keys = ['spot-marbling', 'nonpareil', 'pulled-paste', 'combed-paste', 'italian-block', 'dutch-gilt']
errors = []


def press(action, key=''):
    p.locator(f'[data-act="{action}"][data-id="{key}"]:visible').first.click()


def state():
    return p.evaluate('[S.mix,S.case,S.custom,S.saved,S.mixes,S.locks,S.selected]')


def fits():
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), p.viewport_size
    assert p.locator('#bdStage').evaluate("""e=>{
       const a=e.getBoundingClientRect(), b=e.firstElementChild.getBoundingClientRect()
       return b.left>=a.left-1 && b.right<=a.right+1 && b.top>=a.top-1 && b.bottom<=a.bottom+1
    }"""), p.viewport_size


def print_page(label, stock):
    p.emulate_media(media='print')
    pdf = p.pdf(prefer_css_page_size=True, print_background=True)
    p.emulate_media(media='screen')
    (out / f'bind-{label}-{stock}.pdf').write_bytes(pdf)
    assert len(re.findall(rb'/Type\s*/Page\b', pdf)) == 1, (label,stock)
    box = re.search(rb'/MediaBox\s*\[0 0 ([0-9.]+) ([0-9.]+)\]', pdf)
    assert box
    size = (841.89,595.28) if stock == 'a4' else (792,612)
    assert all(abs(float(raw)-goal)<2 for raw,goal in zip(box.groups(),size)), box.groups()


def export(label, count=1):
    with p.expect_download(timeout=30000) as grab:
        press('bdSave')
    file = out / f'bind-export-{label}.svg'
    grab.value.save_as(file)
    root = ET.parse(file).getroot()
    assert root.get('width').endswith('mm') and root.get('height').endswith('mm')
    assert len(root.findall('.//{*}metadata')) == count
    assert not root.findall('.//{*}image') and not root.findall('.//{*}script')
    ids = [node.get('id') for node in root.iter() if node.get('id')]
    assert len(ids) == len(set(ids))
    text = file.read_text('utf8')
    assert set(re.findall(r'url\(#([^)]*)\)',text)) <= set(ids)
    assert 'Forma contributors' in text
    return file


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, viewport={'width': 1360, 'height': 934}, reduced_motion='reduce')
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.set_default_timeout(17000 if remote else 6000)
        for view in ('wall', 'catalog', 'directory'):
            p.goto(base+view+'.html#view?set=guides&Family=Decorated+papers')
            p.wait_for_selector('#libSearch')
            assert set(p.evaluate('queue.map(g=>g.key)')) == set(keys)
        start = state()
        p.locator('.lOpen[data-id="nonpareil"]').first.click()
        p.locator('dialog [href="#bindery/nonpareil"]').click()
        p.wait_for_selector('#bdStage')
        assert p.locator('.bdPick').count() == 6
        assert p.locator('.bdPick[aria-pressed=true]').get_attribute('data-id') == 'nonpareil'
        for w in (1440, 980, 801, 790, 390, 320):
            p.set_viewport_size({'width': w, 'height': 846})
            for mode in ('front', 'back', 'shelf', 'flat', 'swatches'):
                press('bdSide', mode)
                fits()
        p.set_viewport_size({'width': 1360, 'height': 934})
        p.set_viewport_size({'width': 320, 'height': 720})
        press('bdSide','back')
        p.fill('#bdTitle','Live edit')
        assert 'Live edit' in p.locator('#bdMini').text_content()
        assert p.locator('#bdStage').get_attribute('data-side') == 'front'
        press('bdZoom')
        fits()
        press('bdReset')
        p.set_viewport_size({'width': 1360, 'height': 934})
        for key in keys:
            p.locator(f'.bdPick[data-id="{key}"]').press('Enter')
            assert p.url.endswith('#bindery/'+key)
            assert p.locator('#bdStage image').get_attribute('href') == f'assets/vectors/{key}.svg'
            assert p.locator('#bdHeading').inner_text() == p.evaluate('k=>item(k).name', key)
            assert p.locator('#bdOther a').get_attribute('href') == '#pair/'+keys[keys.index(key)//2*2]
            export(key)
        press('bdSide', 'flat')
        for stock, trim in [('a4',271), ('letter',253.4)]:
            p.select_option('#bdStock',stock)
            print_page('jacket',stock)
            p.select_option('#bdSize','custom')
            for width, height in [(110,100),(70,178)]:
                p.fill('#bdWidth', str(width))
                p.fill('#bdHeight', str(height))
                p.locator('#bdSpine').press('End')
                assert p.locator('#bdPrint svg svg').first.get_attribute('height') == str(height)
                assert float(p.locator('#bdPrint svg svg').first.get_attribute('width')) == trim
                legend = p.locator('#bdLegend').text_content()
                assert f'{(trim-2*width-14)/2:g} mm flaps' in legend
                assert ('14 mm spine' in legend)
                p.locator('#bdSpine').press('Home')
                assert '0 mm spine' in p.locator('#bdLegend').text_content()
            p.fill('#bdTitle', 'Unshared <b>book</b>')
            p.fill('#bdLine', 'Moss & water')
            p.select_option('#bdLabel','ink')
            p.select_option('#bdLevel','low')
            p.locator('#bdScale').press('End')
            p.locator('#bdSlide').press('Home')
            assert p.locator('#bdScale').input_value() == '220'
            press('bdSide','front')
            assert 'Unshared' in p.locator('.bdCover').text_content()
            assert p.locator('.bdCover b').count() == 0
            file = export(stock+'-custom')
            assert 'Moss &amp; water' in file.read_text('utf8')
            press('bdSide','swatches')
            assert p.locator('#bdPrint image').count() == 6
            assert 'Unshared' not in export(stock+'-samples',6).read_text('utf8')
            print_page('swatches',stock)
            press('bdReset')
            press('bdSide','flat')
        p.fill('#bdTitle', 'Unshared <b>book</b>')
        for label in ('ink','none','cream'):
            p.select_option('#bdLabel',label)
            assert ('Unshared' in p.locator('#bdPrint').text_content()) == (label!='none')
        assert state() == start
        assert 'Unshared' not in p.evaluate('JSON.stringify([location.href,history.state,localStorage])')
        p.go_back()
        p.wait_for_selector('#libSearch')
        assert set(p.evaluate('queue.map(g=>g.key)')) == set(keys)
        p.goto(base+'index.html#bindery/shelf')
        p.wait_for_selector('.bdShelf button')
        assert p.locator('.bdShelf .bdBlock').count() == 6
        assert p.locator('.bdShelf .bdCover').evaluate_all('els=>els.every(e=>e.clientWidth>72&&e.clientHeight>100)')
        p.locator('.bdShelf button[data-id="italian-block"]').press('Enter')
        assert p.url.endswith('#bindery/italian-block')
        assert p.locator('#bdStage').get_attribute('data-side')=='front'
        p.goto(base+'index.html#bindery/swatches')
        p.wait_for_selector('#bdStage[data-side=swatches]')
        assert not p.locator('#bdOther').is_visible()
        assert p.locator('#bdPrint image').count() == 6
        p.goto(base+'index.html#bindery/not-a-paper')
        p.wait_for_selector('#bdStage')
        assert p.url.endswith('#bindery/spot-marbling')
        assert p.input_value('#bdTitle') == 'River Studies'
        assert not errors,errors
        print('PASS • six illustrated papers, three directories, responsive proof, private labels, folds, SVG and A4/Letter')
    finally:
        browser.close()
