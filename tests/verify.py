"""Verify the checked-in, offline edition without regenerating it."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    print("+", " ".join(args), flush=True)
    subprocess.run(args, cwd=ROOT, check=True)


def browser_checks(names):
    for name in names:
        run(sys.executable, "-X", "utf8", "-u", f"tests/{name}.py")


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
    run(sys.executable, "-X", "utf8", "tests/product_copy.py")
    run(sys.executable, "-X", "utf8", "tests/catalog.py")
    run(sys.executable, "-X", "utf8", "tests/guidance.py")
    run(sys.executable, "-X", "utf8", "tests/overview.py")
    run(sys.executable, "-X", "utf8", "tests/release_notes.py")
    run(sys.executable, "-X", "utf8", "tests/component_index.py")
    run(sys.executable, "-X", "utf8", "tests/component_library.py")
    run(sys.executable, "-X", "utf8", "tests/landing_pages.py")
    run(sys.executable, "-X", "utf8", "tools/style_starter.py", "--check")
    for test in ("naming", "guide_name", "guide_sample", "style_guide", "interfaces", "graphic_studies", "culture"):
        run(sys.executable, "-X", "utf8", f"tests/{test}.py")
    run(sys.executable, "-X", "utf8", "tools/gallery_intake.py")
    run(sys.executable, "-X", "utf8", "tests/gallery_intake_check.py")
    # These six suites share no browser state or output files with the
    # other journeys. Keep their order, and wait for failures in both groups.
    galleries = ("examples", "guided_examples", "worked_examples", "illustrations", "example_previews", "detail_pairs")
    journeys = (
        "check", "storage", "saved_compare", "portable_saves", "portable_credits",
        "output_privacy", "public_links", "result_returns", "museum_century", "picture_history", "search",
        "result_paths", "disciplines", "layouts", "directories", "five",
        "five_brief", "clues", "ingredients", "museum_palette", "shelf",
        "drift", "resemblance", "lessons", "editions", "programs",
        "drawers", "composition", "pairs", "signals", "tools",
        "projects", "walkthroughs", "orientation", "objects", "frames",
        "printroom", "atlas", "research", "layers", "registers",
        "transit", "cutaway", "bindery", "rooms", "paging",
        "grid_covers", "vessels", "finder", "values", "profiles",
        "strips", "keyboard_journey", "filter_reach", "transfers",
    )
    with ThreadPoolExecutor(max_workers=1) as pool:
        pictures = pool.submit(browser_checks, galleries)
        browser_checks(journeys)
        pictures.result()
    print(f"Design Style Library checks passed in {time.monotonic() - start:.1f}s.")


if __name__ == "__main__":
    main()
