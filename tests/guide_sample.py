"""The guide's Library sample illustrates the header without distorting its name or the kit beside it."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

guide = Path(__file__).resolve().parents[1] / "style-guide"
name = "Design Style Library"

MEASURE = """card => {
  const mark = card.querySelector('.wordmark'), walk = document.createTreeWalker(mark, NodeFilter.SHOW_TEXT), lines = [];
  while (walk.nextNode()) for (let i = 0; i < walk.currentNode.length; i++) {
    const range = document.createRange();
    range.setStart(walk.currentNode, i); range.setEnd(walk.currentNode, i + 1);
    const box = range.getBoundingClientRect(), last = lines.at(-1);
    if (!box.width) continue;
    if (last && Math.abs(last.top - box.top) < box.height / 2) { last.text += range; last.right = box.right }
    else lines.push({ text: String(range), top: box.top, right: box.right });
  }
  const style = getComputedStyle(mark), image = mark.querySelector('img').getBoundingClientRect();
  return { lines: lines.map(line => line.text.trim()), right: Math.max(...lines.map(line => line.right)),
    edge: card.getBoundingClientRect().right - parseFloat(getComputedStyle(card).paddingRight),
    controls: card.querySelector('.sample-control, .sample-filters').getBoundingClientRect().top,
    look: [style.fontSize, style.fontWeight, style.letterSpacing, Math.round(image.width * 10) / 10, Math.round(image.height * 10) / 10] };
}"""


def check(browser, folder):
    noise = []
    for width in (320, 390, 821, 1440):
        for size in (16, 32):
            where = (folder.name, width, size)
            page = browser.new_page(offline=True, viewport={"width": width, "height": 900})
            page.on("pageerror", lambda error: noise.append(str(error)))
            page.on("requestfailed", lambda request: noise.append(request.url))
            # The reader's own text size also moves breakpoints set in rem.
            page.context.new_cdp_session(page).send("Page.setFontSizes", {"fontSizes": {"standard": size}})
            page.goto((folder / "index.html").as_uri())
            page.evaluate("document.fonts.ready")
            assert page.evaluate("getComputedStyle(document.documentElement).fontSize") == f"{size}px", where
            library, kit = page.locator("#library .variant").all()
            sample = library.locator(".wordmark")
            # The words stay whole for search and copy, and are announced once without a link or image.
            assert " ".join(sample.text_content().split()) == name, (where, sample.text_content())
            assert sample.aria_snapshot() == f"- text: {name}", (where, sample.aria_snapshot())
            assert library.inner_text().count("Library") == 1, (where, library.inner_text())
            assert page.locator("#library .variant :is(a, button, [role], [tabindex], [onclick])").count() == 0, where
            assert page.locator("header .ds-brand").inner_text() == name, where
            ours, theirs = library.evaluate(MEASURE), kit.evaluate(MEASURE)
            assert " ".join(ours["lines"]) == name, (where, "split word", ours["lines"])
            if size == 16 or width >= 821:
                assert ours["lines"] == [name], (where, ours["lines"])
            assert ours["right"] <= ours["edge"], (where, ours)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), where
            if width == 1440:
                assert abs(ours["controls"] - theirs["controls"]) < 1, (where, ours["controls"], theirs["controls"])
            if size == 16:
                title = kit.locator(".wordmark").text_content()
                assert title == "Coastal prints demo", (where, title)
                assert theirs["look"] == ["20px", "700", "-0.8px", 25.6, 25.6], (where, theirs["look"])
            page.close()
    assert not noise, noise


with TemporaryDirectory() as temp, sync_playwright() as pw:
    starter = Path(temp) / "starter"
    with ZipFile(guide / "starter.zip") as archive:
        archive.extractall(starter)
    browser = pw.chromium.launch()
    try:
        check(browser, guide)
        check(browser, starter)
    finally:
        browser.close()
print("Library sample passed in the guide and starter at four widths and two text sizes.")
