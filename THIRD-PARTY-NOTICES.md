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
| Wiki-derived references | Staff rank figures, sale prices and delivery delay in `src/catalog.json`, plus academic prerequisites recorded for Cobra HD 3000 (137), Matrix 2 (138) and M320A1 (140) | Adapted from the BRM5 community Wiki's Headquarters article. References are normalized into a ranked JSON structure and stable-ID links for planning. These portions are available separately under CC BY-SA 3.0 Unported. See the [field-level BRM5 data license](BRM5-DATA-LICENSE.md) for scope and attribution. |
| Planner conventions and estimates | Stable IDs and legacy indices in `src/catalog.json`, compatibility mappings in `tests/catalog-ids.json`, derived capacity and estimated times | IDs, index mappings and estimates are planner-authored. The compatibility fixture also contains the game's names. These mixed data files remain outside MIT as a whole. Project-authored calculation code remains under MIT. An estimate carries no claim of measurement. |
| Captures and raw sources | In-game screenshots, raw recordings and Wiki revision exports kept outside the tracked branch and guest build | Used privately to verify factual readings. Separate authorization is required to include captures, game art, or Wiki media in distributed materials. The app ships the normalized catalogue inside its bundle and the [data notice](public/BRM5-DATA-NOTICE.txt) alongside it. |

**Wiki attribution.** The BRM5 community Wiki Copyrights page identifies CC BY-SA 3.0 Unported. The covered material keeps the required source and contributor credit, license link and changes notice in the source and static bundle. Retain the attribution and comply with ShareAlike when sharing covered adaptations. [BRM5 data license and permanent source links](BRM5-DATA-LICENSE.md)

**Remaining scope.** The grant covers the identified Wiki-derived fields. The complete mixed-source catalogue and fixture files have no blanket software or data-license grant. The remaining coverage decisions include offering a separate grant for independently captured fixture material and any proposed reuse of game media or marks. Original recordings and raw Wiki source files stay local.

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
