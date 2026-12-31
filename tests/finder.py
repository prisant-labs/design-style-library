"""Verify image discovery through all four shells, in a tab with no network by default."""
from pathlib import Path
import base64
import json
import sys

from playwright.sync_api import sync_playwright
from guide_counts import GUIDE_COUNT, PICTURE_COUNT

remote = len(sys.argv) > 1
base = sys.argv[1].rstrip('/')+'/' if remote else Path.cwd().as_uri()+'/'
out = Path('_local/verification')
out.mkdir(parents=True, exist_ok=True)
studies = json.loads(Path('catalog/details.json').read_text('utf8'))
works = {g['key']: g for g in json.loads(Path('catalog/objects.json').read_text('utf8'))}
pack = json.loads(Path('assets/details.js').read_text('utf8').split('=', 1)[1])
assert len(studies) == 6 and len(pack) == 6
for d in studies:
    g = works[d['key']]
    assert g['license'] == 'CC0' and len(d['regions']) == 2
    assert base64.b64decode(pack[g['key']].split(',')[1], validate=True) == Path(g['image']).read_bytes()

errors, requests = [], []
panel = '#pictureSearch'
secret = 'private-reference-417'
file = {'name': secret+'.webp', 'mimeType': 'image/webp', 'buffer': Path('assets/objects/152490.webp').read_bytes()}


def button(kind, val=''):
    return p.locator(f'[data-pic="{kind}"][data-value="{val}"]').first


def keys():
    return p.locator('#picResults .cover').evaluate_all('nodes=>nodes.map(n=>n.dataset.id)')


def colors():
    return p.locator('#picColors button').evaluate_all('nodes=>nodes.map(n=>n.dataset.value)')


def ready():
    p.wait_for_selector('#picResults .cover')
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert p.locator(panel).evaluate("d=>d.scrollWidth<=d.clientWidth+1")


def shot(name):
    p.evaluate("document.fonts.ready")
    p.evaluate("""Promise.all([...document.querySelectorAll('dialog[open] img')].slice(0,16)
        .map(i=>{i.loading='eager';return i.decode()}))""")
    p.screenshot(path=out/('finder-'+name+'.png'))


def private():
    assert secret not in p.evaluate("""JSON.stringify([document.documentElement.innerHTML,location.href,
        history.state,localStorage,sessionStorage,document.title])""")
    assert not any(secret in u for u in requests)
    assert all(u.startswith(base) for u in requests)
    assert not errors, errors[:3]


def choose(payload):
    with p.expect_file_chooser() as fc:
        p.locator('.dropImage').click()
    fc.value.set_files(payload)


def closed():
    p.wait_for_selector('#pictureSearch', state='hidden')
    assert not p.locator('#pictureSearch canvas,#picEvidence').count()


def back_to_matches():
    p.wait_for_selector('#modal', state='hidden')
    p.wait_for_function("()=>!!history.state?.picVisit&&!history.state.picPeek")
    ready()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        p = browser.new_page(offline=not remote, viewport={'width': 1410, 'height': 955}, reduced_motion='reduce')
        p.set_default_timeout(21000 if remote else 8000)
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
        p.on('request', lambda r: requests.append(r.url))
        p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>window.copied=t}})")
        p.goto(base+'directory.html')
        p.fill('#libSearch', 'paper')
        p.locator('#libSearch').press('Tab')
        origin = p.url
        before = p.evaluate('queue.map(g=>g.key)')
        p.locator('[data-act=picture]').first.click()
        assert len(before) and p.locator('.picExamples button').count() == len(studies)
        assert not p.evaluate('window.FORMA_DETAILS')
        choose({'name': secret+'.png', 'mimeType':'image/png', 'buffer': b'not a picture'})
        p.locator('#status').get_by_text('Could not read that picture.').wait_for()
        assert p.locator('.dropImage').is_visible()
        choose(file)
        ready()
        assert not p.evaluate('window.FORMA_DETAILS') and p.url.endswith('#picture')
        assert p.locator('#picResults progress').get_attribute('max') == str(PICTURE_COUNT)
        p.locator('[data-act=findLens][data-id=form]').click()
        assert keys()[0] == 'night-rain'
        initial = colors()
        canvas = p.locator('#picBoard').bounding_box()
        def xy(x,y):
            return canvas['x']+canvas['width']*x, canvas['y']+canvas['height']*y
        p.mouse.move(*xy(.06,.77))
        p.mouse.down()
        p.mouse.move(*xy(.27,.92), steps=4)
        p.mouse.up()
        assert colors() != initial and len(keys()) == 12
        frame = p.locator('#picFrame')
        assert abs(frame.bounding_box()['width']/canvas['width']-.21)<.015
        left = frame.bounding_box()['x']
        frame.press('Shift+ArrowRight')
        assert frame.bounding_box()['x'] > left+canvas['width']*.095
        frame.press('=')
        assert frame.bounding_box()['width'] < canvas['width']*.18
        adjusted = colors()
        frame.press('Home')
        assert colors() == initial
        button('recover').click()
        assert colors() == adjusted
        button('dropper').click()
        frame.press('ArrowRight')
        expected = p.inner_text('#picLoupe output')
        assert expected.startswith('#')
        frame.press('Enter')
        button('copy').click()
        assert p.evaluate('window.copied') == expected
        assert p.locator('#picResults .picPair').count() == 12
        p.locator('#picResults [data-pic=proof]').first.click()
        p.wait_for_selector('#picEvidence')
        assert p.locator('.picTone i').count() == 32 and p.locator('.picEdges i').count() == 12
        assert expected in p.inner_text('.picMatchPair')
        swatch = p.locator('.picCompare .picBand button').last
        swatch.focus()
        assert p.locator('.picCompare .picNear').count() == 2
        assert swatch.get_attribute('data-id').upper() in p.inner_text('.picMatchPair')
        p.locator('.picMatchPair button').last.click()
        assert p.evaluate('window.copied') == swatch.get_attribute('data-id')
        p.go_back()
        back_to_matches()
        assert not p.locator('#picEvidence').count()
        button('unpin').click()
        p.fill('#picQuery', secret)
        assert not keys() and p.locator('.picEmpty').is_visible()
        assert secret not in p.evaluate("JSON.stringify([history.state,location.href,localStorage])")
        button('reset').click()
        p.select_option('#picScope','guides')
        assert p.locator('#picResults progress').get_attribute('max') == str(GUIDE_COUNT)
        p.locator('#picResults .flowMore button').click()
        assert len(keys()) == 36
        p.locator('#picResults .flowTop input').check()
        p.locator('#picResults .flowEnd').scroll_into_view_if_needed()
        p.wait_for_selector('#picResults progress[value="60"]', state='attached')
        saved = keys()
        p.locator('#picResults .cover').nth(41).click()
        top = p.locator(panel).evaluate('d=>d.scrollTop')
        p.wait_for_selector('#modal[open] .guide')
        p.go_back()
        back_to_matches()
        assert keys() == saved and abs(p.locator(panel).evaluate('d=>d.scrollTop')-top)<4
        p.go_forward()
        p.wait_for_selector('#modal[open] .guide')
        p.keyboard.press('Escape')
        back_to_matches()
        p.locator('#picResults .flowTop input').uncheck()
        private()
        button('close').click()
        closed()
        assert p.url == origin and p.input_value('#libSearch') == 'paper' and p.evaluate('queue.map(g=>g.key)') == before
        # Public examples use their own pixels. Never return the source or its other record.
        p.goto(base+'index.html#picture/bouquet')
        ready()
        for i,d in enumerate(studies):
            if i:
                button('clear').click()
                assert not p.locator('.sourcePic').count()
                button('example',d['id']).click()
                ready()
            assert p.url.endswith('#picture/'+d['id']) and p.inner_text('#picCue') == d['regions'][0]['note']
            assert p.locator('.picCredit a').get_attribute('href') == works[d['key']]['url']
            assert p.locator('#picResults progress').get_attribute('max') == str(PICTURE_COUNT - 1)
            first = keys()
            button('area', '1').click()
            assert keys() != first
            assert p.evaluate("ks=>ks.map(k=>item(k).art?.work||k)", keys()).count(d['key']) == 0
            if i == 0:
                button('area', '0').click()
                shot('desktop')
                button('dropper').click()
                shot('sampler')
                p.keyboard.press('Escape')
                assert not p.locator('#picLoupe').is_visible() and frame.is_visible()
                p.select_option('#picScope','kind/Painting')
                assert p.locator('#picResults progress').get_attribute('max') == '82'
        p.set_viewport_size({'width':320,'height':785})
        button('jump').click()
        p.wait_for_selector('.picJump[data-direction=picture]')
        shot('mobile')
        p.locator('#picResults [data-pic=proof]').first.click()
        shot('proof')
        button('return').click()
        back_to_matches()
        button('jump').click()
        p.wait_for_selector('.picJump[data-direction=results]')
        p.go_back()
        closed()
        p.goto(base+'index.html#style/cma-152490')
        p.locator('#modal [data-act=picture]').click()
        ready()
        assert p.url.endswith('#picture/rain')
        button('close').click()
        closed()
        p.wait_for_selector('#modal[open] [data-act=picture]:focus')
        p.keyboard.press('Escape')
        for shell in ['wall','catalog']:
            p.goto(base+shell+'.html')
            p.locator('[data-act=picture]').first.click()
            choose(file)
            ready()
            p.locator('#picColors button').first.click()
            p.keyboard.press('Escape')
            closed()
        private()
        # Emulate file transfer with synthetic pixels. Cancel a pending decode.
        transfer = """async ([kind, visible])=>{
            const c=document.createElement('canvas')
            if (visible) c.getContext('2d').fillRect(0,0,c.width,c.height)
            const b=await new Promise(resolve=>c.toBlob(resolve))
            const d=new DataTransfer()
            d.items.add(new File([b],'test.png',{type:'image/png'}))
            const event=kind==='paste'?new ClipboardEvent(kind,{clipboardData:d,bubbles:true}):
              new DragEvent(kind,{dataTransfer:d,bubbles:true})
            document.body.dispatchEvent(event)
        }"""
        p.evaluate(transfer, ['drop', False])
        p.locator('#status').get_by_text('This picture is transparent. Choose another.').wait_for()
        assert not p.locator('.sourcePic').count()
        p.evaluate(transfer, ['paste', True])
        ready()
        assert colors() == ['#000000']
        p.evaluate("""()=>{
            const decode=window.createImageBitmap
            window.createImageBitmap=f=>new Promise(r=>window.finish=()=>decode(f).then(r))
        }""")
        p.evaluate(transfer, ['drop', True])
        p.wait_for_selector('#pictureSearch[aria-busy=true]')
        button('close').click()
        closed()
        p.evaluate('window.finish()')
        closed()
        private()
        print('Private reference, crop and pin, evidence, six public studies, Back, focus, filters and infinite scroll passed.')
    finally:
        browser.close()
