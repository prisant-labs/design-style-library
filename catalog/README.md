# Forma catalog

Open [Forma](../index.html) directly. The app and its browser storage work locally. Keep the directory together. The [tour](../tour.html) includes working examples.

## What a record means

| File | Unit | Coverage in this edition |
| --- | --- | --- |
| [guides.json](guides.json) | An authored design interpretation with a visual study, decision, type guidance, variants, pitfall, exercise, reference links and medium preferences | 120 |
| [lexicon.json](lexicon.json) | A Getty AAT research term with its English scope note, parent path and persistent link | 6,030 |
| [connections.json](connections.json) | A term linked to one museum work through the indicated metadata field | 234 |
| [objects.json](objects.json) | A museum record with image path, direct object link, rights, credits and locally calculated color and tonal measurements | 601 |
| [lessons.json](lessons.json) | An interactive study attached to an existing guide | 3 |
| [media.json](media.json) | A medium with guidance and a test question | 4 |

The index comprises 1,024 style and school records, 469 image-making entries, 417 motifs, 130 craft entries, 888 visual arts entries, 450 graphic design entries, 715 materials, 1,442 architectural entries and 495 color terms. It includes period and regional headings. Nine exact names occur both in the index and among the guides. The 120 guides include 84 original visual interpretations and 36 close studies of objects. The 234 illustrated index links are research leads. There are 352 alias assignments covering 342 distinct case-insensitive strings. The fifteen composition models produce 480 single-guide surface previews. The library stores no generated mixes in these totals. A user's mixes live in their own browser.

The core files use UTF-8 JSON. A stable key joins a guide to its artwork and a term to an object. The guide palette order is ground, text, accent, secondary. The renderer may adjust foreground values for contrast. Museum colors are six clusters from sampled web-image pixels in descending frequency. The edge array estimates row-to-row brightness change in each vertical third of the image. The artwork, its mount and the photographic backdrop all affect those measurements.

## Add a guide

1. Append one row to [additions.txt](additions.txt) following the header. Give it a new lowercase key made of letters, digits and hyphens, four six-digit hex colors without the hash, an existing font category, and one or more medium letters. Use w for website, m for mobile, d for desktop and p for PDF. Include a credible reference and record any material rights conditions.
2. Add a row with that key to [directions.txt](directions.txt). Row order determines the first gallery appearance. Use an existing layout, an era cue, a density from 1 through 3, lowercase qualities and materials separated by spaces, and a practical exercise. Leave the artwork field blank for a code-drawn motif. Add a matching case to [motifs.js](../motifs.js) using its existing SVG primitives. For an original four-panel WebP, put it in assets/plates and write its sheet number followed by a quadrant digit from 1 through 4 in reading order. The current sheet renderer labels these as AI illustrations. Update the art kind and credit logic in [build.js](../build.js) for other media.
3. Run `node build.js`. For a new photograph or illustration, regenerate the visual measurements as described below and build again at the project root. Inspect the new entry, its reference, the narrowest preview and the exported brief. Run `python tests/catalog.py` and `python tests/check.py` with Python Playwright and its Chromium installed. The browser check writes local receipts under the ignored verification folder.

For a close study, add a single row to [studies.txt](studies.txt) using the header and an existing object. Choose a detail at x and y percentages, describe what is observable, and mark the creative application separately. The final field links to a contrasting or related guide. The generated palette comes from the object. Its era label is a broad search cue. The museum date takes precedence.

### Interactive studies

The three pilots use [lessons.json](lessons.json). Each key matches one guide. Include an accessible description of the illustration, three presets, a labeled slider with minimum, maximum and initial value, three details with percentage coordinates, a deliberate error and its repair, source links with specific observations and a transfer to each of the four media. Use role 1 for material and color or 2 for structure. Keep original artwork separate from documented examples. A citation links to the source and grants no permission to copy its artwork.

Add a renderer in [plates.js](../plates.js) and controls in [lessons.js](../lessons.js). The saved SVG uses the same geometry as the study. It includes the active observation and source links in its description. Keep SVG downloads self-contained, with no scripts or remote assets. Run `node build.js`, then cover the controls, exported document, device widths, keyboard use and Mixer transfer in [the browser checks](../tests/lessons.py). A study extends its guide without increasing the collection count.

### Guide covers

After rebuilding guide data, run `npm install --no-save --package-lock=false sharp` and `node tools/gallery.cjs` from the project root. Sharp is needed only for this authoring step. The generator crops the original panels and museum images into [guide covers](../assets/covers) and writes the [illustrated directory](gallery.md). Each thumbnail inherits the rights of its source. For a code-drawn motif, supply a matching 560 × 374 WebP cover with the guide key as its filename. Review each crop and run `python tests/directories.py`.

### Visual measurements

[vision.json](vision.json) stores a four-by-four map of light and edge density, a six-bin edge direction histogram and texture measurements from a 108-pixel square. Color follows the guide or work palette. All cues combines these distances. Contrast prioritizes similar color with a change of composition. A bridge selects existing works near three intermediate positions in distance from the endpoints. Visual proximity is an interpretation. Cropping, framing and the photographic background affect results.

To remeasure changed pictures, install Sharp locally with `npm install --no-save --package-lock=false sharp`, run `node tools/measure.cjs` and then `node build.js`. Browser image search uses the same measurement function. No native dependency is needed to visit the app.

To add a historical example, include its documented reuse status, source URL, creator, date and credit with the web file. Connect a term only if the work gives the reader a meaningful example to study. For other museum providers, extend the attribution UI, export credits and validation together. A shared place or date alone is weak evidence.

## Provenance and reuse

- The seed includes the 77 local Style Atlas records. [base.json](base.json) contains only design fields, public reference paths and the four medium recipes. Builds use the portable copy.
- The 84 original guide illustrations are AI-generated studies in 21 four-part sheets. The other 36 guides use details from attributed museum works. The embedded poster lettering, data, insignia and dates may be fictional. The botanical graphics are original procedural illustrations for a fictional trail. Neither source is historical evidence. The worked projects are demonstrations. Clear any third-party rights needed for a real release.
- Contains information from the [Getty Art & Architecture Thesaurus](https://data.getty.edu/vocabularies/docs/) made available under CC0, consulted December 2026. [Source table](https://www.getty.edu/research/vocabularies/static/aat_full.csv). Selected English terms, paths and notes retain the vocabulary's descriptions. Group assignments and exclusions are editorial. Current research may supersede historical terminology.
- Museum data and web images come from [Cleveland Museum of Art Open Access](https://www.clevelandart.org/open-access) and [its collection feed](https://www.clevelandart.org/open-access-api). Only records with CC0 status and a web image were used. Local WebP copies are re-encoded with embedded metadata removed. The record keeps the supplied credit and object link. Guide-to-object color similarities use symmetric nearest-color distance in OKLab with reduced lightness weighting. Index-to-object links connect related wording in titles, materials or cultural context. Neither kind of relation asserts lineage or museum endorsement.
- The fonts came from Fontsource packages with their original license texts in [assets/type](../assets/type). Reference links retain their own terms. Copying a brief does not confer rights to an external work.
- Additional reference paths include [the Natural History Museum’s entomology collections](https://www.nhm.ac.uk/our-science/services/collections/entomology.html), [Moog’s instrument manual](https://api.moogmusic.com/sites/default/files/2022-11/Minimoog_Model_D_Manual.pdf), [the London Transport Museum library](https://library.ltmuseum.co.uk/portal/Default/en-GB/RecordView/Index/106), [Anna Atkins at The Met](https://www.metmuseum.org/art/collection/search/285421), [Chronicling America](https://www.loc.gov/collections/chronicling-america/about-this-collection/), [CARI](https://cari.institute/aesthetics/cassette-futurism) and the [Game UI Database](https://www.gameuidatabase.com/). These are external research links.

## What to test with people

Give a new visitor five minutes with a vague brief. Record when they can name five distinct directions, which visual decision made each distinct and whether they can move one into their real content without help. Then ask them to find a named record in two previews, read its credit on paper and reopen their saved mix on another day. Capture failures and the reasons for rejecting a suggestion. Automated tests verify product behavior and cannot answer those questions.
