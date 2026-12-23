# Working on Forma

Keep the app usable by opening the checked-in HTML directly, offline, in a modern browser. All artwork, guide state, local image matching and prototype export must work without an account or paid service. Preserve existing links and saved collections.

## Source of truth

- Read [the catalog guide](catalog/README.md) before editing guide records. Generated files include catalog/guides.json, catalog/media.json, catalog/vector-assets.json, catalog/gallery.md, data.js, terms.js, kit.js and the three library HTML pages. Edit the authoring files and build.js first.
- Use stable identifiers. Separate historical records, source observations and original interpretations. Deduplicate works. Keep credit and reuse information with every asset.
- Keep private notes, user data, local plans, browser output and session logs under the ignored _local folder. Never include personal identifiers or machine-specific paths in public changes.

## Definition of done

- Exercise the change and add regression coverage. Check empty, malformed and narrow-screen cases. Use Playwright Chromium and close browsers in a finally block.
- Run node build.js for generated changes. Run python tests/verify.py from the root. Review UI changes on a phone-width viewport and desktop. Check keyboard access, return navigation, and offline behavior.
- Update [the changelog](CHANGELOG.md) for user-visible changes. Update usage or authoring instructions when behavior changes.
- Keep the scope reviewable. Identify affected routes and known limitations. A test passing is evidence of behavior, not evidence of visitor preference. Publication is a separate action from testing.
