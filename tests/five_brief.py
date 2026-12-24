"""Offline keyboard, privacy and shortlist regression for Find five."""
from pathlib import Path
from playwright.sync_api import sync_playwright

directory = Path("directory.html").resolve().as_uri()
start = directory + "#view?set=guides&five=1"
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=True, viewport={"width": 1440, "height": 1000})
        page.set_default_timeout(7000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
        find = page.locator
        key = page.keyboard.press
        js = page.evaluate

        def ids():
            return js("queue.map(g=>g.key)")

        def press(selector, index=0):
            node = find(selector).nth(index)
            node.focus()
            key("Enter")

        def colors():
            return js("""[...document.querySelectorAll('.fiveSketch')].map(el =>
                ['--fp','--fi','--fa','--fs'].map(k=>el.style.getPropertyValue(k)).join('/'))""")

        def check_excerpt(title):
            assert find(".fiveSketch").count() == len(ids())
            assert find(".fiveWords strong").all_text_contents() == [title] * len(ids())
            assert len(set(find(".fiveSketch").all_text_contents())) == 1

        def fits():
            assert js("document.documentElement.scrollWidth<=innerWidth")
            assert js("""[...document.querySelectorAll('.fiveList .listing,#fiveTrial')].every(
                el => el.scrollWidth<=el.clientWidth+1)""")

        # The first pick is a tie across the entire eligible pool.
        page.goto(start + "&sort=name")
        find(".fiveList").wait_for()
        assert ids()[0] == js("[...guides].sort((a,b)=>a.name.localeCompare(b.name))[0].key")
        picks = ids()
        press("[data-lib=brief]")
        assert ids() == picks
        page.reload()
        find(".fiveList").wait_for()
        assert ids() == picks and not find("#fiveTrial").count()

        # An untrusted link must never opt into the private preview or a lock.
        page.goto(start + "&palette=missing&fiveCopy=Your+content")
        find(".fiveList").wait_for()
        assert "fiveCopy" not in page.url and "palette=" not in page.url
        assert find(".fiveList .lOpen img").count() == 5
        picks = ids()
        url = page.url
        state = js("JSON.stringify([S,history.state,library.position(),library.toolLinks()])")
        press("[data-lib=brief]")
        assert js("document.activeElement.id") == "fiveCopy"
        check_excerpt("Hidden Flora")
        native = colors()
        assert len(set(native)) > 1
        keys = js("queue.map(g=>g.layout)")
        key("ArrowDown")
        check_excerpt("Low Frequency")
        key("Tab")
        assert js("document.activeElement.id") == "fivePalette"
        key("ArrowDown")
        assert colors() == [native[0]] * 5 and "Locked to" in find("#fiveStatus").inner_text()
        key("ArrowDown")
        assert colors() == [native[1]] * 5 and find("#fivePalette").input_value() == picks[1]
        key("Home")
        assert colors() == native and "own colors" in find("#fiveStatus").inner_text()
        key("ArrowDown")
        key("Tab")
        key("Enter")
        assert find("#fiveText").is_visible() and find("#fiveText li").count() == 3
        key("Enter")
        assert ids() == picks and page.url == url and keys == js("queue.map(g=>g.layout)")
        assert js("JSON.stringify([S,history.state,library.position(),library.toolLinks()])") == state
        for width in (320, 390, 610, 738, 820, 1024, 1200, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            fits()

        # The original three slots are shared. A fourth choice cannot evict one.
        for n in range(4):
            press("[data-lib=finalist]", n)
            assert js("document.activeElement.dataset.value") == picks[n]
        assert js("S.compare") == picks[:3]
        press("[data-lib=finalist]", 1)
        assert js("S.compare") == [picks[0], picks[2]]
        press("[data-lib=finalist]", 3)
        selected = [picks[0], picks[2], picks[3]]
        assert find(".fiveReturn a").get_attribute("href") == "#compare"
        press("[data-lib=toBrief]")
        assert js("document.activeElement.id") == "fiveCopy"
        press(".fiveHandoff a")
        find(".comparison").wait_for()
        assert page.url == directory + "#compare"
        assert js("$$('.comparison [data-proof]').map(b=>b.dataset.proof)") == selected
        assert find(".comparison .proofTitle").all_text_contents() == ["Hidden Flora"] * 3
        assert js("$$('.comparison .proof').every((b,i)=>b.style.getPropertyValue('--paper')===tokens(getMix(S.compare[i])).paper)")
        page.go_back()
        find("#fiveTrial").wait_for()
        assert ids() == picks and colors() == [native[0]] * 5
        check_excerpt("Low Frequency")
        page.go_forward()
        find(".comparison").wait_for()
        page.go_back()
        find("#fiveTrial").wait_for()
        press(".isBrief .lOpen")
        page.wait_for_function("modal.open")
        page.go_back()
        page.wait_for_function("!modal.open")
        assert js("document.activeElement.matches('.isBrief .lOpen')")
        press("[data-lib=swap]")
        assert picks[0] not in ids() and colors() == [native[0]] * 5
        press("[data-lib=keep]")
        kept = ids()[0]
        press("[data-lib=again]")
        after = ids()
        assert after[0] == kept and colors() == [native[0]] * 5
        press("[data-lib=brief]")
        assert js("document.activeElement.dataset.lib") == "brief"
        assert ids() == after and find(".fiveList .lOpen img").count() == 5
        assert js("S.compare") == selected and find("[data-lib=keep][aria-pressed=true]").count() == 1
        press("[data-lib=brief]")
        assert find("#fivePalette").input_value() == ""
        check_excerpt("Hidden Flora")

        # A true visual tie should be explained with no extra picks.
        pair = js("""guides.flatMap((g,i)=>guides.slice(i+1)
            .filter(h=>g.layout===h.layout && g.font===h.font && fontName(g)===fontName(h) &&
             tokens(getMix(g.key)).reading===tokens(getMix(h.key)).reading)
            .map(h=>[g.key,h.key]))[0]""")
        page.goto(start + "&picks=" + ",".join(pair))
        press("[data-lib=brief]")
        key("Tab")
        key("ArrowDown")
        assert ids()[:2] == pair and "Some sketches match" in find("#fiveStatus").inner_text()

        # One and zero stay honest. Existing broadening and Undo still apply.
        page.goto(start + "&q=risograph")
        find("[data-lib=brief]").wait_for()
        press("[data-lib=brief]")
        assert len(ids()) == 1 and not find("[data-lib=swap]").count()
        check_excerpt("Hidden Flora")
        page.goto(start + "&q=risograph&Density=Airy")
        assert not ids() and not find("[data-lib=brief]").count()
        press("[data-lib=relax]")
        press("[data-lib=brief]")
        assert "riso" in ids()
        press("[data-lib=undoRelax]")
        assert not ids() and not find("#fiveTrial").count()
        for source in ("all", "works"):
            page.goto(directory + "#view?set=" + source + "&five=1")
            assert not find("[data-lib=brief]").count() and len(ids()) == 5

        # Use the existing editor. None of this fixture goes into public links.
        page.goto(directory + "#compare")
        press("[data-act=edit]")
        title = "Local " + "x" * 140 + " <b>private</b>"
        fields = {"title": title, "subtitle": "長いタイトル & more",
                  "list": "Amber | OMIT_CAPTION | OMIT_DETAIL\nأخضر\nThird\nOMIT_FOURTH",
                  "brief": "OMIT_NOTES"}
        for name, text in fields.items():
            find("#edit [name=" + name + "]").fill(text)
        press("#edit button")
        assert js("S.case") == "Your content"
        page.goto(start)
        press("[data-lib=saveFive]")
        page.goto(start + "&saved=1")
        assert "picks=" not in page.url and "held=" not in page.url
        before = js("JSON.stringify([S,history.state,library.position(),library.toolLinks()])")
        url = page.url
        press("[data-lib=brief]")
        assert "private</b>" not in find("#libList").text_content()
        key("End")
        check_excerpt(title)
        key("Tab")
        key("ArrowDown")
        key("Tab")
        key("Enter")
        assert find("#fiveText strong").text_content() == title
        assert not find("#fiveText b").count() and "OMIT_" not in find("#libList").text_content()
        assert find("#fiveText li").all_text_contents() == ["Amber", "أخضر", "Third"]
        for width in (320, 390, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            fits()
        assert js("JSON.stringify([S,history.state,library.position(),library.toolLinks()])") == before
        assert page.url == url
        press("#libTools [data-lib=savedViews]")
        find("#libSave input").fill("Local shortlist")
        press("#libSave button")
        assert js("S.searches[0].params") == url.split("#view?")[1]
        page.reload()
        find(".fiveList").wait_for()
        assert not find("#fiveTrial").count()
        js("S.custom.list=''")
        press("[data-lib=brief]")
        key("End")
        assert not find(".fiveRows>span").count() and "No entries" in find("#fiveText").text_content()
        assert not errors, errors
        print("Find five shared brief, locks, Compare, navigation, reset, short lists and privacy passed.")
    finally:
        browser.close()
