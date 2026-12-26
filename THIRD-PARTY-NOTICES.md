# License scope and third-party notices

The [MIT license](LICENSE) covers first-party BRM5 HQ Planner code and documentation that the project’s contributors can license. Keep this notice with the license when redistributing the repository. Third-party components, marks and the files listed below are outside that grant. This notice records provenance and outstanding clearance. It grants no additional rights.

## Materials with separate notices

| Material | Files | Terms and distribution notes |
| --- | --- | --- |
| DM Sans and Manrope | `src/fonts/*.woff2` and their bundled copies | SIL Open Font License 1.1. Preserve the [DM Sans notice](src/fonts/DM-Sans-OFL.txt), [Manrope notice](src/fonts/Manrope-OFL.txt) and [combined font notices](public/FONT-LICENSES.txt). The official Latin subsets and upstream URLs are recorded in [Data sources](DATA-SOURCES.md). |
| Geographic reference data | `src/timezone-data.json`, `src/timezone-regions.json`, `public/world-land-outline.svg`, `public/world-map.svg` | Derived from IANA timezone tables and Natural Earth public-domain data. Preserve source, transformation and accuracy information from [Data sources](DATA-SOURCES.md). |
| Runtime dependencies | The non-development dependency tree in `package-lock.json` | The [runtime dependency notices](public/THIRD-PARTY-NOTICES.txt) reproduce the license and copyright files supplied with the pinned packages. The file is included in the static build. Development tools retain their upstream terms. If distributing a dependency tree separately, retain its supplied licenses and notices. |

## Clearance required before broader redistribution

| Material | Files | What remains to clear |
| --- | --- | --- |
| BRM5 research and economy reference data | `src/catalog.json`, `tests/catalog-ids.json`, `tests/fixtures/` | [Data sources](DATA-SOURCES.md#brm5-catalogue-and-test-data) records the verified wiki revisions and dated fixtures. Confirm page-specific reuse terms and attribution for wiki-derived expression and selection, and independently source the unverified rows and dependencies. These files remain outside MIT. |
| Game and service names, logos and marks | References in app text, docs, metadata and art | BRM5, PLATINUM FIVE, GameLoaded Entertainment, Roblox and other third-party marks belong to their respective owners. Descriptive references identify the game or services. Obtain separate permission for uses that require it. |

The replacement HQ diagram, favicon family and utility symbols were drawn for this project. The approved [MIT license](LICENSE) applies to first-party code and docs, including UI symbol source code. Confirm the distribution license for the standalone SVG and PNG artwork before public release. The previous illustration, icon variants and Discord logo remain in earlier commits. This notice does not grant further rights in historical assets. Assess any historical copies intended for redistribution separately. Use fresh screenshots if needed.

When dependency versions change, refresh the runtime notices from a clean install of the lockfile. Document the source and license for any new dataset, font or asset.
