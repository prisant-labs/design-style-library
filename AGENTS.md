# Working on Design Style Library

Follow [library terminology and release practice](PUBLISHING.md). Keep the proposal, study, guide and interface counts distinct. For each reader-visible release, update CHANGELOG.md with dated illustrated examples and regenerate releases.html through build.js. Run the privacy and conflict checks before pushing. Use the applicable merge policy, verify Pages and tag each authorized release at its verified revision. Preserve earlier tags and record the undo revision.

Keep the app usable by opening the checked-in HTML directly, offline, in a modern browser. All artwork, guide state, local image matching and prototype export must work without an account or paid service. Preserve existing links and saved collections.

## Trace a change

Use [the architecture map](ARCHITECTURE.md) to locate an owner and a focused test. Begin with an existing public route. Reproduce the problem from a clean tab, then try the same action after navigating from Explore or a filtered library.

- When changing routes, test a pasted URL, an invalid key, Back and Forward. Check which state remains after reload.
- When adding a tool, register its entry and outputs in [toolbox.js](toolbox.js) and explain the task and first useful action in [orientation.js](orientation.js). Check the help in both the standalone chooser and the app.
- When changing an export, open the actual file offline. Compare it with the preview, including the selected variation and credits. Verify what personal content is included.
- See [contributing](CONTRIBUTING.md) for setup, generation commands and the test matrix. Keep browser captures local unless intentionally publishing a reviewed example.

## Source of truth

- Read [the catalog guide](catalog/README.md) before editing guide records. Generated files include catalog/guides.json, catalog/media.json, catalog/vector-assets.json, catalog/gallery.md, data.js, terms.js, kit.js and the three library HTML pages. Edit the authoring files and build.js first.
- Use stable identifiers. Separate historical records, source observations and original interpretations. Deduplicate works. Keep credit and reuse information with every asset.
- Keep private notes, user data, local plans, browser output and session logs under the ignored _local folder. Never include personal identifiers or machine-specific paths in public changes.

## Definition of done

- Exercise the change and add regression coverage. Check empty, malformed and narrow-screen cases. Use Playwright Chromium and close browsers in a finally block.
- Run node build.js for generated changes. Run python tests/verify.py from the root. Review UI changes on a phone-width viewport and desktop. Check keyboard access, return navigation, and offline behavior.
- Update [the changelog](CHANGELOG.md) for user-visible changes. Update usage or authoring instructions when behavior changes.
- Keep the scope reviewable. Identify affected routes and known limitations. A test passing is evidence of behavior, not evidence of visitor preference. Publication is a separate action from testing.
