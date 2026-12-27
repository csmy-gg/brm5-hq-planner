# BRM5 catalogue source comparison

Reviewed 26 December 2026 (Europe/Prague) against the catalogue on `codex/oss-preparation` at `4a84b5bfd41410434ef0310e9fb5c1d8e4c1a958`. The December headquarters wiki revision identifies its research readings as 14 December, under game release 10.1.0. Its entries are community reports. The source comparison preserves the bundled values and does not establish a current in-game reading or change the licence scope of the catalogue and fixtures. [December revision 50424](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=50424) · [Dated revision via API](https://roblox-blackhawk-rescue-mission-5.fandom.com/api.php?action=query&prop=revisions&revids=50424&rvprop=ids%7Ctimestamp%7Ccontent&rvslots=main&format=json) · [Source and rights inventory](DATA-SOURCES.md#brm5-catalogue-and-test-data)

## Redistribution and field provenance

Review completed 27 December 2026 for the isolated code and data candidate. The earlier comparison and test fixtures were checked against the corrected catalogue. The observations below identify source and scope. See the [license and distribution decisions](THIRD-PARTY-NOTICES.md#brm5-data-and-fixtures).

The 27 December follow-up confirmed **CC BY-SA 3.0 Unported** through the Wiki's Copyrights page as returned by the MediaWiki API. The archived Headquarters revisions gave no separate license for the covered text and tables. The [separate BRM5 data license](BRM5-DATA-LICENSE.md) identifies and attributes the affected fields. Game captures and the independent fixture files retain their separate status.

| Scope | Provenance and evidence | Remaining limits |
| --- | --- | --- |
| Research labels, cash, resource costs, power and displayed time | The October 18 walkthrough has a timestamped historical transcription covering all 96 rows. The October 28 Manufacturing transcription and November panel records supply later observations. Ten newer screenshots corroborate selected values, including the corrected 107, 137 and 139 and the display name for 142. BRM5 titles identify the corresponding nodes. | Dates and displays establish what was recorded. Three displayed-versus-effective timing cases are tracked separately below. Clipped titles and additional aliases retain their recorded uncertainty. |
| Historical test fixtures | `tests/fixtures/manufacturing-2026-10-28.json` contains 68 numeric Manufacturing rows. `research-panels-2026-11-04.json` records 2 panel overrides (3, 22) and `research-panels-2026-11-13.json` records 5 (2, 9, 18, 19, 21). `ammunition-2026-11-27.json` records 3 rows (142–144), including historical item labels. The new Surface Conditioning I panel is recorded as a later override in the manufacturing test. | Keep historical records dated. These fixtures contain normalized observations and planner IDs, with item labels in the ammunition fixture. The November originals were not replayed for this review. The fixtures contain no game screenshots, Wiki prose, economy tables, or prerequisite lists. |
| Research prerequisite graph | The bundled catalogue has 476 listed links. The October walkthrough and the submitted panels support specific links, including the confirmed three Mathematics links each for 154 and 159. The academic subsets for 137, 138 and 140 were carried over from the Headquarters Wiki and are marked in `dependencyCaution`. The 96-row Wiki comparison is secondary corroboration. | No blanket independent-source finding for the graph. Skirmisher and ammunition lists retain uncertainty at IDs 139 and 142–144. Preserve existing links in unresolved cases. |
| Staff and economy | The 120 staff figures, four sale prices and six-hour dispatch delay are based on the Headquarters community Wiki. Two dated revisions corroborate the bundled figures. The app maps ranks and resources into its own JSON structure. | The Wiki-derived figures are covered by the [BRM5 data license](BRM5-DATA-LICENSE.md). Current in-game readings remain open and can independently replace these data later. |
| Planner-defined data | Stable IDs, legacy index mappings, search aliases, internal resource keys and caution annotations are planner conventions. Conservative delivery capacity is a planner estimate derived by flooring the Wiki's delivery-efficiency percentage divided by 10. Forecast outputs are calculations based on the recorded data and assumptions. | Planner-authored mappings or calculations do not establish rights to underlying game labels or Wiki reference values. `tests/catalog-ids.json` is a compatibility fixture combining stable IDs with game labels. |
| Display and elapsed durations | System Integration (33) shows `00:00:00` in the October footage and the later panel. The app retains the existing 24-hour estimate pending an active timer capture. The 24-hour Cosmetic & Indicative Finishing III (21) and 30h 15m Mechanical Joining III (9) values are the maintained effective-time corrections from December reports. | Keep the display readings, effective-time reports and unverified estimate distinct. Historical fixture readings remain intact. |

A literal text scan found no matching substantive catalogue strings of 45 or more characters in the two saved Headquarters Wiki revisions. This check covers exact text and leaves closer paraphrases, selection, arrangement and database rights for review. The tracked candidate contains neither the source Wiki snapshots nor the game-panel media. Local QA evidence identifies the files and timestamps without attaching that material.

## Corrections applied to the isolated catalogue

The catalogue on the OSS preparation branch uses the observed 200% Skirmisher power, one-minute Cobra time, and Surface Conditioning I values from the panels below. Waves & Optics and Material Chemistry include Dynamics, Mathematical Logic and Multivariable Models in addition to their existing parent research. ID 142 displays 70mm M151 HE Rockets and still matches searches for M151 HE Air-to-Ground Rockets. Engineering Foundations and the Finishing requirement for Surface Conditioning I already matched the observed links. The planner still models System Integration at 24 hours. Exact Skirmisher and ammunition prerequisite sets remain under review.

## In-game evidence supplied after the source comparison

Ten screenshots show named research panels. The remaining screenshot shows the unselected research tree, which helps identify the Skirmisher and its three ammunition branches. The game build is outside the visible area. The table records the displayed values only. Materials are in game order (Construction Materials, Precious Metals, Fuel, Equipment).

| ID | Research | Cash | Materials | Power | Displayed time |
| ---: | --- | ---: | --- | ---: | --- |
| 139 | HR 530F 'Skirmisher' | $25,000 | 0 / 0 / 0 / 0 | **200%** | 00:01:00 |
| 144 | 7.62×51mm NATO Linked Ammunition | $8,500 | 0 / 0 / 0 / 0 | 140% | 00:01:00 |
| 143 | 12.7×99mm NATO Linked Ammunition | $10,000 | 0 / 0 / 0 / 0 | 160% | 00:01:00 |
| 142 | 70mm M151 HE Rockets | $24,500 | 0 / 0 / 0 / 0 | 180% | 00:01:00 |
| 137 | Cobra HD 3000 | $1,000 | 0 / 0 / 0 / 0 | 25% | **00:01:00** |
| 33 | System Integration | $5,000 | 0 / 0 / 0 / 14 | 160% | **00:00:00** |
| 31 | Engineering Foundations | $17,500 | 0 / 0 / 0 / 4 | 60% | 12:00:00 |
| 154 | Waves & Optics | $10,000 | 0 / 0 / 0 / 0 | 50% | 00:30:00 |
| 159 | Material Chemistry | $4,000 | 0 / 0 / 0 / 0 | 25% | 00:30:00 |
| 107 | Surface Conditioning I | $500 | **4 / 6 / 0 / 5** | **15%** | **00:45:00** |

Before the corrections, the planner used 50% for the Skirmisher and 20 seconds for Cobra. It used 0 / 0 / 0 / 1, 5% and 20 seconds for Surface Conditioning I. The cash cost agrees. System Integration's zero display also appears in the October recording. Its elapsed time remains open and the planner still models 24 hours.

### Research relationships from the panels

| IDs | Finding |
| --- | --- |
| 31 | The highlighted paths show Physics and Chemistry in addition to the four Mathematics children. This supports the bundled list. Mathematics itself and Science are reached through their children. |
| 154, 159 | The tree shows the Physics parent for Waves & Optics and the Chemistry parent for Material Chemistry. Both also have highlighted prerequisite links from Dynamics, Mathematical Logic and Multivariable Models. The October frames show these three links too. The October transcription retained the parent alone for each. |
| 107 | The bright parent link leads to the Finishing node, as the October frames show when Finishing and Surface Conditioning I are selected separately. Material Conditioning and Surface Treatment are separate nodes. The December wiki cell uses the Finishing icon alongside the written label Material Conditioning, two different nodes. The line in the game supports the planner's Finishing dependency. |
| 139 | The screenshot shows dense highlighted links across both Manufacturing and Education. The October transcription records all 88 nodes, including the six tier III items omitted by the planner. The screenshot supports the broad scope. Crowding makes an exact independent check of each of the six endpoints inconclusive from this still. |
| 142–144 | The unselected tree shows each ammunition node branching directly from the Skirmisher. The selected panels show extensive additional highlighted paths. The October transcription recorded only the Skirmisher parent and did not inventory the other lines. The exact itemized direct links, including whether the Science links are directly required or highlighted through Skirmisher, remain open. The in-game rocket title is **70mm M151 HE Rockets**. |

### Recovered October 18 walkthrough

The original local recording is `2026-10-18 13-12-26.mp4` (3:12.883). The original chat references it and retained a 96-row transcription with timestamps. The transcription maps to all 96 stable IDs and provides historical cost, resource, power and displayed time observations for all 25 priority items. Twenty-four match the pre-correction catalogue. System Integration's displayed zero and the planner's 24-hour estimate measure different things.

Key offsets in the source video are 00:07.5 (Finishing), 00:18 (Material Conditioning), 00:20 (Surface Conditioning I), 00:21.5 (Surface Treatment), 02:05 (Cobra), 02:13 (Skirmisher), 02:22–02:28 (ammunition), 02:35 (Engineering Foundations), 02:39.5 (System Integration), 02:59 (Waves & Optics), and 03:07 (Material Chemistry). The comparison checked the recovered transcription against the bundled catalogue and revisited the relevant frames. The original video, screenshots, earlier chat record, and local paths stay outside the tracked branch. The [data license](BRM5-DATA-LICENSE.md) covers the identified Wiki adaptations. Distribution terms for separately transcribed fixture material and capture media remain open.

## The 25 entries without dated local fixtures

In the comparison against the pre-correction catalogue, all 25 had a matching wiki row and agreed on cash and each of the four material costs. Twenty-two also agreed on power and time. The time column compares the planner's value to the wiki's reported display, which can differ from actual elapsed time. The listed requirements column compares the wiki's previous research and prerequisites to the planner's list by stable ID, normalizing aliases and group references. Nineteen entries agree on both comparisons.

| ID | Research | Cash, materials, power and time | Listed requirements |
| ---: | --- | --- | --- |
| 31 | Engineering Foundations | Match | Physics and Chemistry disputed |
| 32 | Technical Standards | Match | Match |
| 33 | System Integration | 24h planner, 00:00:00 reported display | Match |
| 34 | Design Discipline | Match | Match |
| 35 | Mathematical Logic | Match | Match |
| 137 | Cobra HD 3000 | 20s planner, 60s December wiki | Match (19 requirements) |
| 138 | Matrix 2 | Match | Match (23 requirements) |
| 139 | HR 530F 'Skirmisher' | 50% planner, 200% December wiki | Six tier III items disputed |
| 140 | M320A1 | Match | Match (22 requirements) |
| 141 | 40x46mm (M441) Grenade Ammunition | Match, including $0 cash | Match (M320A1, ID 140) |
| 145 | Mathematics | Match | No requirements in either list |
| 146 | Probability & Statistics | Match | Match |
| 147 | Multivariable Models | Match | Match |
| 148 | Dynamics | Match | Match |
| 149 | Science | Match | No requirements in either list |
| 150 | Physics | Match | Match |
| 151 | Mechanics | Match | Match |
| 152 | Electricity & Magnetism | Match | Match |
| 153 | Matter & Energy | Match | Match |
| 154 | Waves & Optics | Match | Three Mathematics children disputed |
| 155 | Chemistry | Match | Match |
| 156 | Chemical Processing | Match | Match |
| 157 | Energetic & Reactive Chemistry | Match | Match |
| 158 | Engineered Materials | Match | Match |
| 159 | Material Chemistry | Match | Three Mathematics children disputed |

## Prerequisites across the 96-item catalogue

Before the screenshots and October footage were reviewed, the normalized December wiki sets agreed for 88 entries, including the four roots with empty lists (100, 124, 145 and 149). Five entries have differences and three have an unenumerated requirement group. Wiki agreement confirms the secondary reference for Cobra, Matrix 2, M320A1 and the M441 parent link. M441 also agrees on zero materials, zero power and five seconds. This comparison checks listed relationships. The game may show a direct requirement, an inherited requirement or both in different places.

| ID | Difference flagged in the wiki comparison | Capture requested before the new video and screenshots were found |
| ---: | --- | --- |
| 139 | The wiki says all Manufacturing and Education (88 items). The planner has 82 and excludes IDs 2, 9, 18, 19, 21 and 23. Its recorded power is 50% against the wiki's 200%. | Full requirement list and power on the Skirmisher node. If the requirements are summarized, include an expanded view or the relevant tier III branch. |
| 137 | The planner and September wiki say 20s. December wiki says 60s. | Displayed Cobra duration. If a timer is already active, its initial time left can distinguish display from elapsed time. |
| 33 | December wiki explicitly records a 00:00:00 display. The planner uses 24h. | Displayed duration plus the first active timer reading, or dated start and ready observations if this research is already underway. |
| 31 | Both sets include the four Mathematics children. Mathematics is implicit through those children in the planner. The planner also lists Physics (150) and Chemistry (155), which the wiki does not list here. | Engineering Foundations requirement list, including any branch or category summary. |
| 154 | The planner lists Physics (150). The wiki adds Dynamics (148), Mathematical Logic (35) and Multivariable Models (147). | Waves & Optics requirement list. |
| 159 | The planner lists Chemistry (155). The wiki adds the same three Mathematics children as Waves & Optics. | Material Chemistry requirement list. |
| 107 | The planner lists Finishing (101). The wiki labels the previous research Material Conditioning (10) beside a Finishing icon. ID 10 itself requires Finishing in both sets. An ID 10 dependency would add a step ahead of Surface Conditioning I and products that depend on it. | Surface Conditioning I requirement panel and exact label of the required node. |
| 142–144 | The wiki gives an aggregate prerequisite group without itemizing it. The planner explicitly lists the Skirmisher (139), the six tier III items above and no direct Science entries (149–159). Science may still be inherited through Skirmisher. | Rocket and both linked-ammunition requirement lists. Capture the parent association and any distinction between displayed and inherited requirements. |

A redacted panel sequence with the date, game build where visible, exact title and disputed fields is sufficient. Include all pages of long requirement lists. Balances, player names and account details are unnecessary. Leave any paid or time-consuming action for normal play.

## Public evidence checked before requesting panels

- **Cobra timing.** The September wiki and the Helios calculator give 20 seconds. Helios attributes its data to the same community wiki and game release 9.8.5, so it is useful as a historical cross-check. The December revision gives 60 seconds. [September revision 43266](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=43266) · [Helios HQ planner](https://heliosdev.net/hq-planner.html)
- **Displayed and elapsed times.** Reddit players report changes to costs and timers and a displayed value that can gain an extra day. The discussions checked do not attach a System Integration timer or establish its elapsed time. [10.0.3 changelog discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1xnksxh/changelog_for_1003/) · [Manufacturing research totals discussion](https://www.reddit.com/r/platinumfive/comments/1xufnqp/new_total_research_costs_for_the_manufacturing/)
- **Skirmisher and its ammunition.** Reddit posts discuss the overall research grind and ammunition prices. The 10.1 changelog discussion and the dated video chapter provide leads, with no confirmed readable power or requirement panel. [Player discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1xmxfna/just_got_the_skirmisher_its_not_worth_it/) · [10.1 changelog discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1y6iff7/changelog_for_101/) · [Video chapter at 46:02](https://www.youtube.com/watch?v=fAnxa2ttwEk&t=2762s)
- **M320A1 and M441.** A community equipment reference and Reddit discussion support the equipment and ammunition pairing. The December wiki is the source for the specific research unlock conditions and figures. [Wattle equipment reference](https://brm5.wattle.wiki/wiki/M320A1) · [Reddit equipment discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1w4jmbi/smoke_granade_leak/)
- **Education and Surface Conditioning.** The public research-lab overview covers the system and categories. Searches by item and prerequisite names did not yield itemized panels to settle the listed differences. [Research-lab overview](https://d.namu.moe/w/Blackhawk%20Rescue%20Mission%205/%EB%B3%B8%EB%B6%80/%EC%97%B0%EA%B5%AC%EC%86%8C)

The exact label checks, original source captures for older fixtures, current staff and delivery values, and catalogue redistribution rights remain in the [verification checklist](CATALOGUE-VERIFICATION.md). Source snapshots and the comparison audit are retained locally and excluded from the branch.
