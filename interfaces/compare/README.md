# Component comparison library

[Compare a component](index.html) · [Working controls](../components/index.html) · [Site component guide](../../style-guide/index.html)

The first view matches a single control across the five Estuary Survey collections. Pick a role, change the state and switch either system. Opening the same state in all systems loads the remaining pictures on demand. Choose a thumbnail to replace the second system. Open a close-up to inspect the control in the original example and use the browser’s Back button to return. No selection or user input from a live task enters the images.

The comparison has 17 independent interpretations with 12 roles and 48 named state views each. These are contextual close-ups. An open native menu is represented by its closed edge. The working examples in [the component library](../components/README.md) are separate interactive tasks.

## Maintenance

The authoring sources for the comparison are the state inspectors in the five study folders. Each role must expose the same ordered states across all systems. Before publishing a change to one of those screens, run `python tools/component_views.py` with the project’s Playwright Chromium and Pillow installed. Supply a system key to redraw only that system. Each system has four WebP sheets, each containing twelve 560 by 252 views in reading order. The full set also generates views.js with the role order, system keys and sheet hashes. Inspect the highlighted control at desktop and phone widths, especially long messages, popups and focus outlines.

Run `python tools/component_views.py --check` to verify the records and sheet hashes without opening a browser. Run `python tests/component_index.py` to exercise the component chooser and return links. See the [working component build](../components/README.md) before changing the interactive examples. Keep the site’s separate starter kit and existing downloads intact.
