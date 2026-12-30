"""The public guide and downloaded copy both work without a server."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
guide = root / "style-guide"


def visit(page, folder, name):
    page.goto(folder.as_uri() + "/" + name)
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name


def examples(page, folder):
    visit(page, folder, "index.html")
    if folder != guide:
        assert page.locator('a[href^="../"], a[href="starter.zip"]').count() == 0
    assert page.title() == "Product style guide · Design Style Library"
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
    if folder != guide:
        assert page.locator('a[href^="../"], a[href="starter.zip"]').count() == 0
    trigger = page.locator("#dialog [data-ds-open]")
    trigger.press("Enter")
    page.locator("dialog[open]").wait_for()
    page.keyboard.press("Escape")
    page.wait_for_function('document.activeElement.matches("#dialog [data-ds-open]")')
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
        assert link.is_visible() and link.inner_text() == "Product style guide", name
    link.press("Enter")
    page.wait_for_url("**/style-guide/index.html")
    page.locator('footer a[href="../index.html"]').press("Enter")
    page.wait_for_url((root / "index.html").as_uri() + "*")
    examples(page, guide)
    visit(page, guide, "index.html")
    with TemporaryDirectory() as path:
        folder = Path(path)
        with page.expect_download() as download:
            page.locator('nav a[href="starter.zip"]').press("Enter")
        download.value.save_as(folder / "starter.zip")
        assert (folder / "starter.zip").read_bytes() == (guide / "starter.zip").read_bytes()
        with ZipFile(folder / "starter.zip") as archive:
            archive.extractall(folder)
        (folder / "starter.zip").unlink()
        page.set_viewport_size({"width": 1280, "height": 850})
        examples(page, folder)
        page.close()
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        check(browser)
    finally:
        browser.close()
print("Product style guide links, tokens, examples and starter passed offline.")
