# License scope and third-party notices

The [MIT license](LICENSE) covers first-party BRM5 HQ Planner code and documentation that the project’s contributors can license, and the original standalone artwork listed below. Keep this notice with the license when redistributing the repository. Third-party components, marks and the files listed below are outside that grant. This notice records provenance and outstanding clearance. It grants no additional rights.

## Materials with separate notices

| Material | Files | Terms and distribution notes |
| --- | --- | --- |
| DM Sans and Manrope | `src/fonts/*.woff2` and their bundled copies | SIL Open Font License 1.1. Preserve the [DM Sans notice](src/fonts/DM-Sans-OFL.txt), [Manrope notice](src/fonts/Manrope-OFL.txt) and [combined font notices](public/FONT-LICENSES.txt). The official Latin subsets and upstream URLs are recorded in [Data sources](DATA-SOURCES.md). |
| Geographic reference data | `src/timezone-data.json`, `src/timezone-regions.json`, `public/world-land-outline.svg`, `public/world-map.svg` | Derived from IANA timezone tables and Natural Earth public-domain data. Preserve source, transformation and accuracy information from [Data sources](DATA-SOURCES.md). |
| Runtime dependencies | The non-development dependency tree in `package-lock.json` | The [runtime dependency notices](public/THIRD-PARTY-NOTICES.txt) reproduce the license and copyright files supplied with the pinned packages. The file is included in the static build. Development tools retain their upstream terms. If distributing a dependency tree separately, retain its supplied licenses and notices. |

## BRM5 data and fixtures

| Material | Files | Source and redistribution status |
| --- | --- | --- |
| Independently recorded research observations | Numeric and display fields in `src/catalog.json`, four dated JSON fixtures in `tests/fixtures/`, and the later Surface Conditioning I fixture in the test | The normalized observations have a separate in-game provenance trail. Treat individual observed readings as factual records. The project makes no blanket data-license grant over these mixed files. Game labels identify nodes and retain any applicable third-party rights. The [evidence ledger](CATALOGUE-EVIDENCE.md#redistribution-and-field-provenance) lists the evidence and exceptions. |
| Wiki-derived references | Staff rank figures, sale prices and delivery delay in `src/catalog.json`, plus academic prerequisites recorded for Cobra HD 3000 (137), Matrix 2 (138) and M320A1 (140) | Adapted from the BRM5 community Wiki's Headquarters article. References are normalized into a ranked JSON structure and stable-ID links for planning. Keep these portions outside the MIT grant and leave blanket redistribution clearance pending. |
| Planner conventions and estimates | Stable IDs and legacy indices in `src/catalog.json`, compatibility mappings in `tests/catalog-ids.json`, derived capacity and estimated times | IDs, index mappings and estimates are planner-authored. The compatibility fixture also contains the game's names. These mixed data files remain outside MIT as a whole. Project-authored calculation code remains under MIT. An estimate carries no claim of measurement. |
| Captures and raw sources | In-game screenshots, raw recordings and Wiki revision exports kept outside the tracked branch and guest build | Used privately to verify factual readings. Separate authorization is required to include captures, game art, or Wiki media in distributed materials. The app ships the normalized catalogue inside its bundle and the [data notice](public/BRM5-DATA-NOTICE.txt) alongside it. |

**Wiki attribution.** Headquarters article by contributors to the Blackhawk Rescue Mission 5 community Wiki at Fandom. Preserve the article and contributor history links, the revision references and an indication of the normalization and changes. The site's public API returned **CC BY-SA** on 27 December 2026. The article page and Fandom policy URL returned HTTP 403, leaving the page-specific license version and exceptions unverified. Fandom's reuse guidance distinguishes text from media. If covered material is retained for broader redistribution, establish the exact terms first and apply attribution and share-alike where they require it. [Article and contributors](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?action=history) · [Revision 43266](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=43266) · [Revision 50424](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=50424) · [Public license metadata](https://roblox-blackhawk-rescue-mission-5.fandom.com/api.php?action=query&meta=siteinfo&siprop=rightsinfo&format=json) · [Fandom reuse guidance](https://support.fandom.com/hc/en-us/articles/360035075654-I-want-to-reuse-text-or-images-from-a-Fandom-wiki)

**Publication decision.** The current repository and guest build contain a mixed-source catalogue. Treat it as excluded from the software license and pending clearance for broader distribution. The remaining choices are to confirm terms and clear the Wiki-derived portions for the intended distribution, or prepare a separately sourced replacement that preserves stable IDs and saved progress. For independently transcribed fixtures, verify contributor permission before offering a separate data grant. Copyright in qualifying compilations and database rights can apply even where individual readings are factual. [U.S. Copyright Office on databases](https://www.copyright.gov/register/tx-databases.html) · [EU database directive](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex%3A31996L0009)

## Third-party marks

| Material | Files | What remains to clear |
| --- | --- | --- |
| Game and service names, logos and marks | References in app text, docs, metadata and art | BRM5, PLATINUM FIVE, GameLoaded Entertainment, Roblox and other third-party marks belong to their respective owners. Descriptive references identify the game or services. Obtain separate permission for uses that require it. |

## Original artwork under MIT

The [MIT license](LICENSE) covers the original versions introduced in commit `9e28655` of these standalone files:

- `public/hq-plan.svg` (operations diagram)
- `public/favicon.svg` (planner mark)
- `public/favicon-32.png` and `public/planner-icon-128.png` (renders of the planner mark)

The UI symbol source in `src/symbols.js` remains covered as first-party code. The earlier illustration, icon variants and Discord logo remain in historical commits, outside this artwork grant. Use current assets for screenshots.

When dependency versions change, refresh the runtime notices from a clean install of the lockfile. Document the source and license for any new dataset, font or asset.
