"""The interface guide and its extracted starter use the current product name."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import re
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
guide = root / "style-guide"
name = "Design Style Library"
# Nonletter boundaries leave out words such as "format" and "performance".
former = re.compile(r"(?<![a-z])forma(?![a-z])", re.I)
# The copyright notice names its holders. MIT asks for it to stay with every copy.
credit = ("kit/LICENSE.txt", 3, "Copyright (c) 2026 Forma contributors")
results = []


def record(kind, edition, label, wanted, found):
    results.append(wanted == found)
    print("PASS" if wanted == found else "FAIL", kind, edition, label, sep=" | ")
    if wanted != found:
        print(f"       wanted {wanted!r}\n       found  {found!r}")


def occurrences(folder):
    for path in sorted(folder.rglob("*")):
        if path.suffix in (".html", ".css", ".js", ".json", ".svg", ".txt"):
            for number, line in enumerate(path.read_text("utf-8").splitlines(), 1):
                if former.search(line):
                    yield path.relative_to(folder).as_posix(), number, line.strip()


def words(page, label):
    sample = page.locator("#library .variant", has_text=label).locator(".wordmark")
    return " ".join(" / ".join(sample.all_inner_texts()).split())


def check(browser, folder, edition):
    found = list(occurrences(folder))
    record("control", edition, "copyright notice kept", [credit], [x for x in found if x[0] == credit[0]])
    record("name", edition, "no former name outside the notice", [], [x for x in found if x[0] != credit[0]])
    page, noise = browser.new_page(offline=True), []
    page.on("pageerror", lambda error: noise.append(str(error)))
    page.on("requestfailed", lambda request: noise.append(request.url))
    page.on("request", lambda request: noise.append(request.url) if request.url.startswith("http") else None)
    for width in (320, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        page.goto((folder / "index.html").as_uri())
        record("control", edition, f"kit sample at {width}px", "Coastal prints demo", words(page, "Kit · Coastal prints"))
        record("name", edition, f"library sample at {width}px", name, words(page, "Library · Explore"))
    page.close()
    record("control", edition, "no page errors or requests", [], noise)


with TemporaryDirectory() as temp, sync_playwright() as pw:
    starter = Path(temp) / "starter"
    with ZipFile(guide / "starter.zip") as archive:
        archive.extractall(starter)
    browser = pw.chromium.launch()
    try:
        notice = (root / "LICENSE").read_text("utf-8").splitlines()[credit[1] - 1]
        record("control", "library", "root license has the same notice", credit[2], notice)
        check(browser, guide, "guide")
        check(browser, starter, "starter")
    finally:
        browser.close()
if not all(results):
    sys.exit(f"{results.count(False)} of {len(results)} guide name checks failed.")
print(f"{len(results)} guide name checks passed.")
