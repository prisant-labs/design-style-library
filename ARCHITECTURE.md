# How Design Style Library fits together

Design Style Library is a static browser application. The checked-in HTML, classic scripts, styles, fonts and artwork work from a local folder or a web server. Node builds the catalog and shared entry pages. Python and Chromium verify them. Visitors need neither runtime.

## Follow one interaction

1. Open [Explore](index.html) or one of the three library pages generated from it. The script order in [index.html](index.html) loads the compiled collection before its consumers. Preserve that order and local-file loading when adding a dependency.
2. [app.js](app.js) reads the hash in `urlChange`, routes clicks through `go` and coordinates shared navigation, dialogs and actions. Some routes call `draw`. Editors with their own lifecycle use an `open` function. Check both entry paths for any routing change.
3. [core.js](core.js) builds lookup tables and provides shared search, similarity, thumbnail and storage helpers. [directory.js](directory.js) owns the Directory, Moodboard and Catalog layouts. [paging.js](paging.js) coordinates showing more results and returning to a list.
4. Opening a guide leads to [profiles.js](profiles.js). Previewing an ingredient and changing the active mix are separate operations. [ingredients.js](ingredients.js) resolves the recipe and [studio.js](studio.js) renders the project. [export.js](export.js) handles shared export paths. Individual studios also produce their own files.
5. For example, the painting project in [toolbox.js](toolbox.js) links to a public pass in [values.js](values.js). The studio reads that pass from the hash and keeps brush strokes in a tab-local draft. Its export menu renders the chosen SVG once for the preview and uses that same drawing for both file formats.

## Find the owning file

| Change | Start here | Regression checks |
| --- | --- | --- |
| Navigation copy, view comparison or tool instructions | [orientation.js](orientation.js), [orientation.css](orientation.css), [browse.html](browse.html) | [View and tool guidance](tests/orientation.py) |
| Tool search, goal filters or project presets | [toolbox.js](toolbox.js), [preview capture](tools/project-previews.py) | [Tools](tests/tools.py), [projects](tests/projects.py) |
| Illustrated discipline labels and links | [Applications](catalog/disciplines.json), [build](build.js), [search](core.js), [Explore](app.js), [libraries](directory.js), [profiles](profiles.js) | [Pilot](tests/disciplines.py), [search](tests/search.py), [handoff](tests/layouts.py) |
| Gallery filters or paging | [directory.js](directory.js), [paging.js](paging.js) | [Libraries](tests/directories.py), [return and scroll](tests/paging.py) |
| Map, image routes or reference matching | [atlas.js](atlas.js), [drift.js](drift.js), [finder.js](finder.js) | [Atlas](tests/atlas.py), [Drift](tests/drift.py), [image matching](tests/finder.py) |
| Five examples inside a profile | [Example records](catalog/examples.json), [profiles.js](profiles.js), [profiles.css](profiles.css) | [Example gallery](tests/examples.py), [catalog](tests/catalog.py) |
| Guide, comparison or ingredient preview | [profiles.js](profiles.js), [pairs.js](pairs.js), [ingredients.js](ingredients.js) | [Profiles](tests/profiles.py), [pairs](tests/pairs.py), [ingredients](tests/ingredients.py) |
| Saved collections and comparison slots | [Find five](directory.js), [Saved](app.js), [Compare](studio.js) | [Saved to Compare](tests/saved_compare.py), [storage](tests/storage.py) |
| Guide pins, recipe and credits | [Shelf in ingredients](ingredients.js), [guide](profiles.js), [Saved](app.js), [optional backup](portable-saves.js), [styles](portable-saves.css) | [Pin, edit, reuse, share and restore offline](tests/shelf.py) |
| Saved backup, import validation and undo | [Portable saves](portable-saves.js), [storage](core.js), [filters](directory.js), [terms](research.js) | [Offline round trips](tests/portable_saves.py) |
| Typography, interiors, objects or painting | [composition.js](composition.js), [room.js](room.js), [vessel.js](vessel.js), [values.js](values.js) | [Poster](tests/composition.py), [room](tests/rooms.py), [vessel](tests/vessels.py), [drawing](tests/values.py) |

## Build and data flow

[The catalog guide](catalog/README.md) names the authoring files for each record type. [build.js](build.js) joins guide keys, museum references, visual measurements and editor settings. It writes the public records and browser data. A profile requests its own generated `assets/examples/<key>/notes.js` only when a set exists. The build keeps a short rule and a version in the main catalog. [Profiles](profiles.js) checks the version, selects the current picture and ignores stale responses. The full vocabulary loads separately through [research.js](research.js) when needed. Separate generators under [tools](tools/) maintain derived assets such as gallery pages, vector drawings and the Atlas.

Run `node build.js` after editing the shared shell or catalog inputs. Review changes to all three generated library pages. Run `python tests/verify.py` to check derived files without rewriting them and exercise the offline app. See [contributing](CONTRIBUTING.md) for setup and focused checks.

## State and sharing

| Lifetime | Examples | What to check |
| --- | --- | --- |
| Public link | Guide and example keys, public variations, map stops, library filters | Open the URL in a fresh tab. Library links can include typed search and exclusion terms. |
| Browser storage | Saved items, Mixer content and preferences under `forma.v1` | Existing saves must load. The app should remain usable when storage is unavailable. |
| Current document | Tool queries, recent Back snapshots, drawing strokes and local image analysis | Check Back and reload separately. Inspect the address, history state and storage for private data. |
| Download | Chosen drawings, typed titles, project text and credits, depending on the tool | Reopen offline. Check content, attribution and whether the file contains personal work before sharing. |

Keep credentials, local paths and visitor examples out of fixtures. Test with fictional content. For a concise editing checklist see [the agent guide](AGENTS.md).
