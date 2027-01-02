"""Working component comparisons, opened directly from disk without networking."""
from pathlib import Path
from urllib.parse import urlsplit
from html import unescape
from playwright.sync_api import expect, sync_playwright

HOME = Path(__file__).resolve().parents[1] / "interfaces/components"
URL = (HOME / "index.html").as_uri()


def fit(page):
    page.evaluate("document.fonts.ready")
    page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for selector in (".unit", ".rt-SegmentedControlItem", ".mantine-SegmentedControl-label",
                     ".amount", ".unit button", ".actions button"):
        assert page.locator(selector).evaluate_all(
            "nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)"), selector


def route(page, key):
    page.locator(f'.picker a[href="#{key}"]').press("Enter")
    expect(page.locator(".picker [aria-current]")).to_have_attribute("href", "#" + key)
    fit(page)


def check_pass(page):
    r = page.get_by_role("region", name="Radix Themes")
    m = page.get_by_role("region", name="Mantine")
    total = page.locator(".amount")
    start = "Friday · Day pass · $48"
    sunday = "Sunday · Pass + shuttle · $68"
    sold_out = "Saturday is sold out. Try Sunday."
    expect(total).to_have_text([start] * 2)
    fit(page)
    for panel in (r, m):
        expect(panel.get_by_role("radiogroup", name="Festival day")).to_be_visible()
        expect(panel.get_by_role("radio", name="Friday")).to_be_checked()
        expect(panel.get_by_role("switch", name="Add shuttle (+$12)")).not_to_be_checked()
    r.get_by_role("radio", name="Friday").press("ArrowRight")
    expect(r.get_by_role("radio", name="Saturday")).to_be_focused()
    expect(total).to_have_text([start] * 2)
    page.keyboard.press("Space")
    expect(total).to_have_text([sold_out] * 2)
    for panel in (r, m):
        expect(panel.get_by_role("switch")).to_be_disabled()
    m.get_by_role("button", name="Show Sunday").press("Enter")
    expect(m.get_by_role("button", name="Review pass")).to_be_focused()
    r.get_by_role("switch").press("Space")
    expect(total).to_have_text([sunday] * 2)
    m.get_by_role("radio", name="Sunday").press("ArrowLeft")
    expect(total).to_have_text([sold_out] * 2)
    m.get_by_role("radio", name="Saturday").press("ArrowRight")
    expect(total).to_have_text([sunday] * 2)
    old = [b.evaluate("b=>getComputedStyle(b).backgroundColor") for b in page.locator("[data-next]").all()]
    page.locator("#tint").press("Space")
    expect(page.locator("#tint")).to_have_attribute("aria-pressed", "true")
    page.wait_for_function(
        "colors=>[...document.querySelectorAll('[data-next]')].every((b,i)=>getComputedStyle(b).backgroundColor!==colors[i])",
        arg=old)
    m.get_by_role("button", name="Review pass").press("Enter")
    expect(m.get_by_role("button", name="Confirm sample pass")).to_be_focused()
    expect(page.get_by_role("switch")).to_have_count(0)
    fit(page)
    for a, b in [(r, m), (m, r)]:
        a.get_by_role("button", name="Confirm sample pass").press("Enter")
        expect(a.get_by_role("button", name="Retry confirmation")).to_be_focused()
        expect(page.get_by_role("heading", name="Confirmation failed")).to_have_count(2)
        expect(total).to_have_text([sunday] * 2)
        fit(page)
        b.get_by_role("button", name="Edit choices").press("Enter")
        expect(b.get_by_role("button", name="Review pass")).to_be_focused()
        expect(b.get_by_role("switch")).to_be_checked()
        b.get_by_role("button", name="Review pass").press("Enter")
    r.get_by_role("button", name="Confirm sample pass").press("Space")
    m.get_by_role("button", name="Retry confirmation").press("Enter")
    expect(m.get_by_role("button", name="Start again")).to_be_focused()
    expect(page.get_by_role("heading", name="Sample pass ready")).to_have_count(2)
    expect(total).to_have_text([sunday] * 2)
    m.get_by_role("button", name="Start again").press("Enter")
    expect(m.get_by_role("button", name="Review pass")).to_be_focused()
    expect(total).to_have_text([start] * 2)
    expect(page.locator("#tint")).to_have_attribute("aria-pressed", "false")
    route(page, "day")
    expect(page.get_by_role("switch")).to_have_count(0)
    m.get_by_role("radio", name="Friday").press("ArrowRight")
    expect(total).to_have_text([sold_out] * 2)
    route(page, "shuttle")
    expect(page.get_by_role("radio")).to_have_count(0)
    m.get_by_role("switch").press("Space")
    expect(total).to_have_text(["Friday · Pass + shuttle · $60"] * 2)
    page.get_by_role("button", name="Sold out").click()
    for panel in (r, m):
        expect(panel.get_by_role("switch")).to_be_checked()
        expect(panel.get_by_role("switch")).to_be_disabled()
    page.get_by_role("button", name="Show Sunday").click()
    expect(total).to_have_text([sunday] * 2)
    page.locator("#reset").press("Enter")
    expect(total).to_have_text([start] * 2)
    route(page, "confirmation")
    r.get_by_role("button", name="Confirm sample pass").press("Enter")
    expect(r.get_by_role("button", name="Retry confirmation")).to_be_focused()
    page.reload()
    expect(total).to_have_text([sunday] * 2)
    expect(r.get_by_role("button", name="Confirm sample pass")).to_be_visible()
    page.go_back()
    expect(page.locator(".picker [aria-current]")).to_have_attribute("href", "#shuttle")
    page.go_forward()
    expect(page.locator(".picker [aria-current]")).to_have_attribute("href", "#confirmation")
    for key in ["radix-themes", "mantine"]:
        page.goto(URL + "#" + key)
        expect(page.locator(".unit").first).to_have_attribute("id", key)
        fit(page)
        page.reload()
        expect(page.locator(".unit").first).to_have_attribute("id", key)
        expect(page.locator(".unit").first).to_be_focused()
        expect(total).to_have_text([start] * 2)
        fit(page)
    page.goto(URL + "#%zz")
    expect(page.locator("#invalid")).to_be_visible()
    assert page.url.endswith("#pass")
    page.go_back()
    expect(page.locator(".unit").first).to_have_attribute("id", "mantine")
    page.go_forward()
    expect(page.locator(".unit").first).to_have_attribute("id", "radix-themes")
    fit(page)
    route(page, "day")
    expect(page.locator("#invalid")).to_be_hidden()
    route(page, "pass")
    page.locator(".skip").press("Enter")
    expect(page.locator("#controls")).to_be_focused()
    page.locator("details summary").press("Space")
    expect(page.locator("details p").first).to_be_visible()
    for tag in page.locator("a[href]").all():
        ref = urlsplit(tag.get_attribute("href"))
        if ref.scheme:
            assert ref.scheme == "https"
        elif ref.path:
            assert (HOME / ref.path).is_file(), ref.path
    assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
    page.get_by_role("link", name="← Interfaces").press("Enter")
    page.wait_for_url("**/interfaces/index.html#radix-themes")
    page.locator("#radix-themes").wait_for()
    assert page.url.endswith("interfaces/index.html#radix-themes")
    page.locator("#mantine").press("Enter")
    page.wait_for_url("**/components/index.html#mantine")
    expect(page.locator(".unit").first).to_have_attribute("id", "mantine")
    page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
    page.go_back()
    expect(page.locator("#mantine")).to_be_visible()


def check_bulk(page):
    url = (HOME / "table.html").as_uri()
    page.goto(url)
    carbon = page.get_by_role("region", name="IBM Carbon")
    cloud = page.get_by_role("region", name="AWS Cloudscape")
    def button(panel, name):
        return panel.get_by_role("button", name=name, exact=True)
    def check(panel, name):
        return panel.get_by_role("checkbox", name=name, exact=True)
    def count(n):
        expect(page.locator(".batch strong")).to_have_text([f"{n} selected"]*2)
    count(2)
    fit(page)
    for p in (carbon, cloud):
        expect(check(p, "River survey appendix")).to_be_disabled()
        expect(check(p, "Select visible")).to_have_js_property("indeterminate", True)
    button(cloud, "My work").press("Enter")
    expect(page.locator(".hidden-list")).to_have_text(["Hidden by filter (1) · Hill survey"]*2)
    check(carbon, "Select visible").press("Space")
    count(3)
    check(cloud, "Select visible").press("Space")
    count(1)
    button(carbon, "All reports").click()
    for p in (carbon, cloud):
        expect(check(p, "Hill survey")).to_be_checked()
    for p, direction in [(cloud,"ascending"),(carbon,"descending"),(cloud,"none")]:
        button(p, "Sort by due date").press("Space")
        expect(page.locator("[aria-sort]").first).to_have_attribute("aria-sort",direction)
        for panel in (carbon, cloud):
            cells = panel.locator("tbody td:first-child").all_inner_texts()
            assert "Hill survey" in cells[2 if direction == "descending" else 1], cells
            assert ("South marsh" if direction == "descending" else "River survey") in cells[0]
    route(page,"selection")
    count(0)
    expect(button(carbon, "Add to collection")).to_be_disabled()
    check(cloud,"Select visible").press("Space")
    count(4)
    expect(check(carbon,"River survey appendix")).not_to_be_checked()
    button(carbon,"Clear").click()
    count(0)
    check(carbon,"Dune survey").press("Space")
    expect(check(cloud,"Dune survey")).to_be_checked()
    route(page,"hidden")
    expect(page.locator(".hidden-list")).to_have_text(["Hidden by filter (1) · River survey"]*2)
    field = cloud.get_by_role("textbox", name="Filter by title")
    field.fill("missing")
    expect(page.locator(".empty")).to_have_count(2)
    expect(check(carbon,"Select visible")).to_be_disabled()
    count(2)
    button(carbon,"Show all rows").press("Enter")
    expect(field).to_have_value("")
    carbon.get_by_role("textbox", name="Filter by title").fill("Hill")
    button(cloud,"Add to collection").press("Enter")
    draft = cloud.get_by_role("textbox", name="Collection name")
    expect(draft).to_be_focused()
    expect(page.locator(".edit p").first).to_have_text("2 selected · River survey, Hill survey")
    expect(page.locator(".hidden-list")).to_have_count(2)
    draft.fill("   ")
    button(cloud,"Save collection").press("Enter")
    expect(draft).to_be_focused()
    expect(page.locator(".feedback")).to_have_text(["Enter a collection name."]*2)
    draft.fill("Marsh review")
    button(carbon,"Save collection").press("Enter")
    expect(button(carbon,"Retry save")).to_be_focused()
    expect(draft).to_have_value("Marsh review")
    fit(page)
    button(cloud,"Edit selection").click()
    expect(button(cloud,"Add to collection")).to_be_focused()
    expect(field).to_have_value("Hill")
    button(carbon,"Add to collection").press("Enter")
    expect(draft).to_have_value("Marsh review")
    button(cloud,"Save collection").click()
    button(carbon,"Retry save").press("Enter")
    expect(button(carbon,"Undo save")).to_be_focused()
    expect(page.locator(".saved")).to_have_text(["Marsh review"]*2)
    assert "Marsh" not in page.url
    button(cloud,"Undo save").press("Enter")
    expect(draft).to_be_focused()
    expect(draft).to_have_value("Marsh review")
    page.reload()
    expect(field).to_have_value("Hill")
    assert "Marsh review" not in page.locator("body").inner_text()
    route(page,"retry")
    expect(draft).to_have_value("Field notes")
    button(cloud,"Retry save").press("Enter")
    expect(page.locator(".saved")).to_have_text(["Field notes"]*2)
    button(cloud,"Start again").click()
    expect(field).to_be_focused()
    route(page,"transfer")
    check(carbon,"Dock radio").press("Space")
    check(cloud,"Trail radio").press("Space")
    button(carbon,"My work").press("Enter")
    check(cloud,"Select visible").press("Space")
    count(3)
    button(cloud,"Add to collection").click()
    expect(page.locator(".edit p").first).to_have_text("3 selected · Dock radio, Trail radio, Tide gauge")
    page.locator("#reset").press("Enter")
    count(0)
    page.go_back()
    expect(draft).to_have_value("Field notes")
    page.go_forward()
    count(0)
    for key in ["carbon","cloudscape"]:
        page.goto(url + "#" + key)
        page.reload()
        expect(page.locator(".unit").first).to_have_attribute("id",key)
        expect(page.locator(".unit").first).to_be_focused()
    page.goto(url + "#toString")
    expect(page.locator("#invalid")).to_be_visible()
    assert page.url.endswith("#table")
    count(2)
    page.locator('.more-pairs a[href="index.html#pass"]').press("Enter")
    expect(page.locator(".amount")).to_have_count(2)
    page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
    page.locator('.more-pairs a[href="table.html#table"]').press("Enter")
    count(2)


def check_search(page):
    url = (HOME / "search.html").as_uri()
    page.goto(url)
    panels = [page.locator("#react-aria"), page.locator("#headless-ui")]
    choices = page.locator(".selection")
    expect(choices).to_have_text(["No stop selected"] * 2)
    fit(page)
    for panel in panels:
        field = panel.get_by_role("combobox", name="Pickup stop")
        field.fill("harbor")
        expect(page.get_by_role("option")).to_have_count(3)
        expect(field).to_have_attribute("aria-expanded", "true")
        if panel is panels[0]:
            assert not field.get_attribute("aria-activedescendant")
        else:
            page.wait_for_function("()=>document.activeElement.getAttribute('aria-activedescendant')")
        field.press("ArrowDown")
        page.wait_for_function("()=>document.activeElement.getAttribute('aria-activedescendant')")
        active = page.evaluate("document.getElementById(document.activeElement.getAttribute('aria-activedescendant')).innerText")
        field.press("Enter")
        expect(field).to_have_attribute("aria-expanded", "false")
        pick = choices.first.inner_text()
        assert pick.startswith("Harbor Market" if panel is panels[0] else "Harbor Station"), pick
        assert pick.split(" · ")[0] in active, (pick, active)
        expect(choices).to_have_text([pick] * 2)
        selected = field.input_value()
        assert selected in pick and selected
        field.fill("fog")
        expect(page.locator(".no-match")).to_be_visible()
        expect(choices).to_have_text([pick] * 2)
        field.press("Escape")
        expect(field).to_be_focused()
        expect(field).to_have_value(selected)
        expect(choices).to_have_text([pick] * 2)
        panel.get_by_role("button", name="Review pickup").press("Enter")
        expect(panel.get_by_role("button", name="Edit stop")).to_be_focused()
        expect(page.locator(".reviewed")).to_have_count(2)
        panel.get_by_role("button", name="Edit stop").press("Enter")
        expect(field).to_be_focused()
        expect(field).to_have_value(selected)
        panel.get_by_role("button", name="Clear choice").press("Enter")
        expect(field).to_be_focused()
        expect(field).to_have_value("")
        expect(choices).to_have_text(["No stop selected"] * 2)
    route(page, "empty")
    expect(page.locator(".late")).to_have_count(2)
    for panel in panels:
        field = panel.get_by_role("combobox")
        field.fill("harbor")
        expect(page.locator(".no-match")).to_contain_text("Show all stops")
        field.press("Escape")
        expect(field).to_be_focused()
    panels[0].get_by_role("button", name="Show all stops").click()
    field = panels[0].get_by_role("combobox")
    expect(field).to_be_focused()
    field.fill("Lake")
    page.get_by_role("option").first.click()
    expect(choices).to_have_text(["Lake Road · 3:50 PM"] * 2)
    route(page, "chosen")
    page.reload()
    expect(choices).to_have_text(["Harbor Station · 3:40 PM"] * 2)
    route(page, "return")
    expect(page.locator(".reviewed")).to_have_count(2)
    page.go_back()
    expect(field).to_have_value("Harbor Station")
    page.go_forward()
    expect(page.locator(".reviewed")).to_have_count(2)
    for key in ["headless-ui", "react-aria"]:
        page.goto(url + "#" + key)
        expect(page.locator(".unit").first).to_have_attribute("id", key)
        expect(page.locator(".unit").first).to_be_focused()
    page.goto(url + "#missing")
    expect(page.locator("#invalid")).to_be_visible()
    assert page.url.endswith("#search")


if __name__ == "__main__":
    notices = unescape((HOME / "notices.html").read_text("utf-8"))
    for dep in ["react-aria-components 1.23.0", "@headlessui/react 2.2.10"]:
        assert dep in notices, dep
    for dep in ["@carbon/react 1.123.0", "@cloudscape-design/components 3.0.1443", "Apache License"]:
        assert dep in notices, dep
    for dep in ["@radix-ui/themes 3.3.0", "@mantine/core 9.9.3", "react-dom 19.3.1", "Permission is hereby granted"]:
        assert dep in notices, dep
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            for width in (1280, 768, 390, 320):
                page = browser.new_page(offline=True, viewport={"width":width, "height":880})
                page.set_default_timeout(4500)
                errors = []
                page.on("pageerror", lambda err: errors.append(str(err)))
                page.on("requestfailed", lambda req: errors.append((req.failure, req.url)))
                page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
                page.goto(URL)
                check_pass(page)
                check_bulk(page)
                if width in (1280, 320):
                    check_search(page)
                    print(width, "search and recovery passed")
                assert not errors, errors
                page.close()
                print(width, "offline festival pass, bulk selection, recovery, transfer and navigation passed")
        finally:
            browser.close()
