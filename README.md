# Forma · Design Style Library

[Explore Forma](https://prisant-labs.github.io/design-style-library/) · [Bridge a swan and Y2K](https://prisant-labs.github.io/design-style-library/#drift/swan/y2k/balance/all) · [Take the illustrated tour](https://prisant-labs.github.io/design-style-library/tour.html)

Start with a feeling, a picture or a museum object. Find a design direction and bring it to life with your own content. There are 120 illustrated guides, including 36 close studies, 601 open-access works, ten curated trails and a research index of 6,030 terms.

![Drift connects a swan illustration to Y2K through three images.](tour/bridge.png)

## Run it offline

[Open the library](index.html) in a modern browser. It runs locally with no server, account, key or package installation. Keep the files together when moving it. [Take the illustrated tour](tour.html) or open [the catalog and authoring guide](catalog/README.md).

- **Explore** a feeling or drop an image onto the page to match its colors, composition or texture. Search accepts everyday terms and exclusions such as “quiet, dense, no neon.” Filters constrain the guide list. Museum search uses object metadata.
- **Drift** follows visual relationships. Change the image or add a second endpoint to bridge the two. Save five discoveries together or try the resulting mix. A public link shares the route without your project copy.
- **Object studies** zoom in on a detail and translate it into a specific exercise. Use the arrow keys to pan and the plus or minus keys to zoom.
- **Trails** connect five directions. Branch from any stop to keep a quality and vary the rest. Save a trail or move three stops into comparison.
- **Compare** keeps the selected item synchronized across up to three directions. Switch between website, phone, desktop and PDF. Try the twelve-record museum register.
- **Mixer** assigns typography, material and structure independently. Lock any ingredient, shuffle the others and press Ctrl + Z to undo that shuffle. Edit content before exporting. Download the Markdown brief, JSON with tokens or a working HTML prototype. A downloaded prototype can print the whole sequence. The in-app preview shows a sample spread.
- **Index** adds another research path. The “With artwork” option shows terms with a related collection record. Add a citation to your project brief or borrow the work's palette.

Selections and project copy are stored in this browser on this device. Browser rules for local files vary. Moving the folder, clearing site data or switching profiles can hide prior saves. Export a collection from Saved and keep a copy of any important brief. No image is sent to a service. Outside research links require internet access. The hosted site uses no analytics or upload service. [GitHub Pages logs visitor IP addresses for security](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection). Storage is shared by browser origin. Use the offline version for sensitive content.

### Examples

[Hidden Flora working prototype](examples/field-guide.html) · [Printable pocket guide](output/pdf/hidden-flora.pdf) · [Design brief](examples/example.md) · [Project JSON](examples/example.json) · [Night Archive working prototype](examples/night-archive.html)

### Build and verify

The launch files are prebuilt. Run `node build.js` after changing guide records, medium rules or export styles. The builder generates the classic scripts for local-file loading, including a lazy export kit with fonts and museum samples. Use `python tests/catalog.py` for data checks and `python tests/check.py` for the offline Chromium flow. Browser tests use Playwright’s bundled Chromium. Run `python tests/drift.py` for image search, navigation and sharing checks. Test output stays in the ignored verification folder.

### Limits

These previews model hierarchy, layout, material and selection. They use fifteen composition systems. Generated art can contain illustrative lettering or numbers. Check reference records and rights before reuse. A custom project gets generated abstract artwork. Borrowing a museum palette applies its colors to the current content. Very long lists can span extra printed pages, so proof pagination and accessibility for production. The reference index uses shared catalog language. Check the original work before claiming a historical relationship.

## Contribute and reuse

A strong addition pairs an observable decision with a concrete exercise. Follow the [catalog guide](catalog/README.md) and include the source, rights, and an example at phone size. Keep private drafts and browser data out of contributions.

Original software, documentation and original design contributions are available under the [MIT License](LICENSE) to the extent rights exist. Museum and Getty source material is CC0. Bundled fonts retain their individual SIL Open Font Licenses. See [provenance and reuse](catalog/README.md#provenance-and-reuse) for credits and details about generated illustrations.
