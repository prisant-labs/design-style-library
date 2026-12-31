"""Check the offline overview against the catalog and actual Tools destinations."""
from collections import Counter
import json
from pathlib import Path
from urllib.parse import parse_qs

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = root.as_uri() + "/"


def records(name):
    return json.loads((root / "catalog" / (name + ".json")).read_text("utf-8"))


def tool_links(page, selector):
    rows = page.locator(selector).evaluate_all(
        "els => els.map(e => [e.dataset.tool, e.getAttribute('href')])")
    assert rows and len(rows) == len(dict(rows))
    return dict(rows)


def check_groups(page, selector, field, category, counts):
    links = page.locator(selector).evaluate_all(
        "els => els.map(a => [a.getAttribute('href'), a.querySelector('b').textContent])")
    assert len(links) == len(counts)
    seen = {}
    for href, count in links:
        prefix, query = href.split("?")
        assert prefix == "directory.html#view"
        params = parse_qs(query)
        name, = params[field]
        assert params == {"set": [category], field: [name]}
        seen[name] = int(count)
    assert seen == counts, (seen, counts)


def check_page(browser, tools):
    page = browser.new_page(offline=True, java_script_enabled=False)
    unexpected = []
    page.on("request", lambda req: unexpected.append(req.url) if not req.url.startswith(base) else None)
    page.on("requestfailed", lambda req: unexpected.append(req.url))
    for name in ("index", "directory", "catalog", "wall", "tour", "browse"):
        page.goto(base + name + ".html")
        link = page.locator('footer a[href="overview.html"]')
        assert link.count() == 1 and link.is_visible(), name
    link.press("Enter")
    page.wait_for_url(base + "overview.html")
    assert page.locator("script").count() == 0
    assert page.locator("h1").count() == 1
    guides, works, sets = records("guides"), records("objects"), records("examples")
    assert set(sets) == {g["key"] for g in guides}
    assert all(len(group["examples"]) == 5 for group in sets.values())
    counts = [len(guides), sum(len(g["examples"]) for g in sets.values()), len(works), len(tools)]
    assert page.locator(".totals strong").all_text_contents() == [f"{n:,}" for n in counts]
    assert page.locator(".terms strong").text_content() == f"{len(records('lexicon')):,}"
    check_groups(page, "[data-family]", "Family", "guides", Counter(g["family"] for g in guides))
    check_groups(page, ".kinds a", "Kind", "works", Counter(w["family"] for w in works))
    assert tool_links(page, "[data-tool]") == tools
    disciplines = records("disciplines")
    illustrated = {row["key"] for rows in disciplines.values() for row in rows}
    assert f"{len(illustrated)} guides with an illustrated application" in page.locator(".intro").filter(has=page.locator("#projects-title")).inner_text()
    for name, rows in disciplines.items():
        a = page.locator(".projects .jump", has_text=f"{len(rows)} in {name}")
        assert parse_qs(a.get_attribute("href").split("?")[1]) == {"set": ["guides"], "Discipline": [name]}
    links = page.locator("a").evaluate_all("els=>els.map(a=>a.getAttribute('href'))")
    for href in links:
        if href.startswith("#"):
            assert page.locator(href).count() == 1, href
        elif not href.startswith("https://"):
            assert (root / href.split("#")[0]).is_file(), href
    for disclosure in page.locator("summary").all():
        disclosure.press("Enter")
        assert disclosure.evaluate("s=>s.parentNode.open")
    page.evaluate("""async () => {
        await document.fonts.ready
        await Promise.all(Array.from(document.images, i => { i.loading = 'eager'; return i.decode() }))
    }""")
    for width in (320, 390, 768, 1440):
        page.set_viewport_size({"width": width, "height": 860})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert page.locator("a").evaluate_all(
            "els=>els.every(a=>a.getAttribute('aria-label') || a.textContent.trim())")
    assert not unexpected, unexpected


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        app = browser.new_page(offline=True)
        app.goto(base + "index.html#tools")
        app.wait_for_selector(".tkGo")
        targets = tool_links(app, ".tkGo")
        assert targets["picture"] is None
        targets["picture"] = "#tools"
        check_page(browser, {k: "index.html" + v if v.startswith("#") else v for k, v in targets.items()})
    finally:
        browser.close()
print("Overview matches the catalog, offline pictures, tool destinations and footer links.")
