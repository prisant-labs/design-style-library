"""Render the authored SVGs and measure their pictures with the app's own sampler."""
from pathlib import Path
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright
from hashlib import sha256
import base64
import json
import re

source = Path("assets/vectors")
covers = Path("assets/covers")
records = json.loads(Path("catalog/vector-studies.json").read_text("utf8"))
assets = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        page = browser.new_page(offline=True)
        page.add_script_tag(path="features.js")
        for row in records:
            key = row["key"]
            assert re.fullmatch("[a-z0-9-]+", key)
            data = (source / (key + ".svg")).read_text("utf8").encode("utf8")
            root = ElementTree.fromstring(data)
            assert root.find("{*}desc").text and not root.findall(".//{*}script")
            for node in root.iter():
                for name, value in node.attrib.items():
                    if name.endswith("href"):
                        assert value.startswith("#")
            uri = "data:image/svg+xml;base64," + base64.b64encode(data).decode("ascii")
            result = page.evaluate("""async uri => {
                const img = new Image()
                img.src = uri
                await img.decode()
                const render = (width, height) => {
                    const canvas = document.createElement('canvas')
                    canvas.width = width
                    canvas.height = height
                    const ctx = canvas.getContext('2d')
                    ctx.drawImage(img, 0, 0, width, height)
                    return ctx
                }
                return {
                    cover: render(560,374).canvas.toDataURL("image/webp",0.91),
                    signal: measureImage(render(108,108).getImageData(0,0,108,108).data)
                }
            }""", uri)
            header, content = result["cover"].split(",", 1)
            assert header == "data:image/webp;base64"
            picture = base64.b64decode(content)
            assert len(picture) > 2000 and b"EXIF" not in picture and b"XMP " not in picture
            assets[key] = {
                "alt": root.find("{*}desc").text,
                "svg": sha256(data).hexdigest(),
                "cover": sha256(picture).hexdigest(),
                "signal": result["signal"],
            }
            (covers / (key + ".webp")).write_bytes(picture)
            print(key, len(picture), "bytes")
    finally:
        browser.close()
Path("catalog/vector-assets.json").write_text(json.dumps(assets, ensure_ascii=False, indent=2)+"\n","utf8")
