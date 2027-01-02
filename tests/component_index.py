"""Verify each published state map and the offline component picker."""
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, "tools/component_views.py", "--check"], cwd=root, check=True)
gallery = (root/"interfaces/index.html").as_uri()
url = (root/"interfaces/compare/index.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        for width in (320, 390, 800, 1440):
            page = browser.new_page(offline=True, viewport={"width":width,"height":890})
            page.set_default_timeout(5000)
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
            page.goto(gallery)
            page.locator("#components").press("Enter")
            page.wait_for_url(url)
            page.evaluate("document.fonts.ready")
            assert page.locator("#role option").count() == 12
            assert page.locator("#left option").count() == 17
            assert page.evaluate("Object.values(componentViews.roles).flatMap(x=>x.states).length") == 48
            page.locator("summary").press("Enter")
            expect(page.locator("#all button")).to_have_count(17)
            assert page.evaluate("""async()=>{const imgs=[...document.images];await Promise.all(imgs.map(i=>i.decode()))
                return imgs.slice(1).every(i=>i.naturalWidth===2240&&i.naturalHeight===756)}""")
            page.locator("#all button").last.click()
            expect(page.locator("#right select")).to_have_value("figma")
            page.locator("#role").select_option("dialog")
            page.locator("#state option[value=failed]").wait_for(state="attached")
            page.locator("#state").select_option("failed")
            page.wait_for_url(url+"#dialog/failed/liquid-glass/figma")
            page.locator("#next").press("Enter")
            expect(page.locator("#state")).to_have_value("closed")
            page.go_back()
            expect(page.locator("#state")).to_have_value("failed")
            page.go_forward()
            expect(page.locator("#state")).to_have_value("closed")
            page.locator("#previous").press("Enter")
            expect(page.locator("#state")).to_have_value("failed")
            page.reload()
            expect(page.locator("#state")).to_have_value("failed")
            page.locator("#swap").click()
            expect(page.locator("#left select")).to_have_value("figma")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.locator("#left .picture").press("Enter")
            page.wait_for_url("**/canvas/index.html#inspect/figma/dialog/failed/two")
            expect(page.locator(".study .located")).to_be_visible()
            page.go_back()
            page.locator("#reset").click()
            expect(page.locator("#state")).to_have_value("checked-focus")
            page.goto(url+"#row/unknown/constructor/figma")
            expect(page.locator("#invalid")).to_be_visible()
            page.locator("#live a").first.press("Enter")
            page.wait_for_url("**/components/index.html#pass")
            expect(page.locator(".unit").first).to_be_visible()
            assert not errors, errors
            page.close()
            print(width, "component comparison, focused states and return passed")
    finally:
        browser.close()
