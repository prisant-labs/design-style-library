"""Public museum sources, simplified shapes and an independent three-tone sketch."""
from pathlib import Path
from xml.etree import ElementTree as ET
import json
import sys
from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out = Path('_local/verification')
out.mkdir(exist_ok=True, parents=True)
records = json.loads(Path('catalog/guides.json').read_text('utf8'))
studies = {g['key']:g for g in records if 'values' in g}
works = {w['key']:w for w in json.loads(Path('catalog/objects.json').read_text('utf8'))}
assert list(studies) == 'sky-shape chalk-profile wash-distance lost-edge ink-diagonal night-reserve'.split()
assert len({g['art']['work'] for g in studies.values()}) == 6
for g in studies.values():
    w = works[g['art']['work']]
    assert w['license'] == 'CC0' and w['family'] in ('Painting', 'Drawing')
    assert g['family'] == 'Painting & drawing' and g['refs'][0]['url'] == w['url']
    assert len(g['values']['layers']) == 3
    assert all(layer['paths'] and layer['note'] for layer in g['values']['layers'])
assert {k:g['values'] for k,g in studies.items()} == json.loads(Path('catalog/values.json').read_text('utf8'))
errors = []


def click(action, value=''):
    p.locator(f'[data-va="{action}"][data-val="{value}"]').click()


def ready():
    p.wait_for_selector('#vaArt svg')
    p.evaluate('document.fonts.ready')
    p.evaluate("""Promise.all([...document.querySelectorAll('.vaWindow img,dialog[open] img')].map(i=>i.decode()))""")
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert p.locator('#vaArt svg').evaluate("""s=>{
        const paths=[...s.querySelectorAll('path')]
        return paths.every(p=>p.getTotalLength()>0 && p.getBBox().width>0)
    }""")
    assert not errors, errors[:3]


def parts():
    numbers = p.locator('.vaMeter span').all_text_contents()
    values = [int(x[:-1]) for x in numbers]
    assert len(values)==3 and sum(values)==100
    return values


def shot(name):
    ready()
    p.mouse.move(0,0)
    p.screenshot(path=out/('values-'+name+'.png'))


def export(kind):
    click('export')
    with p.expect_download() as d:
        click('save',kind)
    path=out/d.value.suggested_filename
    d.value.save_as(path)
    p.keyboard.press('Escape')
    return path


def check_svg(svg, key):
    text=svg.read_text('utf8')
    assert works[studies[key]['art']['work']]['url'] in text and 'CC0' in text
    assert not any(k in text for k in ['data:','file:','<script','<image','<foreignObject','href='])
    root=ET.fromstring(text)
    assert root.tag=='{http://www.w3.org/2000/svg}svg'
    assert root.get('viewBox')=='0 0 '+' '.join(map(str,studies[key]['values']['size']))
    return root


with sync_playwright() as pw:
    browser=pw.chromium.launch()
    try:
        p=browser.new_page(offline=not remote,viewport={'width':1390,'height':980},reduced_motion='reduce')
        p.set_default_timeout(22000 if remote else 7200)
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        p.on('console',lambda msg:errors.append(msg.text[:150]) if msg.type=='error' else None)
        p.goto(base+'directory.html#view?set=guides&Features=Value+studio')
        p.wait_for_selector('.lOpen')
        assert set(p.locator('.lOpen').evaluate_all('ns=>ns.map(n=>n.dataset.id)')) == set(studies)
        p.locator('.lOpen[data-id=sky-shape]').click()
        p.locator('#modal a[href="#values/sky-shape"]').click()
        ready()
        assert p.url.endswith('#values/sky-shape/study/3')
        shot('desk')
        for key,g in studies.items():
            click('pick',key)
            ready()
            assert p.locator('.vaCredit a').get_attribute('href')==works[g['art']['work']]['url']
            assert p.locator('.vaSource img').evaluate('i=>[i.naturalWidth,i.naturalHeight]')==g['values']['size']
            start=parts()
            assert min(start)>0
            click('pass',1)
            assert p.locator('#vaArt [data-layer^=pass-]').count()==1 and 0 in parts(), (key,parts())
            click('pass',2)
            assert p.locator('#vaArt [data-layer^=pass-]').count()==2
            click('pass',3)
            assert parts()==start
            root=check_svg(export('svg'),key)
            assert len(root.findall('{*}g'))==3
            assert len(root.findall('.//{*}path'))==sum(len(x['paths']) for x in g['values']['layers'])
        click('pick','chalk-profile')
        click('meter',2)
        assert p.locator('#vaArt [fill]').evaluate_all('a=>new Set(a.map(n=>n.getAttribute("fill"))).size')==2
        click('meter',2)
        click('mode','overlay')
        p.locator('#vaWipe').press('End')
        assert p.locator('#vaWipe').input_value()=='100'
        assert p.locator('#vaArt').evaluate("el=>getComputedStyle(el).clipPath").find('100%')>=0
        p.locator('#vaWipe').press('Home')
        click('grid')
        click('gray')
        click('soft')
        assert p.locator('.vaStudio.vaSoft.vaGrid.vaGray').count()
        p.locator('#vaWipe').press('ArrowRight')
        assert p.locator('#vaWipe').input_value()=='1'
        click('mode','paint')
        assert p.url.endswith('values/chalk-profile/paint/3/gray')
        assert parts()==[0,100,0]
        origin=p.url
        paper=p.locator('#vaPaper')
        paper.scroll_into_view_if_needed()
        rect=paper.bounding_box()
        x,y=rect['x'],rect['y']
        w,h=rect['width'],rect['height']
        p.mouse.move(x+w*.1,y+h*.9)
        p.mouse.down()
        p.mouse.move(x+w*.85,y+h*.21,steps=12)
        p.mouse.up()
        assert p.locator('#vaArt polyline').count()==1 and parts()[0]>3
        paper.press('3')
        paper.press('Space')
        paper.press('Shift+ArrowRight')
        assert p.locator('#vaArt [data-layer=brush] > *').count()==3
        paper.press('Control+z')
        assert p.locator('#vaArt [data-layer=brush] > *').count()==2
        click('redo')
        click('clear')
        assert parts()==[0,100,0]
        click('undo')
        click('base')
        assert p.locator('#vaArt [data-layer^=pass-]').count()==3
        click('undo')
        root=check_svg(export('svg'),'chalk-profile')
        assert len(root.findall('.//{*}polyline'))==2 and len(root.findall('.//{*}circle'))==1
        png=export('png').read_bytes()
        assert png[:4]==b'\x89PNG' and max(int.from_bytes(png[i:i+4],'big') for i in [16,20])==2400
        assert len(png)>10000 and p.url==origin
        assert 'polyline' not in p.evaluate('JSON.stringify([history.state,localStorage,sessionStorage])')
        click('mode','overlay')
        click('against')
        assert p.locator('.vaWindow > svg polyline').count()==2
        click('mode','paint')
        click('pick','lost-edge')
        p.go_back()
        ready()
        assert p.url==origin and p.locator('#vaArt [data-layer=brush] > *').count()==3
        p.reload()
        ready()
        assert p.url==origin and parts()==[0,100,0] and not p.locator('#vaArt [data-layer=brush] > *').count()
        p.goto(base+'index.html#style/cma-314367')
        p.locator('#modal a[href="#values/night-reserve"]').click()
        ready()
        click('sheet')
        p.wait_for_selector('.vaSheet img')
        shot('worksheet')
        assert p.locator('.vaBlank').count()==2 and p.locator('.vaKey li').count()==3
        p.pdf(path=out/'values.pdf',prefer_css_page_size=True,print_background=True)
        p.keyboard.press('Escape')
        p.goto(base+'wall.html#values/unknown/invalid/-7')
        ready()
        assert p.url.endswith('#values/sky-shape/study/3')
        for width in [940,390,320]:
            p.set_viewport_size({'width':width,'height':782})
            click('mode','overlay')
            ready()
            click('mode','paint')
            ready()
            assert p.locator('#vaPaper').bounding_box()['width']>200
            shot('brush-'+str(width))
            click('mode','study')
            ready()
        p.goto(base+'catalog.html#values/ink-diagonal')
        ready()
        assert not errors,errors[:3]
        print('Six source-aligned studies, passes, brushes, privacy, undo, return, paper, PNG and SVG passed.')
    finally:
        browser.close()
