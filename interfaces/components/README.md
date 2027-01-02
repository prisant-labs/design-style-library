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

## Rebuild and verify

Run these commands from the repository root to rebuild the checked-in bundles. Node.js and npm are only needed for authoring. A first installation needs npm registry access or a populated local cache.

```sh
npm ci --prefix interfaces/components --ignore-scripts --no-audit --no-fund
npm run build --prefix interfaces/components
python tests/component_library.py
```

Edit [pass.jsx](pass.jsx) and [screen.css](screen.css). The [bundle builder](bundle.cjs) produces pass.js and pass.css and collects [third-party licenses](notices.html) from the installed, locked packages that contribute bytes. Identical notices are grouped. Review the output and retain notices together with the bundles. Keep the lock file and sources, and leave installed dependencies out of the repository.

The Playwright check opens the local page offline at desktop, tablet and phone widths. It checks the supported routes, review and retry, focus, pricing, keyboard behavior and unwanted requests. Rendered tests establish behavior in Chromium. They do not establish preferences or physical-device support.
