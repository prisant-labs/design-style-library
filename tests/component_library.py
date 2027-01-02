"""Working component comparisons, opened directly from disk without networking."""
from pathlib import Path
from urllib.parse import urlsplit
from html import unescape
from playwright.sync_api import expect, sync_playwright

HOME = Path(__file__).resolve().parents[1] / "interfaces/components"
URL = (HOME / "index.html").as_uri()


def fit(page):
    page.evaluate("document.fonts.ready")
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
        page.reload()
        expect(page.locator(".unit").first).to_have_attribute("id", key)
        expect(page.locator(".unit").first).to_be_focused()
        expect(total).to_have_text([start] * 2)
    page.goto(URL + "#%zz")
    expect(page.locator("#invalid")).to_be_visible()
    assert page.url.endswith("#pass")
    page.go_back()
    expect(page.locator(".unit").first).to_have_attribute("id", "mantine")
    page.go_forward()
    expect(page.locator(".unit").first).to_have_attribute("id", "radix-themes")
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


if __name__ == "__main__":
    notices = unescape((HOME / "notices.html").read_text("utf-8"))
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
                assert not errors, errors
                page.close()
                print(width, "offline pass, selector, switch, failed confirmation and navigation passed")
        finally:
            browser.close()
