# Working component comparisons

Open [the festival pass](index.html#pass) directly from disk. All examples run locally without a server. Only the documentation links go online. No account, ticket, analytics or stored choices are involved. Each link starts a fresh exercise. Reload resets the exercise at the same link.

## Festival pass

[Radix Themes first](index.html#radix-themes) and [Mantine first](index.html#mantine) open the same task with the named system first. Compare an ordinary day with Saturday, recover by choosing Sunday, add a shuttle and review the sample pass. The first confirmation fails deliberately. Retry preserves the price and selections. Edit returns to the controls. The application keeps both panels in sync.

| Try one control | What to look for |
| --- | --- |
| [Day selector](index.html#day) | On Friday, press Right. Compare focus, selected day and total before and after Space. |
| [Shuttle switch](index.html#shuttle) | Enable the shuttle, then show the sold-out day. Check whether the choice survives the disabled state. |
| [Confirmation buttons](index.html#confirmation) | Start from a Sunday pass with a shuttle. Check the retry and edit paths with the keyboard. |

The [Radix Themes selector](https://www.radix-ui.com/themes/docs/components/segmented-control) and [Mantine selector](https://mantine.dev/core/segmented-control/) use the libraries’ actual implementations. The controls, badges and buttons use the published packages. Shared task state, retry logic, colors, focus return, comparison layout and narrow-screen adjustments are original to Design Style Library. The original Afterlight mountain artwork and the ticket scenario are fictional. These are independent examples.

## Bulk selection

[IBM Carbon first](table.html#carbon) and [AWS Cloudscape first](table.html#cloudscape) open two independent interpretations of the same Estuary Survey task. The five fictional draft reports include a locked appendix. The two panels share one selection. “My work” filters to rows marked “You”. Sort by Due to see ties retain their original order.

| Starting point | What to look for |
| --- | --- |
| [Survey reports](table.html#table) | Two selected rows. Filter by Hill and review the remaining selection before saving. |
| [Checkboxes](table.html#selection) | Start empty. Press Space on the header checkbox. The locked row stays out. |
| [Hidden rows](table.html#hidden) | Uncheck Hill. The action still applies to River, even when search hides it. |
| [Retry](table.html#retry) | Retry the draft, undo, edit the selection, clear the filter and check the preserved name. |
| [Equipment checkout](table.html#transfer) | Repeat the task with a new set of items. Choose both radios and select visible rows under My work. Check for three items in review. |

The [Carbon table pattern](https://carbondesignsystem.com/components/data-table/usage/) and [Cloudscape resource pattern](https://cloudscape.design/patterns/resource-management/view/table-view/) informed the two layouts. The React checkboxes, buttons and text inputs come from the pinned packages. The original tables, scope switches, feedback and simulation are our own. No service receives a save. The saved result lives only inside this exercise and Undo returns to review.

[table.jsx](table.jsx) imports the Cloudscape implementation modules directly to leave out the outer component metrics hooks. These internal paths depend on the locked version. Check keyboard, styling and notices after any dependency change. [table.scss](table.scss) loads only the Carbon modules needed by these controls. Neither example needs a font service. Vendor typefaces are not included.

## Searchable choices

[React Aria first](search.html#react-aria) and [Headless UI first](search.html#headless-ui) use the same fictional shuttle stops. The [React Aria ComboBox](https://react-aria.adobe.com/ComboBox) and [Headless UI Combobox](https://headlessui.com/react/combobox) supply the field, popup and keyboard handling. The matching visual design, itinerary, search rule and review controls are original. Typing stays local to each field. A committed choice updates both.

| Starting point | What to look for |
| --- | --- |
| [Find a stop](search.html#search) | Type “harbor”. Observe the highlight before pressing Down, then commit with Enter. |
| [No matches](search.html#empty) | The late service has no stops. Show all departures and choose a pickup. |
| [Change a stop](search.html#chosen) | Replace the text with “fog”. Press Escape to recover the chosen stop. |
| [Review and return](search.html#return) | Return to the field, choose another stop or clear the choice in both panels. |

## Rebuild and verify

Run these commands from the repository root to rebuild the checked-in bundles. Node.js and npm are only needed for authoring. A first installation needs npm registry access or a populated local cache.

```sh
npm ci --prefix interfaces/components --ignore-scripts --no-audit --no-fund
npm run build --prefix interfaces/components
python tests/component_library.py
```

Use the installation flags above to skip package lifecycle scripts, including install-time telemetry. Edit [pass.jsx](pass.jsx), [table.jsx](table.jsx), [table.scss](table.scss), [search.jsx](search.jsx) and [screen.css](screen.css). The [bundle builder](bundle.cjs) produces separate JS bundles for each task, compiles the festival and survey styles, and collects [third-party licenses](notices.html) from package inputs, including Sass dependencies. Identical notices are grouped. Review the output and retain notices together with the bundles. Keep the lock file and sources, and leave installed dependencies out of the repository.

The Playwright check opens the local page offline at desktop, tablet and phone widths. It checks the supported routes, review and retry, focus, pricing, keyboard behavior and unwanted requests. Rendered tests establish behavior in Chromium. They do not establish preferences or physical-device support.
