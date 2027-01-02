# Contributing to Design Style Library

Use [library terms and the publishing process](PUBLISHING.md) when proposing, counting or reviewing material. Follow the [release checklist](PUBLISHING.md#release-checklist) for every reader-visible batch.

For changes to the library name, keep the application header, guide sample and starter in step. Run the focused tests in `tests/naming.py`, `tests/guide_name.py` and `tests/guide_sample.py`. Preserve the original license and creator credit. Check existing collection imports before changing a download name.

Use the [catalog guide](catalog/README.md) for illustrations, interpretation, source records, reuse terms and measurements. Include an observable decision and a practical exercise with each new guide. Link to specific sources wherever possible.

Use the [architecture map](ARCHITECTURE.md) to trace an interaction from a URL to a file download. For navigation and in-app guidance, update [orientation.js](orientation.js) and run `python tests/orientation.py`. Run `python tests/guidance.py` after changing the tool registry, tour, chooser, README or illustrated examples. It checks tool help, counts and local destinations, including published links resolved against the offline edition. Check the standalone library chooser, in-app navigation, all tool cards and the Value studio comparison download.

## Local checks

Start from the latest `main`. GitHub Pages serves its root directly. The offline ZIP links on the overview, Browse, README and GitHub gallery must all use `refs/heads/main`. After updating those links, run `node build.js` and `node tools/gallery.cjs` before verification. Check the downloaded archive in an empty folder with the network disabled.

Run `python tests/search.py` after changes to guide search. Check every title and compare the result counts and first page for the paired queries in Explore and Directory. Verify corrections, exclusion filters, project suggestions, index lookup and keyboard access offline.

Run `python tests/result_paths.py` to check both titles for every picture shared by a study and a museum work. Check totals and filters, then use **↓** and **Skip to results** for a picture-index term, a spelling suggestion and a direct guide match.

Run `python tests/keyboard_journey.py` to follow a filtered library from example to Mixer. Check the applied style and format, visible focus on Back and Escape, the split and full profile layouts, reduced motion and the 200% equivalent viewport. On a paged list, use **Skip to end of results** to reach **Show more** or the lower switch. With automatic loading paused, Tab from the lower switch should reach the footer.

Run `python tests/storage.py` for changes to saving and bookmarks. Verify a working browser and a blocked write, bookmark focus after a filtered redraw, failure recovery, collection download contents, reload, and protection of unreadable data. A collection export omits project text, studio drafts and searches.

Run `python tests/portable_saves.py` for backup, storage, saved search filters or import changes. It uses synthetic data in fresh offline contexts, two intercepted origins and a direct HTML copy. Check malformed files, older collection exports, the exact default field list, optional text, stale keys, collisions, storage failures and undo. Keep backups out of source control.

Run `python tests/five.py` and `python tests/five_brief.py` for Find five. Check the same excerpt on every sketch, one shared palette, a swap of the palette source, the three Compare slots and keyboard reset. Try a private project, a single match and no matches.

Run `python tests/saved_compare.py` for Saved and Compare. Save five guides, select three in a different order and replace one. Check that all previews show the same title and that Back restores the original bookmark order. Test with a mix of guides, museum works and index entries.

Run `python tests/objects.py` for museum comparisons. Follow [the catalog instructions](catalog/README.md#museum-comparisons) for paired records and SVGs. Check both sliders, the trace alignment, the photo credit and the exported border in a second palette.

The static site has no runtime installation step. The checks use Node.js 22, Python 3.12 and Playwright’s Chromium. From the repository root run

```sh
python -m pip install -r tests/requirements.txt
python -m playwright install --only-shell chromium
python tests/verify.py
```

The verifier checks generated files without replacing them, checks script syntax, validates catalog relationships and runs browser tests for offline navigation, filters, comparison, local visual search, exports and printing. It also checks gallery consistency, the SVG artwork, layer visibility, shared visual pairs and their standalone downloads. It writes screenshots under the ignored verification folder. On Linux the Playwright installer may also need its system dependencies.

Run `python tests/clues.py` to exercise picture choices, filter boundaries, replay, the interactive project preview and the exported prototype. Test the directory with both a tiny filter result and the full image collection. Check that the pictures chosen as clues never appear among their own matches. Keep saved or recently viewed selections and project text out of replay links.

For Mixer changes, run `python tests/ingredients.py`. Three source keys mean type, material with color, and structure. An optional fourth key overrides color independently. Type and structure must be guides. Material and palette may use museum records. Keep source keys stable. Use the same token values in the preview, CSS, JSON and offline prototype. Check missing keys and lock restoration, then inspect both a phone and desktop recipe card. The public link carries only the ordered source keys. A [Risograph material key](catalog/README.md#ink-editions) may include an ink pair and registration offset. Run `python tests/editions.py` to check this path. The third slot can store a [folded program](catalog/README.md#folded-programs). Run `python tests/programs.py` and inspect both faces of `_local/verification/program.pdf` when changing the panels or Mixer structure.

For [Signal systems](catalog/README.md#signal-systems), edit the shared renderer, then regenerate the SVGs with `node tools/signals.cjs` before drawing the covers. Run `python tests/signals.py`. Test a dragged stroke, keyboard edits, reversing a mark and a clock rollover. Check the standalone clock offline and compare the position of the twelve slots with the ridge.

For [Poster Bench](catalog/README.md#poster-bench) run `python tests/composition.py`. Review all three posters at both slider limits. Check the near and far platform views, trace marks and one-ink proofs. Inspect the four pages in `_local/verification/composition.pdf`. Verify that a fresh browser opens settings links without the sender’s words.

For [Night Archive](catalog/README.md#night-archive) run `python tests/drawers.py`. Check a museum link, a dimly lit selection and a partial drawer. Inspect both `_local/verification/drawer-index.pdf` and `_local/verification/drawer-register.pdf`. Keep catalog order and project order separate.

For gallery changes, [review the contact sheet](catalog/README.md#review-a-gallery-before-publishing) and record the checked images and evidence. Verify the staged register with `python tools/gallery_intake.py`.

Run `python tests/museum_palette.py` for the [silk velvet study](index.html#style/cma-164667). Check both color choices against the project and the downloaded file. The museum record supplies the dark palette and the Warp Ikat guide supplies the light palette. Keep the credit with both and leave all other ingredients alone.

Run `python tests/drift.py` and `python tests/resemblance.py` for visual matching. Keep the six guide pairs attached to existing covers. Review the actual shapes, check list positions against the active filter and keep claims about documented influence separate. Verify that **Ignore color** can score without a palette, that **View pictures in gray** only changes the preview and that a featureless frame offers recovery.

Run `python tests/museum_century.py` after changing museum dates or library sorting. Open the Catalog, choose Museum works and compare Oldest first with Newest first. Check that Object date includes works under the century printed beside their names.

Use `python tests/public_links.py`, `python tests/result_returns.py` and `python tests/picture_history.py` for old links, reload and Back. Run `python tests/output_privacy.py` to check field notices against actual downloads and copied links.

Run `python tests/shelf.py` when changing guide pins or recipe sharing. Test with missing guides and blocked writes. Include the opt-in version 2 restore and the default version 1 backup.

For cover loading, run `python tests/grid_covers.py`. Check initial requests, keyboard jumps to the last card, quick search changes, printing and fallback without an observer.

For [infinite scroll](paging.js), run `python tests/paging.py`. Keep the initial manual controls usable without an observer. New cards must append in the same order without moving focus, replacing existing cards or disturbing other lists. Test browser Back over a detail, a changed filter, the last partial batch, Mixer’s dialog and Moodboard columns. Keep the setting out of shared URLs.

Print a guide while its opening illustration is loading and again once it appears. Check the first PDF for the description and credit, the second for the artwork, and the screen for an unchanged view. Use an image with alternative text and keep the guide at the top. Leave personal project previews and deliberately hidden examples out of this fallback.

In a style guide, activate Recreate with the keyboard and print while the section has focus. Check the guide name, palette codes, instructions and final caution in Letter and A4 PDFs. Use portrait and landscape, including a long guide such as Future Noir. Check that the page inset applies only to the notes. Repeat on A5. When notes continue on a second sheet, check the top and bottom edges and look for Variations beside the final caution. Tab to a palette swatch and repeat. Scroll back to the top and print again. Check that the opening view returns, the focused element and scroll position survive printing, and Back returns to the same Directory entry. Merely scrolling past Recreate should leave the usual print choice intact.

For guide printing, open a profile from a filtered Directory with a fictional exclusion. Inspect a saved browser PDF at wide and phone widths. Check its extracted text for the filter, repeated headings and the full credit. Try a selected example, a failed image, a covered pattern and the top of the guide. Confirm the original scroll position, focus and choice on return. Browser headers can include the address independently of page content.

When a reader opens a style by title, check that an offscreen first example keeps its label and reserved space until approached. Test Examples, a direct example link, a failed picture and Retry. Print preparation should request a pending picture.

Pictures in Related styles and Play keep their labels while the section is offscreen. Check ordinary scrolling, a direct jump, printing and the fallback when the browser cannot observe the viewport. For a full profile capture, trigger the print preparation and decode every image before taking the screenshot.

For [style profiles](profiles.js), run `python tests/profiles.py` and `python tests/paging.py`. Check the [profile copy](catalog/README.md#style-profiles), the selected gallery card during reflow, Back from Mixer, nested dialogs and resizing in both directions. Check with a long title, a vector guide and a museum study. Shared links include only a public guide key and an optional example key.

For [five examples in a profile](catalog/README.md#five-examples-in-a-profile), run `python tests/examples.py`. Check a pasted example link, Back from a filtered library and the near miss alongside its repair at phone width.

For [guided examples](catalog/README.md#reading-and-comparing-an-example), run `python tests/guided_examples.py`. Inspect each marked region against its picture, read the text alternative, and check the answer and both drawing states by keyboard. Verify that an unavailable drawing leaves the five pictures usable and that the attribution distinguishes the original study from the linked source.

For [worked examples](catalog/README.md#worked-examples), run `python tests/worked_examples.py`. Compare each new file to its guide. Choose a nondefault item, use the extra challenge, switch formats, and inspect the printed copy. Check a local **Download HTML** with the optional download helper missing, then restore it and retry.

For [3D examples](catalog/README.md#three-dimensional-examples) run `python tests/transfers.py`. Open a render, toggle the trace and inspect the alignment at both sizes. Try every variant, copy a link and check a download with the network disabled. The generated SVGs and their copies in the offline export kit should agree. Keep the fold of the textile and the positions of the three center lines in mind when changing artwork.

To rebuild the original scenes, use Blender 5.1 and Node with Sharp. The texture command creates the original tile and an ignored render input. Render from the repository root, inspect the four WebP files under `_local/verification` and copy those four files to `assets/transfers`. Verify the alignment of the overlays before publishing. The standard tests run without Blender or Sharp.

```sh
node tools/transfers.cjs --texture
blender --background --factory-startup --python-exit-code 2 --python tools/transfers.py -- radio 1440 34
blender --background --factory-startup --python-exit-code 2 --python tools/transfers.py -- sconce 1440 42
blender --background --factory-startup --python-exit-code 2 --python tools/transfers.py -- graphite 1440 42
blender --background --factory-startup --python-exit-code 2 --python tools/transfers.py -- fabric 1440 46
node build.js
```

For [Value studio](values.js), run `python tests/values.py` and follow the [drawing format](catalog/README.md#value-studio). Check the outlines in Overlay, especially at the edges. Preview a worksheet on both A4 and US Letter. Check that a stroke, a new ground and a cleared page can each be undone. Verify that the grid, reference and trace never appear in the drawing downloads.

For [Find by image](finder.js), run `python tests/finder.py`. Test the chooser, paste, an unreadable file, a transparent area and the Back button. Check the [museum details](catalog/README.md#find-by-image) offline in all four entry pages. Keep filenames, local pixels and image filter text out of URLs, history, requests, storage and saved projects. Use only museum examples for public screenshots.

For [Vessel studio](vessel.js), run `python tests/vessels.py`. Review the edited silhouette, the section and the downloaded shelf image together. The tests check the OBJ for shared edges, non-degenerate faces, signed volume and consistent size with the SVG. Read the [profile notes](catalog/README.md#vessel-studio) when changing the drawings or controls.

The [shelf model](tools/shelf.py) shares its camera with [the surface renderer](vessel-shape.js). To rebuild only the scene, use Blender 5.1 and `blender --background --factory-startup --python-exit-code 2 --python tools/shelf.py`. This writes a WebP under the ignored verification folder and [a browser copy](assets/shelf.js) for offline export. The standard checks use the bundled copy. The shelf spans 720 mm in the frame. Compare a 200 mm vessel to the ruler at a 10° camera angle.

For [Reading room](room.js), run `python tests/rooms.py`. Inspect the lens, phone controls, neutral view and long-title board under the ignored verification folder. The browser loads [the packed scene](assets/room.js) only on demand. This keeps the canvas usable offline. Its mask stores wall, chair and vase in red, green and blue respectively. The 83 small images come from the existing CC0 painting records. The test compares source hashes, validates the list and checks the packed image headers. Only the first six pin arrangements are handpicked.

To rebuild the original room, use Blender 5.1 from the repository root with `blender --background --factory-startup --python-exit-code 2 --python tools/room.py`. This writes the lit view, unlit mask and frame projection under the ignored verification folder. Then run `node tools/room.cjs` with sharp installed locally. This also refreshes the sampling images after catalog changes. The standard verifier uses the committed pack without Blender or sharp. Inspect the new rendering and verify that a change to one finish affects only its surfaces.

For [Bindery](bindery.js), run `python tests/bindery.py` and follow the [drawing instructions](catalog/README.md#bindery). Inspect the single-sheet jacket and swatch proofs in `_local/verification`. Check front and back crops against the finished dimensions. Keep the label out of shared links and swatches. Physical print, trim and fit are separate checks.

For [Inside the mix](cutaway.js), run `python tests/cutaway.py`. Check the [source notes](catalog/recipe-studies.json) and the letters on all four previews. Try the switches with the keyboard and follow each letter to a guide. Keep project text out of shared links and printed exercises. Inspect the A4 sheet at `_local/verification/cut-cards.pdf`.

For [Transit Atlas](transit.js), run `python tests/transit.py`. Test the line and the instrument keys in both directions. Compare the portrait and desktop previews with the exported HTML offline. Inspect the seven-page field guide and thirteen-page museum guide in `_local/verification`. Keep the ticket portable. Include font licenses and avoid embedding the entire dataset or private notes. The checked-in examples use the fictional Painted fern selection. Review any sample refresh for private text, links, images and file metadata.

For changes to project data or print layout, `python tests/registers.py` exercises a field survey, 200 identically titled records with distinct captions, and an empty list. Inspect the resulting `_local/verification/register.pdf` for repeated headings, row breaks and readable notes. Keep this evidence local.

For a change to the fern credit in Natural History Illustration, run `node tools/transfers.cjs` before `node build.js`. The first command updates the SVG. The second includes that file in the offline kit. Check the expanded source credit and open the downloaded SVG. Run `python tests/transfers.py` to check both copies.

Run `node build.js` after authoring changes. Review the generated diff before staging it. Content or artwork changes may also require the cover and measurement steps in the catalog guide. Avoid changing expected counts without reconciling the underlying records.

For guide keys or cover images that change, regenerate the [Atlas](catalog/README.md#atlas) after the covers. Run `python tests/atlas.py` to check map coverage, filters, keyboard and pointer selection, links, paper output, saved guides and Mixer. Review the field sheet in print preview and compare phone and desktop widths.

For [index changes](catalog/README.md#design-index), run `python tests/research.py`. Test a delayed or unavailable `terms.js`, a saved entry after reload, a link in both directions and export of the complete collection. Opening Explore, Atlas or a museum work should not request the full dictionary.

For [Design tools](toolbox.js), use existing routes, real artwork and the outputs you can obtain in that tool. Derive example lists from their guide, pair or trail records. Keep typed search text and per-visit snapshots out of links and persistent storage. Run `python tests/tools.py` and check the header in each library at phone and tablet widths. Test a filtered library, a partially answered Three clues round, a guide preview, an empty search and browser Back.

Project variations in [the tool finder](toolbox.js) use stable links and real editor settings. Keep their order, short link names and preview filenames in sync. Use `python tools/project-previews.py` to capture the twelve examples in a fresh offline session. Check the fictional poster title, painting credits, wall swatches and scale reference before publishing. Run `python tests/projects.py` to exercise every handoff, a download per editor, direct links, search privacy and Back.

## Interface guide & starter kit

Edit the [guide](style-guide/index.html), [patterns](style-guide/components.html) and [example screens](style-guide/screens.html) directly. Keep the code shown for each pattern in sync with the working example. Scope shared controls to `.dsl` and keep [tokens](style-guide/kit/tokens.json) aligned with [the stylesheet](style-guide/kit/controls.css). Keep the font licenses and original print credits with the examples.

Keep the [blank page](style-guide/blank.html) in sync with the setup snippets. List each pattern’s extra files next to its code and keep the [starter instructions](style-guide/README.txt) current. Link to a demo screen only when it shows the named action. Keep differences from the main library explicit in the guide.

Run `python tools/style_starter.py` to rebuild the standalone ZIP from its explicit file list, then `python tests/style_guide.py` to try the footer links and extracted guide offline. Open `index.html` inside the unzipped folder to review it. Use [the directory URL](https://projects.prisantlabs.com/design-style-library/style-guide/) when sharing the guide. Internal links include the filename so they also work from disk.

## Send a change

The [library overview](overview.html) is generated from the public catalog. Edit [the overview builder](tools/overview.cjs) for cover choices, project links or the tool directory, and [overview.css](overview.css) for the layout. Keep its tool entries aligned with [Tools](toolbox.js). Choose one visible cover for each new family and preserve credits. Run `node build.js` and `python tests/overview.py`. The test compares the directory with the live tool cards and checks the page at phone and desktop sizes with scripts off.

The [landing page lab](labs/landing-pages/index.html) contains seven standalone homepage studies. When changing the catalog or Tools, check the static counts, color selections, trail stops, entry links, file filters and credits in the lab. Refresh the affected preview images at 1280 × 830 when their first screens change. Keep all example panels available when scripts are disabled. Run `python tests/landing_pages.py` to compare the pages with the catalog and the working Tools view offline.

Open a focused pull request against the current default branch. Describe what someone can now do, the steps to try it, the checks run and any caveats. For a visual change, review both a phone and a desktop layout. Use fictional text for examples. Include a changelog entry under Unreleased.

The verification workflow uses a read-only token and runs on pull requests and updates to the site branch. The separate Pages deployment publishes that branch. Check the proposed revision before merging. After publication, open the affected URLs signed out and test the behavior on the live site. A failed check after publication does not roll back Pages. Revert the specific change with a reviewed correction if recovery is needed.

Use `python tests/layouts.py` for layout links, mobile search width, touch targets, view help, filter transfer and history. Check the four layouts manually at 320, 390, 768 and 1440 pixels. Use `python tests/paging.py` to exercise trail choices, return focus and exclusions.

## Component comparisons

See the [component comparison workflow](interfaces/compare/README.md) for controls shown in the Interfaces gallery.

## Directory example previews

After adding a five-picture set or changing its first picture, title, description, credit or pattern warning, run `node tools/example-previews.cjs` with Sharp available, followed by `node build.js`. This creates Directory thumbnails and the on-demand index under `assets/covers/examples/`. Keep each thumbnail at 360 × 240 and under 32,000 bytes, with the directory under 2 MB. Guides in [the text-first list](catalog/example-text-first.json) use words on the card. If you add a guide to that list, move any prior thumbnail out of the preview folder before regenerating. Keep the full artwork in place. Check the files without Sharp using `node tools/example-previews.cjs --check` and run `python tests/example_previews.py` for the offline paths.
