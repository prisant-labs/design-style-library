"""Exercise the published history offline, including links and the release authoring rules."""
from pathlib import Path
import re
import runpy
import subprocess
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
screen = runpy.run_path(str(ROOT / "tools/release_check.py"))["screen"]
for category, sample in {"email": "sample"+"@example.invalid", "phone": "202-"+"555-0111",
                         "credential": "ghp_"+"x"*25, "conflict": "<"*7+" HEAD",
                         "private path": "file:"+"/"*3+"samples"}.items():
    assert category in screen(sample), category
assert not screen("Choose a color to copy its hex code.")
notes = (ROOT / "CHANGELOG.md").read_text("utf8")
versions = re.findall(r"^## (v[\d.]+) · ", notes, re.M)
assert versions and len(versions) == len(set(versions))
subprocess.run(["node", "tests/release_notes.cjs"], cwd=ROOT, check=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=True, viewport={"width": 1280, "height": 960})
        page.set_default_timeout(6000)
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        for name in ("index", "directory", "wall", "catalog", "tour", "browse"):
            page.goto((ROOT / (name + ".html")).as_uri())
            entry = page.locator('footer a[href="releases.html"]')
            expect(entry).to_be_visible()
            expect(entry).to_have_text("Release notes")
        entry.press("Enter")
        page.wait_for_url((ROOT / "releases.html").as_uri())
        assert page.locator("section").evaluate_all("els=>els.map(e=>e.id)") == versions
        assert not page.locator("script").count()
        assert page.locator("article").count() >= 4
        for width in (320, 390, 768, 1280):
            page.set_viewport_size({"width": width, "height": 850})
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert page.locator("article img").evaluate_all("imgs=>imgs.every(i=>i.alt && i.naturalWidth>80)")
        for link in page.locator("a").all():
            path = link.get_attribute("href").split("#")[0]
            if path and not path.startswith("https://"):
                assert (ROOT / path).is_file(), path
        for link in page.locator('article a[href*="#pair/"]').all():
            link.press("Enter")
            expect(page.locator(".pairStage article")).to_have_count(2)
            page.go_back()
            expect(page.locator("h1")).to_have_text("Release notes")
        # Both the original shared address and the canonical link open the same lesson.
        for key in ("duotone", "low-poly"):
            page.goto((ROOT / "index.html").as_uri() + "#pair/" + key)
            expect(page.locator(".pairStage article")).to_have_count(2)
            for subject in ("low-poly", "duotone"):
                expect(page.locator(f'.pairStage [data-act="detail"][data-id="{subject}"]')).to_be_visible()
        page.goto((ROOT / "releases.html").as_uri())
        page.locator('nav a[href="#terms"]').press("Enter")
        expect(page.locator("#terms")).to_be_in_viewport()
        page.locator('a[href="assets/culture/frutiger-metro.html"]').press("Enter")
        page.wait_for_url((ROOT / "assets/culture/frutiger-metro.html").as_uri())
        page.go_back()
        expect(page.locator("h1")).to_have_text("Release notes")
        assert not errors, errors
    finally:
        browser.close()
print("Offline release history, version order, local links and keyboard return passed.")
