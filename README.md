# Kintrace

A financial network visualisation prototype for exploring how investigators interpret relationships between companies and individuals. All entities, identifiers and transactions are fictional. The three scenarios contain 32 entities, 56 relationships and 72 payments.

## Run locally

From the repository root, use Python 3 to serve the app on your computer.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [Kintrace on localhost](http://127.0.0.1:8000/) in a modern browser. Stop the server with Ctrl+C. The app uses JavaScript modules, so double-clicking the HTML file may fail. There is no build step or package installation.

## Try the scenarios

| Scenario | Suggested task |
| --- | --- |
| Shared directors | Show only directorships. Trace a path between Northstar Capital and Cedar Group with the direction option off. Select each appointment to compare the records. |
| Layered ownership | Show only ownership. Follow arrows from Nadia Lim to Cove Retail and inspect how the shareholdings combine along that path. |
| Circular payments | Show only transactions. Set a minimum of AUD 200,000 from 1 to 30 June 2025. Select each payment and check the chronology in the ledger. |

Switch between Graph and Table to compare representations. Select an entity to inspect its direct connections, or a relationship to see the associated records. Bookmark a view to restore the investigation context from the trail.

## Scope and privacy

- Ownership and director appointments are fixed throughout 2025. Amount and date filters apply to individual payments before aggregation.
- The path finder returns one shortest route. A path does not establish control, misconduct or continuity of funds.
- The investigation trail uses local browser storage. It is separate from the repository and is not synced between devices.
- This export has no built-in sign-in gate. Anyone served the static files can read all the synthetic data. Keep this research repository private and leave GitHub Pages disabled to preserve the current sharing scope.
- This is an independent copy. Pushing to GitHub does not change the existing hosted prototype.

## Source and tests

The site entry point is `dist/index.html`. The synthetic cases, filters and path search live in `dist/data.mjs`. The diagram is rendered in `dist/graph.mjs`. The main interactions are in `dist/app.mjs`.

Run the automated checks from the repository root with Node.js 20 or newer.

```sh
node --test test.mjs
```

DM Sans is bundled under the SIL Open Font License. See [the font licence](dist/fonts/OFL.txt).
