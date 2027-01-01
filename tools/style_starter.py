"""Build or check the standalone interface guide. Only package listed files."""
import argparse
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo

GUIDE = Path(__file__).resolve().parents[1] / "style-guide"
FILES = """
index.html blank.html README.txt components.html consumer.html screens.html study-0.html study-1.html
guide.css screens.css prints.js screens.js study.js
kit/controls.css kit/controls.js kit/tokens.json kit/mark.svg kit/LICENSE.txt
kit/type/DMMono.txt kit/type/DMMono.woff2 kit/type/DMSans.txt kit/type/DMSans.woff2
art/break.svg art/dune.svg art/light.svg art/palm.svg art/pool.svg art/sound.svg
art/breakwater-credit.txt
""".split()


def contents(name):
    path = GUIDE / name
    if name not in ("index.html", "components.html"):
        return path.read_bytes()
    # The extracted copy has no parent app and should not offer to download itself.
    html = path.read_text(encoding="utf-8")
    html = html.replace('href="../index.html"', 'href="index.html"')
    html = html.replace("Return to the library", "Return to the guide")
    html = html.replace('<a class="ds-btn" download href="starter.zip">Download starter ZIP</a>',
                        '<a class="ds-btn" href="blank.html">Open blank.html</a>')
    html = html.replace('Extract the <a class="ds-link" download href="starter.zip">starter ZIP</a> '
                        'and open <code>index.html</code>. ', '')
    html = html.replace('<script src="familiar-return.js" defer></script>', '')
    # The separate collection is available only in the full library.
    html = html.replace('<br><a class="ds-link" href="../interfaces/familiar/index.html">Compare eight interfaces</a>', '')
    assert 'href="../' not in html and 'href="starter.zip"' not in html
    return html.encode("utf-8")


def build():
    output = BytesIO()
    with ZipFile(output, "w") as archive:
        for name in FILES:
            # Fixed timestamp, file mode and uncompressed bytes for reproducible output.
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, contents(name))
    return output.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    path = GUIDE / "starter.zip"
    if args.check:
        if path.read_bytes() != build():
            raise SystemExit("Stale style guide. Run python tools/style_starter.py.")
    else:
        path.write_bytes(build())
    print(f"Interface guide archive contains {len(FILES)} files.")
