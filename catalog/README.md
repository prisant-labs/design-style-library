# Design Style Library catalog

Open [the library](../index.html) directly. The app and its browser storage work locally. Keep the directory together. The [tour](../tour.html) includes working examples.

## What a record means

| File | Unit | Coverage in this edition |
| --- | --- | --- |
| [guides.json](guides.json) | An authored design interpretation with a visual study, decision, type guidance, variants, pitfall, exercise, reference links and medium preferences | 215 |
| [vector-studies.json](vector-studies.json) | Illustrated guide with a standalone editable SVG | 71 |
| [pairs.json](pairs.json) | Two guides compared through an observation, a trace on each image and a suggested combination | 50 |
| [lexicon.json](lexicon.json) | A Getty AAT research term with its English scope note, parent path and persistent link | 6,030 |
| [connections.json](connections.json) | A term linked to one museum work through the indicated metadata field | 234 |
| [objects.json](objects.json) | A museum record with image path, direct object link, rights, credits and locally calculated color and tonal measurements | 601 |
| [posters.json](posters.json) | An adjustable poster composition attached to an existing guide | 3 |
| [lessons.json](lessons.json) | An interactive study attached to an existing guide | 3 |
| [media.json](media.json) | A medium with guidance and a test question | 4 |

The index comprises 1,024 style and school records, 469 image-making entries, 417 motifs, 130 craft entries, 888 visual arts entries, 450 graphic design entries, 715 materials, 1,442 architectural entries and 495 color terms. It includes period and regional headings. Ten exact names occur both in the index and among the guides. The 215 guides include 84 interpretations on image sheets, 71 original vector drawings and 60 close studies of objects. Twelve of the object studies include a diagram and a border. These illustrated interpretations stay with the parent guides. The 234 illustrated index links are research leads. There are 702 alias assignments covering 691 distinct case-insensitive strings. The fifteen composition models produce 860 single-guide surface previews. The library stores no generated mixes in these totals. A user's mixes live in their own browser.

The core files use UTF-8 JSON. A stable key joins a guide to its artwork and a term to an object. The guide palette order is ground, text, accent, secondary. The renderer may adjust foreground values for contrast. Museum colors are six clusters from sampled web-image pixels in descending frequency. The edge array estimates row-to-row brightness change in each vertical third of the image. The artwork, its mount and the photographic backdrop all affect those measurements.

## Design index

For museum objects, keep the wording that qualifies an artist’s name on the linked collection page. For example, “Workshop of” describes a different relationship than a direct artist credit. Check the byline beside the object title, even when the structured record lists a single artist. Preserve the name, the museum’s collection credit and the accession. Check the work in Explore and in the Mixer’s downloaded Markdown brief. The regression cases in [the catalog test](../tests/catalog.py) use accessions so each source can be checked again.

For a work with several names, check the role beside each name and the words that connect them. Preserve “or” for alternative attributions. Keep the person who designed a chair distinct from its maker. A publisher’s address can contain commas, and one credit may already name both publisher and printer. Keep these entries intact. Leave an unspecified role open. When a biography conflicts with the work date, use the listed names and roles without adding a lifespan. On [the 1806 botanical plate](https://www.clevelandart.org/art/2005.337), the dates listed for the publisher begin after the plate appeared. Compare the detail view with both downloaded brief formats.

Keep the museum’s display date and numeric index values separate. [Rings and Bracelet](https://www.clevelandart.org/art/1916.193) displays the 1800s. The [structured record](https://openaccess-api.clevelandart.org/api/artworks/96208) starts its interval in 1750. For an unqualified century from the 1500s through the 2000s, the library uses the printed century for filtering and grouping. If the numeric endpoint falls outside that century, its first year is a sorting key only. Leave ranges and qualified dates intact. Verify both directions with [the museum date test](../tests/museum_century.py).

For an individually reviewed museum work, add an `alt` description of visible features to its record in [objects.json](objects.json). Use `wholeCard: true` for an Explore card when cropping hides an essential edge. Keep the original title, credit, license and source. Inspect the phone and desktop cards both at rest and on hover, then open the full work. Other records use their titles and the default crop.

Keep [the vocabulary](lexicon.json), [the connections](connections.json) and [object records](objects.json) separate. A connection cites one work and one field. Use `technique` for the medium, `title` for the work’s `name` or `culture` for `place`. Check the wording against the museum record. Each work currently has at most one connection. Shared language alone cannot establish the attribution of an object.

The [opening selection](index-picks.json) lists six linked term keys in display order with crop positions. Run `node tools/gallery.cjs --missing` with Sharp for new thumbnails or regenerate covers for crop changes. Check [the previews](../assets/index) against their CC0 sources and retain the credits on the object records.

Run `node build.js` after editing these files. Commit both `data.js` and `terms.js` when changed. The former contains counts, categories, selected works and reverse links. The latter contains the searchable terms with connections and loads on first use. Both carry the same content identifier. Keep both beside the HTML files for local use. Run `python tests/research.py` and verify each match highlights the right words.

## Add a guide

1. Append one row to [additions.txt](additions.txt) following the header. Give it a new lowercase key made of letters, digits and hyphens, four six-digit hex colors without the hash, an existing font category, and one or more medium letters. Use w for website, m for mobile, d for desktop and p for PDF. Include a credible reference and record any material rights conditions.
2. Add a row with that key to [directions.txt](directions.txt). Row order determines the first gallery appearance. Use an existing layout, an era cue, a density from 1 through 3, lowercase qualities and materials separated by spaces, and a practical exercise. Leave the artwork field blank for a code-drawn motif. Add a matching case to [motifs.js](../motifs.js) using its existing SVG primitives. For an original four-panel WebP, put it in assets/plates and write its sheet number followed by a quadrant digit from 1 through 4 in reading order. The current sheet renderer labels these as AI illustrations. Update the art kind and credit logic in [build.js](../build.js) for other media.
3. Add an introduction in [profiles.json](profiles.json) for each illustrated or vector guide. Then run `node build.js`. For a new photograph or illustration, regenerate the visual measurements as described below and build again at the project root. Inspect the new entry, its reference, the narrowest preview and the exported brief. Run `python tests/catalog.py` and `python tests/check.py` with Python Playwright and its Chromium installed. The browser check writes local receipts under the ignored verification folder.

For a close study, add a single row to [studies.txt](studies.txt) using the header and an existing object. Choose a detail at x and y percentages, describe what is observable, and mark the creative application separately. The turn field links to a contrasting or related guide, including one later in the file. The generated palette comes from the object unless the last field supplies four six-digit hex colors separated by spaces. Use an interpreted palette when a mount or surrounding wall overwhelms the subject. The app labels these choices and retains the original sampled colors on the object record. Ancient is a search cue for works dated before 500 CE. Sorting by date uses the museum’s numeric start year, which may represent a range. Consult the record for the supplied date.

### Style profiles

[profiles.json](profiles.json) supplies 153 short visual explanations. The 60 museum guides lead with their observation from [studies.txt](studies.txt). Describe something a reader can see in this interpretation. Keep the action to take in the rule and reserve the practice task for the exercise. The build requires one introduction per non-museum guide. Do not add example products to the catalog as historical sources.

[profiles.js](../profiles.js) assembles the gallery and suggested connections. Use a separate motif for the book where one exists. Use the original image for the sleeve. Check the spine, title length and correct source crop at large and small sizes. A studio link should say what the visitor can do there.

### Illustrated discipline pilot

[disciplines.json](disciplines.json) lists illustrated uses in Graphics (65), Interiors (18), Physical objects (62) and Painting (15). Each record has a guide `key`, a short picture `title` for small cards and a `note` describing what to notice. Check the actual picture before adding a use. A reference to a room, a material or a manufacturing process in the text alone does not qualify. An absent label means unknown. Keep the guide's preferred output formats in `best`.

Each application opens the guide artwork or museum source by default. For a different picture, set either `example` to a role from [examples.json](examples.json) or `scene` to a named 3D view from [profiles.js](../profiles.js) with the same WebP basename. Choose the discipline that best explains the picture. The matchbox label uses the gap under the frog to make a small graphic legible. The accordion card uses its folds to mark the path of a word. The folding route card sets each stop on a separate panel. Keep each guide once per discipline. Reuse the picture's existing credit. This selection adds no new works.

Check a visible decision in the picture. The Synthwave skate carries an invitation. A solid strip separates the time from the grid, so this example belongs in Graphics. In Neumorphism, the timer case frames a display and two controls, which makes it a physical example. In Graphics, identify a message and how the layout conveys it. In Interiors, find a room, passage or installed arrangement that makes the use of the space clear. In Physical objects, inspect a complete form or a design fitted to that form. In Painting, distinguish museum works cataloged as paintings from original digital studies showing how to apply a painting technique. Keep the source classification and the study credit intact.

Of 215 guides, 162 have illustrated applications and 53 remain unclassified. The example can make the use clear even when the cover does not. In Future Noir, the night street sets the scene. The Adapt example shows how a bus board distinguishes the next arrival. In Pulled Paste Paper, choose Repair to see how the book binding determines where the title fits. Recheck coverage, the independent expected sets in [the pilot test](../tests/disciplines.py) and the linked examples whenever those sets change. Run `node build.js`, then `python tests/disciplines.py`. Exercise the picture and Back from Explore, Directory, Moodboard and Catalog. Check a narrow screen, an empty intersection and a handoff to Grid.

### Five examples in a profile

Each entry in [examples.json](examples.json) belongs to an existing guide key. Start with a short, visible design choice in `rule`. Include the set’s `credit` and `rights`. The `examples` array contains five records in this order.

| Key | What to show |
| --- | --- |
| `anchor` | A clear first reading of the rule |
| `variation` | A second interpretation with a different surface or setting |
| `transfer` | The same decision in another medium |
| `miss` | A deliberate near miss that breaks the rule |
| `repair` | A correction at the same scale, with the same crop and subject |

Each record needs a `key`, `title`, `alt` description and `caption`. Describe the picture in the alt text and explain an observable effect in the caption. An individual `credit` or `rights` value overrides the corresponding set default. Distinguish original drawings from generated illustrations. These are teaching examples and stay separate from the source works and guide counts.

Export still images without EXIF or XMP metadata. Keep an untouched master separately. Check the complete set at thumbnail size and verify legibility on a phone. The catalog check rejects duplicate samples across guides, unlisted files and animations.

Edit the JSON source and run `node build.js` to create the small `notes.js` file beside each set. Include it with the pictures. The build also writes the short rule and a version for those notes into `data.js`. Never edit the generated notes by hand. Keep measurements, reading order and any intentional mistakes explicit. Distinguish a graphic simulation from an observation about a physical object.

For a dense grid, high-contrast stripes or a tight repeat, check the whole set at both full size and thumbnail scale. If the pattern dominates the picture, add the guide key to [example-text-first.json](example-text-first.json), following the examples of Op Art and Geometric tile study. This list controls the opening description in the gallery and any discipline thumbnail that uses a gallery picture. Check the corresponding expectations in [the examples test](../tests/examples.py). Keep the description useful with the picture hidden. In Filet Lace, check that the cup handle and hanging loops are described before anyone chooses Show pattern. Test a shared link, moving between examples, hiding the pattern and reloading on a phone-width screen.

Put five distinct landscape WebPs in [assets/examples](../assets/examples) at `<guide-key>/<key>.webp` with a 3:2 aspect ratio. Keep these keys stable for public links such as [the Art Deco near miss](../index.html#style/art-deco/example-miss). Run `node build.js`, then `python tests/catalog.py` and `python tests/examples.py`. Run `node tools/example-proof.cjs` for an offline contact sheet in `_local/verification/example-review.html`. Hide labels for a thumbnail pass. Reveal the notes to check the alt text, credit and rights. Expand **Check alignment** and move the divider with the arrow keys. Compare the last pair at phone width and full size. Confirm the same details line up, each caption describes the final picture and every displayed credit and reuse notice is correct.

### Review a gallery before publishing

Run `python tools/gallery_intake.py --preview` after building. Open `_local/verification/gallery-intake/index.html` offline and jump to a changed guide. Check its pictures at phone size and open the full-size files. Match every title, caption, description and credit to the visible picture. Check small lettering and numbers, especially when only one feature changes. Keep the uncropped master outside the public directory.

The preview joins the authoring records into a private `inventory.json`. A picture has one stable ID made from its guide key and role. The inventory includes a content hash, dimensions, credit, reuse note, alteration and focus boxes in percent. A full frame is the default. Linked records keep their source terms and direct URLs. Different references to the same source are grouped together. A link grants no permission to copy a picture. Resolve uncertain rights or keep the reference link-only.

After review, run `python tools/gallery_intake.py --record` and inspect the diff of [gallery-review.json](gallery-review.json). A record binds the review date to both the actual file and its description. A changed file, caption, focus box or source requires a new preview. Unchanged entries keep their dates. Use `python tools/gallery_intake.py` for a read-only check and `python tests/gallery_intake_check.py` for rejection cases. The register covers the five-picture galleries and their linked evidence. The checks verify identity and completeness. They cannot certify ownership, historical accuracy or visitor comprehension.

### Follow one picture from a source to a profile

Start with [The ticket office](../index.html#style/art-deco/example-anchor). The goal is to make a specific comparison possible. Trace the two stepped sides of the cinema roof, then check where the ticket booth sits.

1. In [example-details.json](example-details.json), find `art-deco` and its first evidence entry. The [Met record for Paul T. Frankl’s Skyscraper](https://www.metmuseum.org/art/collection/search/482533) is a link. The observation describes uneven steps in a bookcase. The relation explains the change to matching steps on the cinema. Keep the source, rights and `linkOnly` flag together. The source photograph stays off the page.
2. In [examples.json](examples.json), follow `art-deco` to `anchor`. This is a separate [AI-generated cinema](../assets/examples/art-deco/anchor.webp). Its credit overrides the group credit. Check the caption against the light above the booth and the alt text against the whole scene. In the detail record, `[13, 1, 74, 51]` marks the roof by left edge, top, width and height as percentages. The marker adds no new picture.
3. From a clean checkout, run `node build.js` and `node tools/gallery.cjs --markdown`. The build joins these records in [the notes for Art Deco](../assets/examples/art-deco/notes.js). Check the entry in [the catalog](gallery.md) and run `git diff --exit-code`. Rebuilding unchanged sources should produce no tracked changes. Make changes in the authoring records.
4. Open the profile offline, select the first picture and inspect the roof marker. Step to the program in the near miss, then the repair. Find the 17.30 showtime in each. Check the changing descriptions and the source links. Try the same path with the keyboard at phone width. For a changed set, follow the review steps above before recording it.
5. Run `python tests/gallery_intake_check.py`, `python tests/guided_examples.py` and the complete `python tests/verify.py`. The intake test removes the evidence from a temporary copy. That copy must fail even with all five local pictures intact. A source with an embedded image also fails. New examples need a plain description of the visible change in the [changelog](../CHANGELOG.md).

See [architecture](../ARCHITECTURE.md) for the owners of the build, profile and export code and [project instructions](../AGENTS.md) for the release checks.

### Reading and comparing an example

For a reviewed teaching set, add one record under its guide key in [example-details.json](example-details.json). Regenerate with `node build.js`. The detail record travels with those five captions. The optional [interactive drawings](../controlled-studies.js) load only when a comparison is opened.

- Give `details` three regions. Each has a role, short label, observation in `note` and `box` with left, top, width and height in percentages of the entire picture. Keep markers off the words they identify. Multiple regions can belong to the same image.
- Match `reading.role` and `reading.title` to one picture. Supply a text equivalent for that question. The `task` contains an exercise, a specific answer in `check` and a separate transfer to a different format.
- Use `context` for the kind of study, setting, limits of interpretation, ingredient and practical advice. Keep the source date separate from the date or imagined setting of a fictional design.
- In `evidence`, identify the work, creator, institution and date. Use a direct HTTPS source. Include the rights note and a terms URL when known, otherwise use null for that URL. Keep `linkOnly` true. Distinguish the documented observation from the relationship to an example in the library. Do not import the source image into a teaching record.
- A comparison changes one variable. Give both states independent descriptions, keyboard access, a visible text alternative and a simulated or fictional label where appropriate. A crop, highlighted area or alternate setting does not add a new picture to the gallery.

One guide may have multiple drawings in [controlled-studies.js](../controlled-studies.js). Register the first with the guide key. For an independent subject append `-2`, `-3` and so on. Isolate the one thing that changes, write an accessible description for each state and check the narrow layout. Update the expected counts in [the guided checks](../tests/guided_examples.py). A new state does not add a new work.

### Describing an illustrated cover

[Cover notes](cover-notes.json) describe each visible panel from the original illustrated sheets. Give every sheet-backed guide a distinct `alt` entry. Read the visible crop, include key lettering where it matters and describe the relationship the guide teaches. An optional `type` note replaces the default guidance with a specific task. The build checks the set of keys and duplicate descriptions. Vector and museum guides keep their own credit and description paths.

### Worked examples

A working application follows one concrete decision across four formats. Keep these fictional exercises independent of the visitor's project. In [worked](worked) use the existing guide key with `content.json`, `stage.html`, `layout.css` and `interact.js`. The guide needs a record in [example-details.json](example-details.json). The builder checks the key, displayed name, copy, four guidance strings, script syntax and self-contained document. The markup, CSS and script are reviewed source code. Keep them free of external resources and storage. Use a prewritten sample and explain which choice the printout carries.

[The template](../tools/worked.html) handles keyboard switching, the challenge control, print and return. Supply a `refresh()` function. Use the selected mode (`w`, `m`, `d`, `p`) and the challenge checkbox without resetting the selection. Preserve reading order, visible focus, a text alternative and credits. Keep the printed example useful on paper. Review A4 and narrow screens.

Run `node build.js`. [The compiler](../tools/worked.cjs) produces a standalone `worked.html` and a matching `download.js` in the guide's example folder. Local file links can open instead of saving in Chromium. The local download action reads the companion script only on request to save the same document. The hosted page downloads the HTML directly. Both files must travel with the folder. [The download test](../tests/worked_examples.py) opens a real saved copy offline and checks the selection and printed page count. Add a nondefault case there for every new study.

### Three-dimensional examples

The Radio, Sconce and Fabric views are original renders in [assets/transfers](../assets/transfers). They illustrate existing guides and do not change the catalog counts. The wall light has separate brass and graphite renders. The radio uses a grayscale view of the same image. Its dial and the fan drawing are stylized motifs. The cloth uses the downloadable repeating pattern.

The [fern source](https://clevelandart.org/art/1993.45) is Henry Bradbury, Bradbury and Evans, *Ferns of Great Britain and Ireland: Polypodium Phegopteris*, 1855–1856, nature printing. Cleveland Museum of Art, Gift of Robert Hershkowitz in honor of Evan H. Turner, CC0. The textile reinterprets the three stems. The drawing, repeated sprigs, fabric and studio scene are original. Preserve the source credit in both the profile and the tile description.

Use [profiles.js](../profiles.js) for view labels, trace coordinates, public example keys and the source association. Keep the example key unique within a guide. A copied link can include an example or alternate view. Keep tracing, filters and project content private. The 3D examples filter uses the primary scene of each study. Color, contrast and other guide filters continue to describe the guide artwork.

### Inside the mix

[Recipe studies](recipe-studies.json) connect three guide records to the [illustrated recipe](../cutaway.js). Keep the name of the visible part, ingredient role, observation with the part on, question with it off, transferable rule and exercise together. Confirm the linked source by opening the relevant page. Describe one visible choice and separate it from our interpretation. The build puts this source first in each guide and keeps its note with exported briefs.

Draw the plates with fictional content. The letters follow reading order on the mobile screen. Recipe keys still follow Mixer order. Check the fixed illustrations on paper and the interactive proof with one layer at a time before changing either.

### Museum comparisons

Pair two distinct close studies in [pairs.json](pairs.json). Set each guide’s turn to the other and give both an interpreted palette. Use the first key for navigation. Mark the pair with `"diagram": true`. Write the observations from the visible 3:2 covers, then add trace paths as described below. Compare features you can point to in the objects. Avoid implying a historical connection.

In [diagrams.js](../diagrams.js), draw an original 300 × 200 reduction for each object, describe its main shapes and design a separate 600 × 40 border for use above the project title. Use the current color tokens for the border and the study palette for the diagram. The downloadable SVGs include attribution and the [MIT license](../LICENSE). Inspect each image at 0%, halfway and 100%. Check the two objects against the original museum records. Extend [the browser checks](../tests/objects.py) with both guide keys and update the pair count in [the catalog checks](../tests/catalog.py).

### Add an editable illustration

To examine the decisions behind a drawing, open its SVG in a vector editor. Hide the `pierced-back` group on the [Gothic Revival chair](../assets/vectors/gothic-chair.svg) or the `cut-plane` group in the [architectural cutaway](../assets/vectors/architectural-cutaway.svg). Compare the [porcelain jar](../assets/vectors/imari-porcelain.svg) with and without the `vermilion` group. In the [grisaille study](../assets/vectors/grisaille-gold.svg), hiding `gold-leaf` reveals a gray leaf underneath. Each drawing is an original interpretation. Its guide links to the museum record that informed it.

For a second group of studies, hide `canvas` to trace the [tubular frame](../assets/vectors/tubular-seating.svg). Remove `alignment` from the [exploded compass](../assets/vectors/exploded-axonometric.svg) to check whether the five parts still line up. The [broadside](../assets/vectors/wood-type-broadside.svg) uses original letter outlines. Hide `measure` to remove the side guides. In the [monochrome editor](../assets/vectors/desktop-patterns.svg), hide `screen-tone` to check whether the lock and selection still read.

Run `python tests/illustrations.py` to verify these illustrations, their source links, related guides, all four preview formats and offline downloads.

1. Add a record to [vector-studies.json](vector-studies.json) with the guide fields, a specific typography recommendation, a material note and observations tied to named sources. Use a unique lowercase key of letters, digits and hyphens. This record stands alone. Keep it out of additions.txt and directions.txt.
2. Save an original self-contained 900 × 600 SVG in [assets/vectors](../assets/vectors) under the same key. Give it a title, a descriptive `desc` and a metadata element containing the [project license](../LICENSE) for an original contribution under those terms. Use only the drawing elements accepted by [the catalog checks](../tests/catalog.py). Keep fonts portable. Test the standalone file for text changes and clipping. No scripts, event handlers or external resources.
3. Run `python tools/vector-covers.py` from the root with the test dependencies. Chromium renders the thumbnail and measures the 108-pixel sample. Check the WebPs and [vector-assets.json](vector-assets.json) for the expected changes. The hashes detect stale artwork or covers. Existing museum and image-sheet measurements are maintained separately in vision.json.
4. Run `node build.js` and `node tools/gallery.cjs --markdown`. Commit the authored files and generated changes together. The lazy export kit carries a copy of each drawing so that downloads also work when opening the app from disk.
5. Optionally add a comparison in [pairs.json](pairs.json). For a vector comparison, the first key identifies the drawing and the second key names a related guide. Choose one observable connection, give each image a reading and draw an SVG path over its 300 × 200 frame. Use one digit per role in typography, material and structure order. Zero chooses the first image and one chooses the second. A pairing describes a visual relationship without assuming historical influence. Check both images in a browser at phone and desktop sizes.
6. Run `python tests/verify.py`. Check titles and counts in the README, gallery, library metadata and browse page. Inspect each pair, its reference, name searches, exported brief and standalone prototype. Recheck all three library views.

### Value studio

Each [three-tone drawing](values.json) shares a key with a [museum study](studies.txt). Choose a CC0 painting or drawing without another study. Match the width and height of its full WebP. Write a question for the artist. Use three colors in order from dark to light and choose one by index as the ground. Each of three cumulative passes needs a title, an instruction and ordered pairs of tone index and SVG path. Use absolute coordinates. A compound path uses even-odd fill. Draw overlapping shapes as separate paths.

The three values are an editorial reading of the work. The area estimates rasterize the drawing at 180 pixels on the long edge with one channel per tone, then round the shares to a total of 100%. Thin details can round to zero. The museum image remains separate. The practice brush stores points in the same coordinate system. The SVG groups the passes and the added marks separately.

Run `node build.js`, `node tools/gallery.cjs --missing` and `node tools/atlas.cjs` with Sharp for new guides. Check the full image, gallery crop, three passes and view at the halfway divider. Keep the six interpretations in the museum study count. The drawing, passes and sketches add no separate works.

### Find by image

Each [example](details.json) points to an existing CC0 image in [the object catalog](objects.json). Give it a stable short ID, a title, an initial lens (`hue`, `form` or `grain`) and two distinct regions. Each box gives left, top, width and height as percentages of the full picture. The first region opens with the example. Write a short observation about what is visible in each frame. Check both frames against the original image on a phone and desktop. Preserve the object link and credit.

Run `node build.js` and `node tools/details.cjs` after editing. The latter bundles the original WebP bytes so a tab opened from disk can sample pixels. The extra bundle loads on demand when someone tries a public example. Run `node tools/details.cjs --check` to check the bundle and `python tests/finder.py` to exercise it offline.

The frame and the library use 108 × 108 samples for light and edge comparisons. Palette matching weighs vivid colors and large differences. A single picked color uses the closest available swatch. In mixed results, the first twelve positions make space for at least one guide in each group of three when available, except in single-color mode. The source and its paired guide are omitted for public examples. A local reference can match its own catalog entry.

### Vessel studio

The six [vessel profiles](vessels.json) pair original outline drawings with [museum studies](studies.txt). The row key links the two records. Keep visual observations and the reference credit with the guide. Describe differences between interpretation and source, such as the missing handles on the cup. The modeled dimensions, wall, interior and glazes are design choices. No physical measurements are inferred.

Each profile contains ordered height and radius pairs in thousandths of the proposed height. Height runs from 0 at the foot to 1000 at the lip. Five stations locate the width controls. Enter the starting height in millimeters, the finish key from [the geometry module](../vessel-shape.js) and an even rib count from the studio's menu. A section passes through opposite rib crests. The closed mesh and image share one outline. The model omits applied decoration and handles.

After changing a profile, run `node build.js`, `node tools/gallery.cjs --vessels` with Sharp, then `node tools/atlas.cjs`. Check the half-width outlines against the whole photographs in Directory and run [the vessel tests](../tests/vessels.py). Keep a fresh count of the studies, guide links, exports and tool filters.

### Bindery

The [six decorated papers](../directory.html#view?set=guides&Family=Decorated+papers) have a `bindery.tip` and three visual comparisons. The [paper drawings](../tools/bindery.cjs) are original interpretations. The first pair compares spot and combed marbling using [Lady Margaret Hall Library](https://libguides.bodleian.ox.ac.uk/lmh/bookbindings). The second draws on [the Folger conservators’ examples](https://www.folger.edu/blogs/collation/a-closer-look-at-paste-papers/). The last links to the printed and gilt papers shown by [Watson Library at The Met](https://www.metmuseum.org/perspectives/decorated-paper). The historic objects and their images stay with their institutions.

Run `node tools/bindery.cjs` to rebuild the six editable SVGs, then follow the [vector cover steps](#add-an-editable-illustration). After any change to the covers or guide order, run `node tools/atlas.cjs` with Sharp available. The [jacket editor](../bindery.js) uses millimeters for both types of output. Check all three comparisons, the scale bar, the alignment of fold marks, the six full-bleed swatch pictures and the jacket crop on both paper sizes.

### Signal systems

The [six guides](../directory.html#view?set=guides&Family=Signal+systems) use the same authoring records as other vector studies. Their original drawings come from [signal-art.js](../signal-art.js). The [editors](../signals.js) supply the same data to two renderers. The first key of each pair identifies the editor. Append `/edit` after the three ingredient digits to open it directly. Example [draw a ridge](../index.html#pair/punch-card/101/edit).

1. Edit the shared artwork source and the corresponding guide records. Keep the caption specific to the actual drawing, including user edits. The bulletin is a visual study of mosaic cells. The card is a simplified twelve-column teaching device. Neither file is an encoding for historical hardware.
2. Run `node tools/signals.cjs` before `python tools/vector-covers.py`. Then run `node build.js`, `node tools/gallery.cjs --markdown` and `node tools/atlas.cjs`. Update the relevant script versions and rebuild the HTML. The verifier checks all six originals against the renderer.
3. Check the traces on the unedited pictures. Use [the signal tests](../tests/signals.py) to exercise the editors, standalone SVGs, CSV and local clock. Compare short and long destinations. Check 23:59 followed by 00:00. The destination is limited to eight letter, digit, space or hyphen tiles. Keep the draft out of links and saved project data.

### Print Room

The [six printable guides](../index.html#print-room) use the same 900 × 600 illustrations as their detail pages. Each `printRoom` record supplies `inks` in the drawing's dark, paper, accent and secondary order, a color-independent `description` and a short `tip` about composition. Use all four guide colors. In the SVG, mark the two text slots with `data-print="title"` and `data-print="caption"`. Set `data-width` to the available drawing units. Place the font attributes on each text node. Repeated shadow layers need identical words.

Use [the Print Room checks](../tests/printroom.py) to exercise filters, custom text, downloads, keyboard navigation and small screens. Review all ink sets with short, accented and long titles. Check the saved HTML offline and in print preview. The program fits lettering with system fonts and leaves the rest of the illustration fixed. The ink order and contrast need visual review for each drawing.

### Open layers

The layer viewer is available for 30 editable illustrations. To add one, put three pairs of label and observation in the guide’s `layers` array. In the corresponding SVG, assign the groups `study-1`, `study-2` and `study-3` in that order. Give each group an `aria-label` matching its guide label. Keep the groups independent. Leave the permanent ground, title, description, license and shared definitions outside them. The order becomes part of shared links. Include a comparison in [pairs.json](pairs.json) with the layered guide first.

A link like [the screen without its flowers](../index.html#layers/rinpa/101) shows the first and third groups. The new file contains only the visible groups and the permanent ground. Check the drawing with each group removed and isolated. An isolated layer needs to teach a recognizable decision. Run `python tests/layers.py` to check filters, links, the slider, narrow views, offline use and downloads.

### Interactive studies

The three pilots use [lessons.json](lessons.json). Each key matches one guide. Include an accessible description of the illustration, three presets, a labeled slider with minimum, maximum and initial value, three details with percentage coordinates, a deliberate error and its repair, source links with specific observations and a transfer to each of the four media. Use role 1 for material and color or 2 for structure. Keep original artwork separate from documented examples. A citation links to the source and grants no permission to copy its artwork.

Add a renderer in [plates.js](../plates.js) and controls in [lessons.js](../lessons.js). The saved SVG uses the same geometry as the study. It includes the active observation and source links in its description. Keep SVG downloads self-contained, with no scripts or remote assets. Run `node build.js`, then cover the controls, exported document, device widths, keyboard use and Mixer transfer in [the browser checks](../tests/lessons.py). A study extends its guide without increasing the collection count.

### Poster Bench

The three [poster records](posters.json) extend existing guides without changing their covers or counts. Each pairs an original illustration with a structural decision, a scale with named endpoints, a trace, a failure and repair, a new application and observations linked to sources. The sources inform the studies. No artwork from them is embedded. The project’s MIT license accompanies the drawings. The existing Print Room uses a different set of fixed illustrations.

Keep the order of [composition.js](../composition.js) settings stable. A [settings link](../index.html#compose/wood/1-52-62/color/trace) starts with the guide to show first. Its three values always give the zero-based grid column, inward bend and foreground adjustment in that order. Use `color` or `mono`, then optionally `trace`, `platform` or `night`. The last two can append a guide key for a closer view. Leave project copy, draft lettering and test errors out of links.

The screen, editable SVG, raster export, station scene and printable sheets use the same geometry. Keep all SVG identifiers unique within the combined scene. Use portable fonts and test the longest words on each layout. Check foreground silhouettes against the lettering, the caption against the frame and the long axis against the grid. One ink is a tonal study. Low light is a visual approximation. Neither predicts a specific printer or installation.

### Night Archive

[The cabinet renderer](../drawers.js) arranges the museum records in catalog order. A drawer has six fixed addresses, A1 to B3. The final drawer shows empty mounts for unused positions. The color strip takes the largest chroma in OKLab from each sampled palette. Four suggested relatives come from the nearest palettes in different drawers. Color matches are visual observations. The historical and institutional evidence stays on the credited object records.

The [study](../catalog/lessons.json) uses fictional insects. The live museum preview, sample survey and working project each keep their own selection. Only the working project transfers to Mixer. A structure key such as `cabinet~archive~24` records the lining (`velvet`, `archive` or `daylight`) and an integer from 12 through 100. Apply this percentage to neighboring artwork only. Do not include pins, searches or project data in a link. A museum work link can append its public object key to the study settings.

Keep the [shared navigation](../studio.js) and [exported runtime](../export.js) in sync. Instantiate only one six-place drawer at a time. Retain all records, credit and addresses in the standalone outputs. Run [the register checks](../tests/drawers.py) for arrow keys, lighting, focus return, color index links and PDF page count.

### Folded programs

[The program renderer](../program.js) draws an original cover, ticket and two inner panels from the current project. Each sheet holds six records in reading order. The outside places the ticket on the left. Keep the print file script-free and arrange all its sheets in outside / inside pairs. Mark shortened text in both the preview and print instructions. The deliberate off-axis mistake stays in the teaching plate.

A configured structure such as `art-deco~seaside~3~color` belongs in the third slot. Its other segments are the cover (`gala`, `seaside` or `matinee`), an integer from 0 through 6, and `color` or `mono`. Resolve it with `mixItem`. The underlying guide remains `art-deco`. On digital proofs, mirror the profile around the title and let one ink use the text color for both outlines. The typography, material and optional fourth palette keep their independent settings.

Run [the program checks](../tests/programs.py) and inspect the two faces of the folded PDF, the cover, a narrow spread, the live editing preview and the mixed prototype with a Risograph edition.

### Ink editions

[The field card and plate generator](../ink.js) reads the same three pairs as [the teaching illustration](../plates.js). It draws text once on a stationary plate. Shared registration crosses sit outside the moving group. The composite simulates overprint with multiply blending. The deliberate double-type mistake and the teaching plate visibility switches stay in the exercise.

A configured material key has the form `riso~dune~-10`. The middle segment must be `lagoon`, `dune` or `reef`. The final segment is a canonical integer from −20 to 20. Keep this key in the second slot only. Resolve ingredients with `mixItem`, which returns the underlying guide plus the edition’s ink values and offset. The catalog lookup `item` continues to return only actual records. Regular `riso` recipes remain valid. Do not count configurations as guides or create separate cover images for them.

Use [the browser tests](../tests/editions.py) for colors, registration, type, zoom, download, media, local storage, shared settings and recovery. Check both a single three-sheet PDF and the four-up series. Keep SVG and HTML exports script-free for these print sheets. The independent project preview uses the existing interactive prototype export.

### Guide covers

After rebuilding guide data, run `npm install --no-save --package-lock=false sharp` and `node tools/gallery.cjs` from the project root. Sharp is needed only for this authoring step. Use `node tools/gallery.cjs --missing` with Sharp to create covers for new records while preserving existing images. To rebuild only the illustrated directory, run `node tools/gallery.cjs --markdown` without Sharp. The full generator crops the original panels and museum images into [guide covers](../assets/covers) and writes the [illustrated directory](gallery.md). Each thumbnail inherits the rights of its source. For a code-drawn motif, supply a matching 560 × 374 WebP cover with the guide key as its filename. Review each crop and run `python tests/directories.py`.

### Atlas

Run `node tools/atlas.cjs` with Sharp after adding, removing, reordering or replacing guide covers. Run `node tools/atlas.cjs --check` to verify the inputs and the thumbnail sheet without Sharp. Refresh the version on the atlas-data.js script in index.html when publishing new readings, then run `node build.js`. Refresh the [example screenshot](../tour/atlas.png) when changing the illustrated path.

[Atlas](../index.html#atlas) uses one [WebP sheet](../assets/atlas.webp) for its small tiles. Each tile inherits its cover's provenance. The [data file](../atlas-data.js) records four measurements for each guide in cover order, plus the input and sheet digests. A 96 × 64 sample supplies a warm-to-cool score with extra weight for strong colors, mean brightness, brightness variation and the percentage of strong local edges.

The map repeatedly divides the longer side of a rectangle and sorts its covers along the corresponding axis. This gives every cover a place without stacking several at the same point. Coordinates are approximate. Search and filters dim pictures in place. A path chooses three distinct eligible guides closest to the quarter points between two positions. The public path stores the guide keys in order so the same five can be viewed on a different grid. This is separate from the image matching used by Drift.

### Visual measurements

[vision.json](vision.json) stores a four-by-four map of light and edge density, a six-bin edge direction histogram and texture measurements from a 108-pixel square. Color follows the guide or work palette. All cues combines these distances. Contrast prioritizes similar color with a change of composition. A bridge selects existing works near three intermediate positions in distance from the endpoints. Visual proximity is an interpretation. Cropping, framing and the photographic background affect results.

To remeasure changed pictures, install Sharp locally with `npm install --no-save --package-lock=false sharp`, run `node tools/measure.cjs` and then `node build.js`. Browser image search uses the same measurement function. No native dependency is needed to visit the app.

To add a historical example, include its documented reuse status, source URL, creator, date and credit with the web file. Connect a term only if the work gives the reader a meaningful example to study. For other museum providers, extend the attribution UI, export credits and validation together. A shared place or date alone is weak evidence.

## Provenance and reuse

- Future Noir and Desert and Ocean Worlds take their direction from published interviews about the Blade Runner and Dune films. Their drawings and examples are original and code-drawn. They contain no stills, posters, logos, title lettering, characters, vehicles or buildings from the films, and the library has no connection to the studios. Keep it that way when editing them. Film titles appear only in the credits, the notes and the search aliases.
- The seed includes the 77 local Style Atlas records. [base.json](base.json) contains only design fields, public reference paths and the four medium recipes. Builds use the portable copy.
- The image sheets contain 84 AI-generated studies in 21 four-part sheets. Forma contributors provide the original, code-drawn vector illustrations under MIT. Another 60 use details from attributed museum works. The embedded poster lettering, data, insignia and dates may be fictional. The botanical graphics are original procedural illustrations for a fictional trail. The invented examples illustrate design choices. Historical claims rely on the linked sources. The worked projects are demonstrations. Clear any third-party rights needed for a real release.
- Contains information from the [Getty Art & Architecture Thesaurus](https://data.getty.edu/vocabularies/docs/) made available under CC0, consulted December 2026. [Source table](https://www.getty.edu/research/vocabularies/static/aat_full.csv). Selected English terms, paths and notes retain the vocabulary's descriptions. Group assignments and exclusions are editorial. Current research may supersede historical terminology.
- Museum data and web images come from [Cleveland Museum of Art Open Access](https://www.clevelandart.org/open-access) and [its collection feed](https://www.clevelandart.org/open-access-api). Only records with CC0 status and a web image were used. Local WebP copies are re-encoded with embedded metadata removed. The record keeps the supplied credit and object link. Guide-to-object color similarities use symmetric nearest-color distance in OKLab with reduced lightness weighting. Index-to-object links connect related wording in titles, materials or cultural context. Neither kind of relation asserts lineage or museum endorsement.
- The fonts came from Fontsource packages with their original license texts in [assets/type](../assets/type). Reference links retain their own terms. Copying a brief does not confer rights to an external work.
- Additional reference paths include [the Natural History Museum’s entomology collections](https://www.nhm.ac.uk/our-science/services/collections/entomology.html), [Moog’s instrument manual](https://cdn.inmusicbrands.com/Moog/Model%20D/Minimoog_Model_D_Manual.pdf#page=15), [the London Transport Museum library](https://library.ltmuseum.co.uk/portal/Default/en-GB/RecordView/Index/106), [Anna Atkins at The Met](https://www.metmuseum.org/art/collection/search/285421), [Chronicling America](https://www.loc.gov/collections/chronicling-america/about-this-collection/), [CARI](https://cari.institute/aesthetics/cassette-futurism) and the [Game UI Database](https://www.gameuidatabase.com/). These are external research links.

## What to test with people

Give a new visitor five minutes with a vague brief. Record when they can name five distinct directions, which visual decision made each distinct and whether they can move one into their real content without help. Then ask them to find a named record in two previews, read its credit on paper and reopen their saved mix on another day. Capture failures and the reasons for rejecting a suggestion. Automated tests verify product behavior and cannot answer those questions.

The four [graphic editors](../assets/graphics/) include five illustrations each, their source links, usage terms and the input and setting in downloaded HTML. Keep each editor with its guide. Run `python tests/graphic_studies.py` after changing them.

The three [Digital culture editors](../assets/culture/) contain original SVG drawings. Keep the waiting room matched in the two guides. Test all three with `python tests/culture.py`.
