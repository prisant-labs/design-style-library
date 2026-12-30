"""The public guide and downloaded copy both work without a server."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
guide = root / "style-guide"
title = "Interface guide & starter kit"


def visit(page, folder, name):
    page.goto(folder.as_uri() + "/" + name)
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name


def destinations(page, folder):
    """A valid link must also present the example it names."""
    targets = {
        "navigation": "#routes a",
        "actions": '[data-command="save-0"]',
        "search": "#search",
        "filters": '[data-command="filter-Line"]',
        "card": "article.ds-card",
        "profile": 'figure img[src="art/palm.svg"]',
        "dialog": '[data-command^="trial-"]',
        "collection": '[data-view="saved"] .ds-empty',
        "compare": "#swap-0",
        "ingredient": "#layout",
        "export": '[data-command="download"]',
        "host": "iframe.study:visible",
    }
    links = page.locator(".spec .example-link").evaluate_all(
        "els => els.map(a => [a.closest('section.spec').id, a.getAttribute('href')])")
    assert len(links) == len(targets) and set(dict(links)) == set(targets)
    for key, destination in links:
        visit(page, folder, destination)
        assert page.url.endswith(destination) and page.locator(targets[key]).first.is_visible(), key
        if key == "host":
            # A visible frame can still be loading its script. Exercise both
            # studies before leaving the screen, including the hidden phone view.
            studies = [page.frame_locator(f"#study{i} iframe") for i in (0, 1)]
            page.locator('[data-command="none"]').press("Enter")
            for study in studies:
                expect(study.locator("#total")).to_have_text("0 walks selected")
            studies[0].locator("input").nth(1).press("Space")
            expect(studies[1].locator("input").nth(1)).to_be_checked()
            for study in studies:
                expect(study.locator("#total")).to_have_text("1 walk selected")
            expect(page.locator("#count")).to_contain_text("1 of 3 selected")


def examples(page, folder):
    visit(page, folder, "index.html")
    if folder != guide:
        assert page.locator('a[href^="../"], a[href="starter.zip"]').count() == 0
        assert page.locator('.opening a[href="blank.html"]').count() == 1
    assert page.title() == title + " · Design Style Library"
    assert page.locator("h1").inner_text() == title
    assert page.locator("#library .variant").count() == 2
    assert page.locator(".opening .ds-btn").count() == 2
    assert page.locator(".contents a").count() == 3
    assert page.locator("#code-setup").text_content() == (folder / "blank.html").read_text("utf-8").strip()
    assert page.locator("#screens a").count() == 6
    tokens = json.loads((folder / "kit/tokens.json").read_text("utf-8"))
    for group, entries in tokens.items():
        for key, value in entries.items():
            var = f"--ds-{group}-{key}"
            actual = page.evaluate("k => getComputedStyle(document.body).getPropertyValue(k).trim()", var)
            assert actual == value, (var, actual, value)
    page.locator('#patterns a[href="components.html#dialog"]').press("Enter")
    page.wait_for_url("**/components.html#dialog")
    assert page.locator("section.spec pre").count() == 14
    assert page.locator("section.spec .dependencies").count() == 14
    required = page.locator("#host .dependencies code").all_text_contents()
    assert {"study-0.html", "study-1.html", "study.js"} <= set(required)
    for ref in page.locator(".dependencies code").all_text_contents():
        assert (folder / ref.split("#")[0]).is_file(), ref
    if folder != guide:
        assert page.locator('a[href^="../"], a[href="starter.zip"]').count() == 0
    trigger = page.locator("#dialog [data-ds-open]")
    trigger.press("Enter")
    page.locator("dialog[open]").wait_for()
    page.keyboard.press("Escape")
    page.wait_for_function('document.activeElement.matches("#dialog [data-ds-open]")')
    page.locator("#dialog summary").press("Enter")
    gap = page.locator("#dialog summary").evaluate("""summary => {
        const copy = summary.parentElement.querySelector('[data-ds-copy]');
        return copy.getBoundingClientRect().top - summary.getBoundingClientRect().bottom;
    }""")
    assert gap >= 12, gap
    assert not page.locator("#feedback .example-link, #validation .example-link").count()
    page.locator("#request").press("Enter")
    page.locator("#progress[data-error]").wait_for()
    page.locator("#request").press("Enter")
    page.locator("#preview-image").wait_for()
    page.fill("#title-input", "   ")
    page.locator("#title-input").press("Enter")
    assert page.locator("#title-input").get_attribute("aria-invalid") == "true"
    page.fill("#title-input", "At sea")
    page.locator("#title-input").press("Enter")
    assert page.locator("#result").inner_text() == "Title ready."
    destinations(page, folder)
    visit(page, folder, "components.html#dialog")
    page.locator("#dialog .example-link").press("Enter")
    page.wait_for_url("**/screens.html#mix")
    page.get_by_role("button", name="Try another palette").press("Enter")
    page.locator("#picker[open]").wait_for()
    page.keyboard.press("Escape")
    visit(page, folder, "screens.html#guide/missing")
    assert page.url.endswith("#browse") and page.locator("#notice").inner_text()
    page.fill("#search", "no such print")
    assert page.locator(".ds-open").count() == 0
    page.fill("#search", "moon")
    page.locator('[data-command="save-1"]').press("Enter")
    page.locator(".ds-open").press("Enter")
    assert page.url.endswith("#guide/sound")
    page.go_back()
    assert page.input_value("#search") == "moon"
    page.go_forward()
    assert page.locator("h1").inner_text() == "Night sound"
    page.reload()
    assert page.locator('[data-command="save-1"]').get_attribute("aria-pressed") == "false"


def check(browser):
    errors = []
    page = browser.new_page(offline=True, viewport={"width": 320, "height": 750})
    page.set_default_timeout(6000)
    page.on("pageerror", lambda error: errors.append(str(error)))

    def failed(req):
        # Leaving a library page cancels lazy images still loading. Downloading
        # the ZIP can cancel its navigation too. We compare the ZIP bytes below.
        library_image = (req.resource_type == "image" and req.url.startswith(root.as_uri() + "/")
                         and not req.url.startswith(guide.as_uri() + "/"))
        archive = req.url == (guide / "starter.zip").as_uri()
        if (library_image or archive) and "ERR_ABORTED" in str(req.failure):
            return
        errors.append((req.url, req.failure))

    page.on("requestfailed", failed)
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    for name in ("index", "directory", "wall", "catalog", "overview", "tour", "browse"):
        visit(page, root, name + ".html")
        link = page.locator('footer a[href="style-guide/index.html"]')
        assert link.is_visible() and link.inner_text() == title, name
        if name == "overview":
            top = page.locator('header a[href="style-guide/index.html"]')
            assert top.is_visible() and top.inner_text() == title
            assert top.bounding_box()["y"] < 200
    link.press("Enter")
    page.wait_for_url("**/style-guide/index.html")
    page.locator('footer a[href="../index.html"]').press("Enter")
    page.wait_for_url((root / "index.html").as_uri() + "*")
    examples(page, guide)
    visit(page, guide, "index.html")
    with TemporaryDirectory() as path:
        folder = Path(path)
        with page.expect_download() as download:
            page.locator('.opening a[href="starter.zip"]').press("Enter")
        download.value.save_as(folder / "starter.zip")
        assert (folder / "starter.zip").read_bytes() == (guide / "starter.zip").read_bytes()
        with ZipFile(folder / "starter.zip") as archive:
            archive.extractall(folder)
        (folder / "starter.zip").unlink()
        page.set_viewport_size({"width": 1280, "height": 850})
        examples(page, folder)
        assert "blank.html" in (folder / "README.txt").read_text("utf-8")
        visit(page, folder, "components.html#dialog")
        snippet = page.locator("#code-dialog").text_content()
        blank = (folder / "blank.html").read_text("utf-8")
        assert blank == (guide / "blank.html").read_text("utf-8")
        sample = blank.replace("<!-- Paste one example here. -->", snippet)
        (folder / "my-page.html").write_text(sample, encoding="utf-8")
        visit(page, folder, "my-page.html")
        page.locator("[data-ds-open]").press("Enter")
        page.locator("#about[open]").wait_for()
        page.keyboard.press("Escape")
        page.wait_for_function('document.activeElement.matches("[data-ds-open]")')
        page.close()
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        check(browser)
    finally:
        browser.close()
print("Interface guide links, tokens, examples and starter passed offline.")
