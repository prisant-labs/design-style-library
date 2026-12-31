"""Prove a color travels from a CC0 work to one finish, its link and board."""
import base64
import hashlib
import json
from pathlib import Path
import re
import struct
import sys
from playwright.sync_api import sync_playwright

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
objects = json.loads(Path('catalog/objects.json').read_text(encoding='utf8'))
paintings = {g['key']: g for g in objects if g['family'] == 'Painting'}
pack = json.loads(Path('assets/room.js').read_text(encoding='utf8').split('=', 1)[1])
assert set(pack['art']) == set(paintings)
for key, g in paintings.items():
    assert g['license'] == 'CC0'
    assert pack['art'][key]['hash'] == hashlib.sha256(Path(g['image']).read_bytes()).hexdigest()
for src in [pack['light'], pack['mask'], *(v['src'] for v in pack['art'].values())]:
    assert src.startswith('data:image/webp;base64,')
    raw = base64.b64decode(src.split(',')[1], validate=True)
    assert raw[8:12] == b'WEBP' and b'EXIF' not in raw and b'XMP ' not in raw


def press(act, value=''):
    p.locator(f'[data-act="{act}"][data-id="{value}"]:visible').first.click()


def swatches():
    return p.locator('.rmRole code').all_text_contents()


def room_pixels():
    return p.locator('#rmStage').evaluate("""canvas=>{
      const c=canvas.getContext('2d')
      return [[.12,.13],[.265,.54],[.77,.57],[.82,.75]].map(([x,y])=>
        Array.from(c.getImageData(x*canvas.width,y*canvas.height,1,1).data))
    }""")


def ready():
    p.wait_for_selector('#rmStage')
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    assert len(swatches()) == 3 and all(re.fullmatch('#[A-F0-9]{6}', s) for s in swatches())


errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, viewport={'width': 1350, 'height': 970}, reduced_motion='reduce')
        p.set_default_timeout(26000 if remote else 9000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>window.copied=t}})")
        p.goto(base+'index.html#tools')
        p.wait_for_selector('[data-tool="room"]')
        assert p.evaluate("!window.FORMA_ROOM")
        p.locator('[data-tool="room"]').click()
        ready()
        assert p.locator('.rmChoice').count() == 6
        assert p.evaluate("Promise.all(Object.values(FORMA_ROOM.art).map(a=>{const i=new Image();i.src=a.src;return i.decode()})).then(()=>true)")
        start = swatches()
        original = p.url
        assert len(set(start)) == 3
        p.screenshot(path=out/'reading-room.png')
        before = room_pixels()
        # Select the actual chair in the 3D render. A background click should do nothing.
        stage = p.locator('#rmStage')
        box = stage.bounding_box()
        for x, y in [(.265,.54), (.82,.75)]:
            stage.click(position={'x':box['width']*x,'y':box['height']*y})
        assert p.locator('#rmTarget').inner_text() == 'chair'
        source = p.locator('#rmSource')
        source.hover(position={'x':75,'y':90})
        p.wait_for_selector('#rmLens')
        p.screenshot(path=out/'reading-lens.png')
        source.click(position={'x':75,'y':90})
        after = room_pixels()
        assert [a != b for a,b in zip(before,after)] == [False,True,False,False], (before,after)
        assert swatches()[1] == p.locator('#rmLens code').inner_text()
        changed = p.url
        source.press('Shift+ArrowRight')
        assert changed != p.url
        press('rmUndo')
        assert p.url == changed
        press('rmReset')
        assert original == p.url
        press('rmRotate')
        assert swatches() == start[-1:]+start[:2]
        press('rmNeutral')
        assert p.locator('#rmDownload').is_disabled()
        press('rmNeutral')
        press('rmLink')
        link = p.evaluate('window.copied')
        assert link.endswith('#'+p.url.split('#')[1]) and link.startswith('https://')
        assert re.fullmatch(r'room/cma-\d+/\d{1,3}(-\d{1,3}){5}', link.split('#')[1])
        p.go_back()
        p.wait_for_selector('#toolSearch')
        p.go_forward()
        ready()
        assert swatches() == start[-1:]+start[:2]
        press('rmAll')
        assert p.locator('.rmGallery button').count() == len(paintings)
        press('rmChoose', 'cma-138008')
        ready()
        assert p.locator('.rmCredit').inner_text().startswith(paintings['cma-138008']['name'][:45])
        with p.expect_download() as download:
            press('rmBoard')
        assert download.value.suggested_filename == 'design-style-library-room-cma-138008.png'
        board = out/'reading-long-title.png'
        download.value.save_as(board)
        png = board.read_bytes()
        assert png.startswith(b'\x89PNG') and struct.unpack('>II', png[16:24]) == (1620, 1650)
        p.go_back()
        ready()
        assert swatches() == start[-1:]+start[:2]
        p.goto(base+'directory.html#room/cma-715339/0-0-999-999-0-999')
        ready()
        assert p.url.endswith('0-0-999-999-0-999')
        p.set_viewport_size({'width':390,'height':844})
        press('rmSelect','2')
        source.click(position={'x':48,'y':80})
        assert p.locator('#rmStage').bounding_box()['y'] >= -2
        assert swatches()[2] != start[2]
        p.mouse.move(1,1)
        p.screenshot(path=out/'reading-phone.png')
        p.set_viewport_size({'width':320,'height':672})
        p.goto(base+'index.html#room/unknown/0-0-0-0-0-0')
        ready()
        assert swatches() == start and 'unknown' not in p.url
        p.goto(base+'index.html#room/cma-680376/99999-2-3-4-5-6')
        ready()
        assert swatches() == start
        p.goto(base+'index.html#style/cma-132924')
        p.locator('dialog a[href="#room/cma-132924"]').click()
        ready()
        assert not p.locator('dialog').is_visible()
        assert 'cma-132924' in p.url
        if not remote:
            p.route('**/assets/room.js*', lambda route: route.abort())
            p.reload()
            p.wait_for_selector('[data-act=rmRetry]')
            p.unroute('**/assets/room.js*')
            press('rmRetry')
            ready()
        assert not errors, errors
        print('Reading room checked with',len(paintings),'paintings, six starting studies, three finishes and a portable board.')
    finally:
        browser.close()
