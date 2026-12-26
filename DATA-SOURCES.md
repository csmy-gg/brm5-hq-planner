# Bundled timezone and map data

Retrieved 18 October 2026. The picker uses these bundled assets; no external map service is contacted at runtime.

## Timezone locations

- IANA tz database [zone.tab](https://data.iana.org/time-zones/tzdb/zone.tab) and [iso3166.tab](https://data.iana.org/time-zones/tzdb/iso3166.tab). Both source headers explicitly place the files in the public domain.
- All zone.tab entries are retained so country-specific identifiers such as Europe/Prague remain searchable even where a canonical timezone shares its rules. IANA describes zone.tab as a backward-compatibility aid; the file is used here for selectable geographic locations, not to calculate timezone rules. Runtime Intl provides timezone rules.
- Country names come directly from iso3166.tab. City labels are the final IANA path component with underscores replaced by spaces. UTC is a synthetic extra entry (coordinates 0,0 are a display placeholder, not a geographic timezone boundary).
- Coordinates convert IANA ISO 6709 signed degrees/minutes/seconds to decimal degrees, rounded to 5 decimal places. JSON schema: an array of {id,countries,lat,lon,city}.

## World outline

- [Natural Earth 1:110m land dataset](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/), obtained from Natural Earth's [maintainer repository GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson).
- Natural Earth's [terms of use](https://www.naturalearthdata.com/about/terms-of-use/) place all map data in the public domain.
- Land polygons are simplified at 0.25 degrees with Douglas-Peucker, rounded to 0.1 SVG units, and projected into a 720 by 360 viewBox using x=(longitude+180)*2; y=(90-latitude)*2. Country borders and timezone boundaries are intentionally absent.

## Download checksums (SHA-256)

- https://data.iana.org/time-zones/tzdb/zone.tab: e2e8e31c4e10f44576c79345e76060591dbb3eef6ce14e006afc8a373caa9593
- https://data.iana.org/time-zones/tzdb/iso3166.tab: 837c80785080c8433fd9d4ea87e78f161ac7a40389301c5153d4f90198baeb2a
- https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson: 9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9

## Interactive timezone-offset regions

- [Natural Earth 1:10m timezone dataset](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/timezones/), obtained from its [maintainer GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_time_zones.geojson). Natural Earth explicitly states that the timezone data is public domain, donated by International Mapping Associates.
- **Historical illustrative data:** Natural Earth describes its source as a CIA May 2012 timezone map with subsequent edits. Its bundled offsets and boundaries are not a current or authoritative timezone database: for example, it retains Venezuela UTC-04:30 and Norfolk UTC+11:30. Daylight-saving changes and later legal changes are not represented reliably. The interactive chart is a visual discovery aid only. Current browser Intl/IANA named-zone rules and explicit user selection must determine saved timezone and deadlines. Do not infer an exact IANA zone from a colored region or longitude.
- JSON schema: array of {id,sourceOffset,label,color,places,path,zones}. Each of 120 source geographic features becomes a distinct SVG path. sourceOffset is the historical source standard UTC offset **in hours** (including fractions); label is its historical source UTC label, not a present-day authority; color is the source 8-color palette index; places is the source explanatory place text. zones lists exact IANA IDs whose known representative-city coordinates fall inside the source geometry. Named timezone candidates come from this geographic membership, not the source offset. Derive displayed current/standard offsets from runtime Intl rules for those IDs.
- Render path with fill-rule="evenodd" in viewBox="0 0 720 360"; coordinates use x=(longitude+180)*2 and y=(90-latitude)*2. Rings simplified with Douglas-Peucker tolerance 0.25 degrees and rounded to 0.1 SVG units. Tiny rings retain their original points when simplification would collapse them. The map is not a timezone-boundary authority.
- Retrieved 18 October 2026. SHA-256 of original GeoJSON: aa52ab97e5f906693f31fe2e625c9d6be78a4e74fcd4142a7261235b355cacfe.

### Region-to-city membership

- Membership is computed against the original unsimplified Natural Earth Polygon/MultiPolygon geometry, including holes, using the IANA representative city coordinates. UTC is excluded because its (0,0) coordinate is synthetic.
- A city outside all regions may match its nearest polygon boundary only when within 0.03 degrees; no broader longitude/offset heuristic is used. Historical boundary differences can put modern zones with different offsets into one source region; offer explicit named-zone selection.
- 418 geographic zones examined; 418 assigned; 0 unmatched. 0 assignments used boundary tolerance.
- Unmatched IANA locations: none. These remain available through the full searchable picker.
- Historical source offset/label may be used only as a schematic ocean UTC aid for regions with no named zones. Regions with named zones must derive live labels/candidates from those zones.

## BRM5 catalogue and test data

Evidence recorded on 26 December 2026. A match verifies provenance or consistency with a recorded observation. It does not establish that the current game uses the same values.

| Catalogue group | Verified evidence | Coverage and limits |
| --- | --- | --- |
| Staff, prices and payment delay | BRM5 community wiki [Headquarters contributors and page history](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?action=history), [historical revision 43266](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=43266) dated 25 September, and [revision 50424](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=50424) dated 16 December. | The two revisions match 120 staff figures, four sale prices and the six-hour delivery delay stored in [the catalogue](src/catalog.json). The planner converts the tables to JSON keyed by rank and uses a conservative delivery capacity derived from the published efficiency, which is a planner assumption. |
| 68 Manufacturing entries | [October 28 transcription](tests/fixtures/manufacturing-2026-10-28.json), [November 4 panels](tests/fixtures/research-panels-2026-11-04.json), [November 13 panels](tests/fixtures/research-panels-2026-11-13.json), and [December duration corrections](CHANGELOG.md). | The catalogue matches the recorded cash, resource, power and duration values after the dated overrides. The original video and panel captures could not be replayed from the public repo. |
| Three product entries for ammunition | [November 27 fixture](tests/fixtures/ammunition-2026-11-27.json) and [maintenance commit](https://github.com/csmy-gg/brm5-hq-planner/commit/c7e19736190e8064e6c55db47dd74d55528d10a5). | Recorded costs, power and durations match. The fixture contains no prerequisite graph. |
| 20 Education entries and five other Products | [Per-entry comparison](CATALOGUE-EVIDENCE.md#the-25-entries-without-dated-local-fixtures) against the 16 December wiki revision. | All 25 agree on cash and materials. Twenty-two also agree on power and time. The [recovered October walkthrough](CATALOGUE-EVIDENCE.md#recovered-october-18-walkthrough) supplies dated observations for all 25. Ten research panels were supplied separately. The recordings remain outside the repository. |
| Prerequisites and stable IDs | [Catalogue](src/catalog.json), [ID fixture](tests/catalog-ids.json) and [listed prerequisite comparison](CATALOGUE-EVIDENCE.md#prerequisites-across-the-96-item-catalogue). | Eighty-eight lists agree with the December wiki, including the requirements for IDs 137, 138, 140 and 141. The wiki disagrees with five lists and does not enumerate three. The fixture tests do not verify prerequisite relationships. |

See the [catalogue verification checklist](CATALOGUE-VERIFICATION.md) for exact IDs, fields and open source questions.

### Wiki attribution and release scope

The nominal staff and economy figures are adapted from the Headquarters article by contributors to the Blackhawk Rescue Mission 5 community wiki. The [site metadata API](https://roblox-blackhawk-rescue-mission-5.fandom.com/api.php?action=query&meta=siteinfo&siprop=rightsinfo&format=json) reports CC BY-SA and points to [Fandom’s licensing policy](https://www.fandom.com/licensing). The article’s human-readable page returned HTTP 403, so its footer and page-specific exceptions could not be checked. Fandom treats text and media separately. See [Fandom reuse guidance](https://support.fandom.com/hc/en-us/articles/360035075654-I-want-to-reuse-text-or-images-from-a-Fandom-wiki).

The catalogue and fixtures remain outside the project's MIT grant. Before packaging them for broader redistribution, confirm applicable page-specific terms and attribution, identify any reused expression or selection and arrangement, and independently record or replace material whose source is uncertain. This review preserved the existing data and research IDs.

## Fonts, artwork and third-party notices

| Material | Files | Source or rights status |
| --- | --- | --- |
| DM Sans and Manrope | `src/fonts/*.woff2` | SIL Open Font License 1.1. The local Latin DM Sans binary matches [Google Fonts v17](https://fonts.gstatic.com/s/dmsans/v17/rP2Yp2ywxg089UriI5-g4vlH9VoD8Cmcqbu0-K4.woff2). The previous Manrope binary lacked a verified match and was replaced with the official [Manrope v23 Latin variable subset](https://fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggexSg.woff2). Preserve the [DM Sans notice](src/fonts/DM-Sans-OFL.txt), [Manrope notice](src/fonts/Manrope-OFL.txt) and [served font notices](public/FONT-LICENSES.txt). |
| Geographic reference data | `src/timezone-*.json`, `public/world-map.svg`, `public/world-land-outline.svg` | IANA timezone tables and Natural Earth data, documented above. Preserve the provenance. |
| First-party artwork | `public/hq-plan.svg`, `public/favicon.svg`, `public/favicon-32.png`, `public/planner-icon-128.png`, `src/symbols.js` | Original operations diagram, planner marks and utility icon source under [MIT](LICENSE). PNG icons are renders of the SVG favicon. The grant applies to the new artwork versions. |
| npm dependencies | `package.json`, `package-lock.json` | Distributed under their respective upstream licenses. Preserve required notices when distributing bundled dependencies. |

References to the game, its developers, Roblox and account providers identify the products the planner works with. Third-party assets and marks retain their respective terms.

See [license scope and third-party notices](THIRD-PARTY-NOTICES.md) for files outside the MIT grant and outstanding clearance. The [runtime dependency notices](public/THIRD-PARTY-NOTICES.txt) accompany the static build.
