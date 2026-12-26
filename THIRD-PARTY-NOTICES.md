# License scope and third-party notices

The [MIT license](LICENSE) covers first-party BRM5 HQ Planner code and documentation that the project’s contributors can license. Keep this notice with the license when redistributing the repository. Third-party components, marks and the files listed below are outside that grant. This notice records provenance and outstanding clearance. It grants no additional rights.

## Materials with separate notices

| Material | Files | Terms and distribution notes |
| --- | --- | --- |
| DM Sans and Manrope | `src/fonts/*.woff2` and their bundled copies | SIL Open Font License 1.1. Preserve the [DM Sans notice](src/fonts/DM-Sans-OFL.txt), [Manrope notice](src/fonts/Manrope-OFL.txt) and [combined font notices](public/FONT-LICENSES.txt). Confirm the exact upstream binaries or subset history before replacing or modifying these files. |
| Geographic reference data | `src/timezone-data.json`, `src/timezone-regions.json`, `public/world-land-outline.svg`, `public/world-map.svg` | Derived from IANA timezone tables and Natural Earth public-domain data. Preserve source, transformation and accuracy information from [Data sources](DATA-SOURCES.md). |
| Runtime dependencies | The non-development dependency tree in `package-lock.json` | The [runtime dependency notices](public/THIRD-PARTY-NOTICES.txt) reproduce the license and copyright files supplied with the pinned packages. The file is included in the static build. Development tools retain their upstream terms. If distributing a dependency tree separately, retain its supplied licenses and notices. |

## Clearance required before broader redistribution

| Material | Files | What remains to clear |
| --- | --- | --- |
| BRM5 research and economy reference data | `src/catalog.json`, `tests/catalog-ids.json`, `tests/fixtures/` | Document which fields come from independent observation and which depend on community wiki pages, videos or other references. Verify page-specific terms and attribution for reused prose or tables. Obtain permission where required or replace uncertain expression and data with independently documented material. See [Data sources](DATA-SOURCES.md) and [Fandom reuse guidance](https://support.fandom.com/hc/en-us/articles/360035075654-I-want-to-reuse-text-or-images-from-a-Fandom-wiki). |
| BRM5-inspired HQ illustration | `public/hq-plan.svg` | Confirm the illustration's authorship and the rights to reuse referenced game imagery or layout. Replace it with an original generic HQ diagram if that provenance cannot be established. |
| Planner icons and UI symbols | `public/favicon.svg`, `public/favicon-32.png`, `public/planner-icon-128.png`, `src/symbols.js` | Verify each icon family’s origin and terms. Retain the applicable upstream notices or replace unverified artwork and symbol paths with documented originals. The SVG paths in `src/symbols.js` are outside the MIT grant pending review. |
| Discord logo | `public/discord.svg` | Confirm the source and permitted use under [Discord’s brand guidelines](https://discord.com/branding). If this use is not authorized, replace the logo with a text-only link or neutral icon. |
| Game and service names, logos and marks | References in app text, docs, metadata and art | BRM5, PLATINUM FIVE, GameLoaded Entertainment, Roblox and other third-party marks belong to their respective owners. Descriptive references identify the game or services. Obtain separate permission for uses that require it. |

Project screenshots that include excluded artwork or branding should remain out of public application materials until the relevant rights are cleared.

When dependency versions change, refresh the runtime notices from a clean install of the lockfile. Document the source and license for any new dataset, font or asset.
