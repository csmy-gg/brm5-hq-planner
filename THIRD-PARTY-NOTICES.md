# License scope and third-party notices

The [MIT license](LICENSE) covers first-party BRM5 HQ Planner code and documentation that the project’s contributors can license, and the original standalone artwork listed below. Keep this notice with the license when redistributing the repository. Third-party components, marks and the files listed below are outside that grant. This notice records provenance and outstanding clearance. It grants no additional rights.

## Materials with separate notices

| Material | Files | Terms and distribution notes |
| --- | --- | --- |
| DM Sans and Manrope | `src/fonts/*.woff2` and their bundled copies | SIL Open Font License 1.1. Preserve the [DM Sans notice](src/fonts/DM-Sans-OFL.txt), [Manrope notice](src/fonts/Manrope-OFL.txt) and [combined font notices](public/FONT-LICENSES.txt). The official Latin subsets and upstream URLs are recorded in [Data sources](DATA-SOURCES.md). |
| Geographic reference data | `src/timezone-data.json`, `src/timezone-regions.json`, `public/world-land-outline.svg`, `public/world-map.svg` | Derived from IANA timezone tables and Natural Earth public-domain data. Preserve source, transformation and accuracy information from [Data sources](DATA-SOURCES.md). |
| Runtime dependencies | The non-development dependency tree in `package-lock.json` | The [runtime dependency notices](public/THIRD-PARTY-NOTICES.txt) reproduce the license and copyright files supplied with the pinned packages. The file is included in the static build. Development tools retain their upstream terms. If distributing a dependency tree separately, retain its supplied licenses and notices. |

## Clearance required before broader redistribution

| Material | Files | What remains to clear |
| --- | --- | --- |
| BRM5 research and economy reference data | `src/catalog.json`, `tests/catalog-ids.json`, `tests/fixtures/` | [Data sources](DATA-SOURCES.md#brm5-catalogue-and-test-data) records the verified wiki revisions and dated fixtures. See the [catalogue verification checklist](CATALOGUE-VERIFICATION.md) for missing evidence and reuse terms. These files remain outside MIT. |
| Game and service names, logos and marks | References in app text, docs, metadata and art | BRM5, PLATINUM FIVE, GameLoaded Entertainment, Roblox and other third-party marks belong to their respective owners. Descriptive references identify the game or services. Obtain separate permission for uses that require it. |

## Original artwork under MIT

The [MIT license](LICENSE) covers the original versions introduced in commit `9e28655` of these standalone files:

- `public/hq-plan.svg` (operations diagram)
- `public/favicon.svg` (planner mark)
- `public/favicon-32.png` and `public/planner-icon-128.png` (renders of the planner mark)

The UI symbol source in `src/symbols.js` remains covered as first-party code. The earlier illustration, icon variants and Discord logo remain in historical commits, outside this artwork grant. Use current assets for screenshots.

When dependency versions change, refresh the runtime notices from a clean install of the lockfile. Document the source and license for any new dataset, font or asset.
