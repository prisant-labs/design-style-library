"""Rebuild the visual index from the five offline Estuary Survey studies.

Use the repository's Playwright Chromium and Pillow for the WebP sheets.
The normal test suite checks the manifest against the actual source documents.
"""
from pathlib import Path
import hashlib
import io
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / "interfaces"
OUTPUT = GALLERY / "compare"
GROUPS = ("familiar", "enterprise", "products", "ledger", "canvas")
WIDTH, HEIGHT = 560, 252


def inventory():
    systems, roles = {}, {}
    for group in GROUPS:
        page = (GALLERY / group / "index.html").read_text("utf8")
        packet, _ = json.JSONDecoder().raw_decode(page[page.index('{"styles":{'):])
        for key, role in packet["roles"].items():
            record = {field: role[field] for field in ("name", "states")}
            if key in roles:
                assert roles[key]["states"] == record["states"]
            roles[key] = record
        for key, style in packet["styles"].items():
            entries = {}
            for app in style["apps"]:
                role = app["role"]
                assert app["states"] == roles[role]["states"]
                entries[role] = [app["treatment"], app["invariant"], app["risk"]]
            assert set(entries) == set(roles)
            systems[key] = dict(name=style["name"], group=group, entries=entries)
    return dict(systems=systems, roles=roles)


def render(page, data, key, directory):
    from PIL import Image
    group = data["systems"][key]["group"]
    url = (GALLERY / group / "index.html").as_uri()
    sheet = Image.new("RGB", (4 * WIDTH, 12 * HEIGHT))
    i = 0
    for role, record in data["roles"].items():
        for state in record["states"]:
            dest = f"#inspect/{key}/{role}/{state}/two"
            page.goto(url + dest, wait_until="domcontentloaded")
            page.wait_for_function("""([r,s,k]) => document.querySelector('#role')?.value===r &&
                document.querySelector('#st')?.value===s && document.querySelector('.study .located')
                && document.querySelector('.study .demo').classList.contains(k)""", arg=[role,state,key])
            page.evaluate("document.fonts.ready")
            # Center the existing outlined component. Include neighboring content for context.
            clip = page.evaluate("""([w,h]) => {
                const pane=document.querySelector('.study'), target=pane.querySelector('.located')
                const area=pane.getBoundingClientRect()
                const pos=target.getBoundingClientRect()
                pane.scrollTop+=pos.top-area.top-Math.max(14,(area.height-pos.height)/2)
                const box=target.getBoundingClientRect()
                if(!box.width||!box.height) throw Error('Empty view')
                const x=Math.min(area.right-w-1,Math.max(area.left,box.left+Math.min(box.width,w-32)/2-w/2))
                const field=target.matches('dialog')&&target.querySelector('input')
                const center=field ? Math.max(box.top+h/2,box.bottom-h/2+12) : box.top+Math.min(box.height,h-32)/2
                const y=Math.min(area.bottom-h-1,Math.max(area.top,center-h/2))
                return {x:Math.round(x),y:Math.round(y),width:w,height:h}
            }""", [WIDTH,HEIGHT])
            shot = page.screenshot(clip=clip, animations="disabled", scale="css")
            image = Image.open(io.BytesIO(shot)).convert("RGB")
            assert image.size == (WIDTH,HEIGHT) and image.getbbox()
            sheet.paste(image, (WIDTH*(i%4), HEIGHT*(i//4)))
            i += 1
    assert i == 48
    for part in range(4):
        strip = sheet.crop((0, part*HEIGHT*3, 4*WIDTH, (part+1)*HEIGHT*3))
        strip.save(directory / f"{key}-{part}.webp", "WEBP", quality=89, method=4)
    print(key, i, "views", flush=True)


def manifest(data, directory):
    data["files"] = {f"{key}-{part}": hashlib.sha256((directory / f"{key}-{part}.webp").read_bytes()).hexdigest()
                     for key in data["systems"] for part in range(4)}
    return "window.componentViews = " + json.dumps(data, ensure_ascii=False, indent=1) + "\n"


def main():
    data = inventory()
    if "--check" in sys.argv:
        assert (OUTPUT/"views.js").read_text("utf8") == manifest(data, OUTPUT)
        print("Component records and sheets match")
        return
    from playwright.sync_api import sync_playwright
    OUTPUT.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            page = browser.new_page(offline=True,viewport={"width":1040,"height":930},
                                    reduced_motion="reduce")
            page.set_default_timeout(5000)
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            for key in sys.argv[1:] or data["systems"]:
                render(page,data,key,OUTPUT)
                assert not errors, errors
        finally:
            browser.close()
    if all((OUTPUT/f"{key}-{part}.webp").exists() for key in data["systems"] for part in range(4)):
        (OUTPUT/"views.js").write_text(manifest(data, OUTPUT),encoding="utf8",newline="\n")


if __name__ == "__main__":
    main()
