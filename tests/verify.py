"""Verify the checked-in, offline edition without regenerating it."""
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    print("+", " ".join(args), flush=True)
    subprocess.run(args, cwd=ROOT, check=True)


def main():
    if not __debug__:
        sys.exit("Python assertions must be enabled.")
    start = time.monotonic()
    run("node", "tools/bindery.cjs", "--check")
    run("node", "tools/signals.cjs", "--check")
    run("node", "tools/transfers.cjs", "--check")
    run("node", "build.js", "--check")
    run("node", "tools/gallery.cjs", "--check")
    run("node", "tools/atlas.cjs", "--check")
    run("node", "tools/details.cjs", "--check")
    for script in sorted(ROOT.glob("*.js")):
        run("node", "--check", script.name)
    run(sys.executable, "-X", "utf8", "tests/catalog.py")
    run(sys.executable, "-X", "utf8", "tools/gallery_intake.py")
    run(sys.executable, "-X", "utf8", "tests/gallery_intake_check.py")
    for name in ("check", "storage", "saved_compare", "portable_saves", "portable_credits", "output_privacy", "public_links", "result_returns", "picture_history", "search", "result_paths", "disciplines", "layouts", "directories", "five", "five_brief", "clues", "ingredients", "museum_palette", "shelf", "drift", "resemblance", "lessons", "editions", "programs", "drawers", "composition", "pairs", "signals", "tools", "projects", "walkthroughs", "orientation", "objects", "frames", "printroom", "atlas", "research", "layers", "registers", "transit", "cutaway", "bindery", "rooms", "paging", "grid_covers", "vessels", "finder", "values", "profiles", "strips", "keyboard_journey", "transfers", "examples", "guided_examples", "worked_examples"):
        run(sys.executable, "-X", "utf8", "-u", f"tests/{name}.py")
    run(sys.executable, "-X", "utf8", "-u", "tests/illustrations.py")
    print(f"Forma checks passed in {time.monotonic() - start:.1f}s.")


if __name__ == "__main__":
    main()
