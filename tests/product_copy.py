"""Guard public copy and preserve source credits and compatibility identifiers."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
# Each exception describes text in a particular context. Fail on obsolete exceptions too.
exceptions = {
    "authorship": (None, r"Forma contributors\b"),
    "bundled example namespaces": (None, r"FORMA_[A-Z_]+\b"),
    "saved data key": ({"core.js", "ingredients.js", "portable-saves.js", "ARCHITECTURE.md"}, r"forma\.v1\b"),
    "stylesheet path": (None, r"forma\.css\b"),
    "earlier backup format": ({"portable-saves.js"}, r"forma-backup\b"),
    "recipe custom properties": ({"ingredients.js"}, r"--forma-"),
    "earlier gallery fragment": ({"catalog/gallery.md", "tools/gallery.cjs"}, r"forma-visual-directory\b"),
    "design provenance": ({"labs/landing-pages/credits.html"}, r"Forma rethink by Claude Opus"),
}
seen = set()
previous = re.compile(r"(?<![a-z])forma(?![a-z])", re.I)
problems = []
roots = ["assets", "catalog", "examples", "labs", "style-guide", "tools", ".github"]
files = [f for f in root.iterdir() if f.is_file()]
for folder in roots:
    files.extend((root / folder).rglob("*"))
for file in files:
    if file.name != "LICENSE" and file.suffix.lower() not in {
        ".md", ".html", ".js", ".cjs", ".css", ".svg", ".txt", ".json", ".yml", ".py"
    }:
        continue
    path = file.relative_to(root).as_posix()
    text = file.read_text("utf8")
    if "forma" not in text.lower():
        continue
    for reason, (paths, pattern) in exceptions.items():
        if paths is None or path in paths:
            text, n = re.subn(pattern, "", text)
            if n:
                seen.add(reason)
    for match in previous.finditer(text):
        problems.append((path, text[max(0, match.start()-26):match.end()+32]))
assert not problems, problems[:15]
assert not exceptions.keys() - seen, exceptions.keys() - seen
print("Product copy, credit and compatibility checks passed.")
