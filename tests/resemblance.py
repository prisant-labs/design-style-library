"""Check actual list positions, no-palette scoring, keyboard and private inputs offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path("index.html").resolve().as_uri()
drift = url + "#drift/swiss-style//balance/guides"
secret = "test-private-resemblance-55"
pairs = [
    ("swiss-style", "bauhaus"), ("tubular-seating", "imari-porcelain"),
    ("tape", "split-flap"), ("synth", "map"),
    ("organic", "psychedelic-posters"), ("press", "neo"),
]
errors, requests = [], []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=True, viewport={"width": 1400, "height": 960},
                                reduced_motion="reduce")
        page.set_default_timeout(7500)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: requests.append(r.url))
        loc = page.locator
        key = page.keyboard.press
        js = page.evaluate

        def press(selector):
            loc(selector).first.focus()
            key("Enter")

        def fits():
            for width in (320, 390, 768, 851, 1024, 1400):
                page.set_viewport_size({"width": width, "height": 920})
                assert js("""[document.documentElement,...document.querySelectorAll(
                    'dialog[open],.lenses,#picModes,.cueStudy,.cueReading,.cuePositions'
                    )].every(el=>el.scrollWidth<=el.clientWidth+1)"""), (page.url, width)

        def shown():
            return loc("#picResults .cover").evaluate_all("xs=>xs.map(el=>el.dataset.id)")

        def private():
            assert secret not in js("JSON.stringify([location.href, history.state, localStorage, sessionStorage, document.title])")
            assert all(secret not in r and r.startswith("file:") for r in requests)
            assert not errors, errors

        def report(node):
            return [int(x.split()[0].replace(",", "")) for x in loc(node+" .cuePositions b").all_inner_texts()]

        page.goto(drift)
        loc(".dGrid").wait_for()

        # The score is the existing composition and texture terms alone. Getters
        # throw if the matcher so much as consults a palette in this mode.
        assert js("""()=>{
          const first=item('swiss-style'),pool=guides.filter(g=>g!==first)
          const scores=mode=>new Map(scoreImages(first,pool,mode).map(x=>[x.g,x.score]))
          const form=scores('form'),grain=scores('grain')
          const strip=g=>({key:g.key,metrics:measured(g),get palette(){throw Error('palette read')},
            get colors(){throw Error('color read')}})
          const absent={key:'unknown'}
          const broken={metrics:{...measured(first),angle:[NaN,0,0,0,0,0]}}
          const numeric=scoreImages(strip(first),[absent,broken,...pool.map(strip)],'mono')
          return numeric.length===pool.length&&numeric.every(({g,score})=>Math.abs(score-
            .48*(form.get(item(g.key))+grain.get(item(g.key))))<1e-9)&&
            !scoreImages(absent,pool,'mono').length&&!scoreImages(broken,pool,'mono').length
        }"""
        )
        assert js("visualDeck.every(g=>resemblance.readable(measured(g)))")
        initial = js("driftList().map(g=>g.key)")
        gray = js("driftList('mono').map(g=>g.key)")
        assert initial != gray and sorted(initial) == sorted(gray)
        assert "influence" in loc(".cueIntro").inner_text()
        fits()
        press("[data-act=driftWhy][data-id=bauhaus]")
        loc(".cueProof").wait_for()
        assert report(".cueProof") == [initial.index("bauhaus")+1, gray.index("bauhaus")+1]
        assert loc(".cueProof .picTone i").count() == 32
        assert loc(".cueProof .picEdges i").count() == 12
        assert loc(".cueProof .cueObservation").count() == 1
        loc(".cueProof .cueGray input").press("Space")
        assert js("getComputedStyle($('.cueProof .picExample')).filter") == "grayscale(1)"
        assert js("driftList().map(g=>g.key)") == initial
        fits()
        key("Escape")
        loc(".cueProof").wait_for(state="hidden")
        assert js("document.activeElement.dataset.act") == "driftWhy"

        # Each pair uses the visible order of Drift's style-guide pool.
        press(".cueExamples summary")
        loc(".cueStory figure").first.wait_for()
        loc(".cueSelect").focus()
        assert loc(".cueSelect option").count() == len(pairs)
        for i, pair in enumerate(pairs):
            if i:
                key("ArrowDown")
            names = js("ids=>ids.map(k=>item(k).name)", pair)
            assert loc(".cueStory figcaption").all_inner_texts() == names
            expected = js("""([a,b])=>['balance','mono'].map(mode=>
                scoreImages(item(a),guides.filter(g=>!sameImage(item(a),g)),mode)
                  .findIndex(r=>r.g.key===b)+1)""", pair)
            assert min(expected) > 0 and report(".cueStory") == expected
        assert loc(".cueStory p").inner_text()
        fits()
        press(".cueExamples summary")
        press("[data-act=lens][data-id=mono]")
        mono_link = page.url
        assert mono_link.endswith("/mono/guides") and js("document.activeElement.dataset.id") == "mono"
        assert js("queue.slice(1).map(g=>g.key)") == gray[:18]
        assert js("getComputedStyle($('.driftTile .art')).filter") == "grayscale(1)"
        assert js("item(driftList('balance')[0].key).name") in loc(".cueShift").inner_text()
        page.go_back()
        assert page.url == drift and js("queue.slice(1).map(g=>g.key)") == initial[:18]
        page.go_forward()
        assert page.url == mono_link and js("lens") == "mono"
        page.reload()
        loc("[data-act=lens][data-id=mono][aria-pressed=true]").wait_for()
        assert js("queue.slice(1).map(g=>g.key)") == gray[:18]
        loc("#driftSource").select_option("works")
        assert js("queue.slice(1).every(g=>g.image)") and js("lens") == "mono"
        page.goto(url + "#drift/unknown//invalid/missing")
        assert js("[driftFrom,lens,driftFilter]") == ["swan", "balance", "all"]
        page.goto(url + "#drift/swan/y2k/mono/all")
        assert loc(".crossing article").count() == 5 and js("new Set(queue.map(g=>g.key)).size===5")
        fits()

        # A real local file, with a synthetic name, stays in this tab.
        page.goto(url + "#picture")
        with page.expect_file_chooser() as chooser:
            loc(".dropImage").click()
        chooser.value.set_files({"name": secret+".webp", "mimeType": "image/webp",
                                 "buffer": Path("assets/objects/152490.webp").read_bytes()})
        loc("#picResults .cover").first.wait_for()
        assert page.url.endswith("#picture") and not js("window.FORMA_DETAILS")
        memory = js("JSON.stringify([localStorage,sessionStorage])")
        base = shown()
        press("[data-pic=proof]")
        assert report("#picEvidence")[0] == 1
        expected_place = report("#picEvidence")[1]
        page.go_back()
        loc("#picEvidence").wait_for(state="detached")
        press("[data-act=findLens][data-id=mono]")
        assert loc("#picShift").is_visible() and shown()
        while len(shown()) < expected_place:
            n = len(shown())
            press("#picResults .flowMore button")
            assert len(shown()) > n
        assert shown()[expected_place-1] == base[0]
        assert js("getComputedStyle($('#picResults .cover .art')).filter") == "grayscale(1)"
        fits()
        press(".picMatches .cueExamples summary")
        loc(".picMatches .cueStory figure").first.wait_for()
        fits()
        press(".picMatches .cueExamples summary")
        press("[data-pic=proof]")
        assert report("#picEvidence")[1] == 1 and loc("#picEvidence .cueGray input").is_checked()
        assert "influence" in loc("#picEvidence").inner_text()
        loc("#picEvidence .cueGray input").press("Space")
        assert js("getComputedStyle($('#picEvidence .picExample')).filter") == "none"
        fits()
        page.go_back()
        loc("#picEvidence").wait_for(state="detached")
        page.go_forward()
        loc("#picEvidence").wait_for()
        page.go_back()
        loc("#picEvidence").wait_for(state="detached")
        press("#picColors button")
        assert loc("#picResults .picPair").count() > 0
        press("[data-act=findLens][data-id=mono]")
        assert not loc("#picPinned button").count() and not loc("#picResults .picPair").count()
        loc("#picQuery").fill(secret)
        assert loc(".picEmpty").is_visible() and not shown() and not loc("#picShift").is_visible()
        private()
        press("[data-pic=reset]")
        assert shown() and loc("#picQuery").input_value() == ""
        key("Escape")
        loc("#pictureSearch").wait_for(state="detached")
        assert not loc(".sourcePic,#picEvidence").count()
        assert js("JSON.stringify([localStorage,sessionStorage])") == memory
        private()

        # A single flat field supplies color but no discernible structure.
        js("""async name=>{
          const c=document.createElement('canvas'),ctx=c.getContext('2d')
          c.width=c.height=108;ctx.fillStyle='#337755';ctx.fillRect(0,0,108,108)
          const file=new File([await new Promise(resolve=>c.toBlob(resolve))],name+'.png',{type:'image/png'})
          const data=new DataTransfer();data.items.add(file)
          document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true}))
        }""", secret)
        loc("#picResults .cover").first.wait_for()
        press("[data-act=findLens][data-id=mono]")
        assert not shown() and "No measurable edges" in loc(".picEmpty").inner_text()
        press("[data-pic=allCues]")
        assert shown() and js("document.activeElement.dataset.id") == "balance"
        press("[data-pic=proof]")
        assert "Unavailable" in loc("#picEvidence .cuePositions").inner_text()
        key("Escape")
        loc("#picEvidence").wait_for(state="detached")
        key("Escape")
        loc("#pictureSearch").wait_for(state="detached")
        private()
        print("Ignore color, six live guide pairs, positions, keyboard, history, empty frames and privacy passed.")
    finally:
        browser.close()
