"""Take a photo study to a shareable form, a closed solid and a scale drawing."""
from base64 import b64decode, b64encode
import json
from pathlib import Path
import struct
import sys
from xml.etree import ElementTree as ET

from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
errors = []


def catalog(name):
    return json.loads(Path(f'catalog/{name}.json').read_text(encoding='utf8'))


forms = catalog('vessels')
guides = {g['key']: g for g in catalog('guides') if 'vessel' in g}
works = {w['key']: w for w in catalog('objects')}
assert len(forms) == 6 and set(guides) == set(forms)
assert len({g['art']['work'] for g in guides.values()}) == len(forms)
for key, g in guides.items():
    assert forms[key] == g['vessel'] and g['family'] == 'Vessel forms'
    assert works[g['art']['work']]['license'] == 'CC0'
src = json.loads(Path('assets/shelf.js').read_text('utf8').split('=', 1)[1])
raw = b64decode(src.split(',')[1], validate=True)
assert raw[8:12] == b'WEBP' and b'EXIF' not in raw and b'XMP ' not in raw


def check_solid(obj, height):
    # Each edge has exactly one opposite. Every triangle has area after rounding.
    points, edges = [], set()
    volume = faces = 0
    for line in obj.splitlines():
        if line.startswith('v '):
            points.append(tuple(map(float, line.split()[1:])))
        if line.startswith('f '):
            a, b, c = [int(s)-1 for s in line.split()[1:]]
            assert min(a, b, c) >= 0
            for edge in [(a, b), (b, c), (c, a)]:
                assert edge not in edges
                edges.add(edge)
            (x, y, z), (i, j, k), (l, m, n) = points[a], points[b], points[c]
            u, v, w = ((j-y)*(n-z)-(k-z)*(m-y), (k-z)*(l-x)-(i-x)*(n-z), (i-x)*(m-y)-(j-y)*(l-x))
            assert u*u+v*v+w*w > 0
            volume += (x*u+y*v+z*w)/6
            faces += 1
    assert faces == 2*len(points)-4 and faces > 100000 and volume > 0
    assert all((b, a) in edges for a, b in edges)
    assert min(y for x, y, z in points) == 0 and max(y for x, y, z in points) == height
    return max(x for x, y, z in points)-min(x for x, y, z in points)


def press(action, key=''):
    p.locator(f'[data-act="{action}"][data-id="{key}"]:visible').first.click()


def download(kind):
    with p.expect_download() as result:
        press('vsDownload', kind)
    file = result.value
    file.save_as(out/file.suggested_filename)
    return file.path().read_bytes()


def ready():
    p.wait_for_selector('.vs')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert p.locator('.vsShelf img').count() == 6


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, viewport={'width': 1410, 'height': 990}, reduced_motion='reduce')
        p.set_default_timeout(24000 if remote else 9000)
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
        p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:v=>window.copied=v}})")
        p.goto(base+'directory.html#view?set=guides&Features=Vessel+studio')
        p.wait_for_selector('.lOpen')
        assert set(p.locator('.lOpen').evaluate_all('a=>a.map(b=>b.dataset.id)')) == set(forms)
        p.locator('.lOpen[data-id=bottle-form]').click()
        p.locator('dialog a[href="#vessel/bottle-form"]').click()
        ready()
        assert not p.evaluate('window.FORMA_SHELF')
        start = p.url
        before = p.evaluate('JSON.stringify(S)')
        dot = p.locator('.vsHandle[data-station="2"]')
        box = dot.bounding_box()
        x, y = box['x']+box['width']/2, box['y']+box['height']/2
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(x+30, y, steps=5)
        p.mouse.up()
        p.wait_for_selector('#vsUndo:enabled')
        assert int(p.input_value('#vsWidth2')) > 0
        press('vsUndo')
        assert p.url == start
        dot.press('Shift+ArrowLeft')
        assert p.input_value('#vsWidth2') == '-5'
        p.locator('#vsHeight').press('End')
        p.select_option('#vsRibs', '12')
        press('vsColor', 'celadon')
        press('vsMode', 'scale')
        p.wait_for_selector('#vsScene[style*="--shelf"]')
        assert p.locator('#vsTilt').is_disabled() and not dot.is_visible()
        assert p.url.endswith('#vessel/bottle-form/celadon.12.320.11/0,0,-5,0,0/scale')
        assert p.evaluate('JSON.stringify(S)') == before
        p.screenshot(path=out/'vessel-scale.png')
        press('vsLink')
        assert p.evaluate('window.copied') == 'https://projects.prisantlabs.com/design-style-library/#'+p.url.split('#')[1]
        press('vsMode', 'section')
        assert p.locator('#vsCut text').all_text_contents()[2] == p.inner_text('#vsVal2')
        press('vsSave')
        ref = works[guides['bottle-form']['art']['work']]['url']
        obj = download('obj').decode()
        assert ref in obj
        diameter = check_solid(obj, 320)
        svg = download('svg').decode()
        doc = ET.fromstring(svg)
        assert ref in svg and '20 mm' in svg
        assert abs(float(doc.get('width')[:-2])-42-diameter) < .001 and doc.get('height') == '378mm'
        assert doc.find(".//*[@id='wall']").get('d').endswith('Z')
        for kind in ['png', 'shelf']:
            data = download(kind)
            assert data[:4] == b'\x89PNG' and struct.unpack('>II', data[16:24]) == (1360, 1088)
            # Compare an empty corner and the shaded body in both downloads.
            alpha = p.evaluate("""async url=>{
                const img=new Image();img.src=url;await img.decode()
                const ctx=document.createElement('canvas').getContext('2d')
                ctx.drawImage(img,0,0,200,160)
                return [0,100].map(x=>ctx.getImageData(x,80,1,1).data[3])
            }""", 'data:image/png;base64,'+b64encode(data).decode())
            assert alpha == ([0, 255] if kind == 'png' else [255, 255])
        p.keyboard.press('Escape')
        press('vsReset')
        assert p.input_value('#vsHeight') == '180'
        press('vsMode', 'form')
        assert p.url == start
        p.go_back()
        p.wait_for_selector('.lOpen')
        assert p.locator('.lOpen').count() == 6
        p.goto(base+'index.html#tools')
        p.select_option('#toolOutput', 'OBJ')
        assert p.locator('.tkGo').count() == 1
        p.locator('.tkGo').click()
        ready()
        for key, form in forms.items():
            press('vsPick', key)
            assert p.input_value('#vsHeight') == str(form['height'])
            assert p.locator('.vsReference a').first.get_attribute('href') == works[guides[key]['art']['work']]['url']
            assert p.evaluate("""()=>{const g=queue.find(g=>g.key===location.hash.split('/')[1])
                return [-45,55].every(d=>vesselShape.shape(g,{edit:Array(5).fill(d),flutes:24,height:80})
                    .rings.every(p=>p.r>p.relief))}""")
        press('vsMode', 'scale')
        p.locator('#vsHeight').press('End')
        assert p.locator('#vsLimit').is_visible()
        press('vsFit')
        assert not p.locator('#vsLimit').is_visible() and int(p.input_value('#vsHeight')) < 320
        press('vsUndo')
        assert p.locator('#vsLimit').is_visible()
        p.set_viewport_size({'width': 320, 'height': 745})
        for route in ['constructor', 'bottle-form/constructor.6.120.2/0,0,0,0,0',
                      'bottle-form/ink.6.200.36/0,0,0,0,0', 'bottle-form/ash.0.250.23/2,,,5,4']:
            p.goto(base+'wall.html#vessel/'+route)
            ready()
            assert p.url.endswith('#vessel/bottle-form/ink.0.180.11/0,0,0,0,0'), p.url
        press('vsMode', 'source')
        press('vsPick', 'fluted-body')
        ready()
        assert p.locator('#vsMuseum img').is_visible()
        p.locator('#vsMuseum img').evaluate('i=>i.decode()')
        p.screenshot(path=out/'vessel-phone.png')
        p.go_back()
        assert '/bottle-form/' in p.url and p.url.endswith('/source')
        p.goto(base+'catalog.html#vessel/low-jar/ink.24.120.35/12,14,13,-4,2/section')
        ready()
        assert p.input_value('#vsWidth4') == '2' and p.locator('#vsCut').is_visible()
        assert not errors, errors
        print('Six vessel forms, contour editing, scale, photo, history, signed volume, OBJ, SVG and both PNG exports passed.')
    finally:
        browser.close()
