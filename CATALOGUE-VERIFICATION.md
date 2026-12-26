# Catalogue verification checklist

This checklist covers the 96 research items in [the bundled catalogue](src/catalog.json). The [source inventory](DATA-SOURCES.md#brm5-catalogue-and-test-data) distinguishes wiki references and recorded observations. Keep existing research IDs when correcting data, since saves refer to them.

## Obtain dated cost and timing evidence for these 25 items

For each item below, record the game build and date, displayed title and category, cash cost, the four material costs (Construction Materials, Precious Metals, Fuel and Equipment), required research power, and displayed duration. When the game display and actual timer disagree, record the measured elapsed duration separately.

| ID | Education | ID | Education |
| ---: | --- | ---: | --- |
| 31 | Engineering Foundations | 32 | Technical Standards |
| 33 | System Integration | 34 | Design Discipline |
| 35 | Mathematical Logic | 145 | Mathematics |
| 146 | Probability & Statistics | 147 | Multivariable Models |
| 148 | Dynamics | 149 | Science |
| 150 | Physics | 151 | Mechanics |
| 152 | Electricity & Magnetism | 153 | Matter & Energy |
| 154 | Waves & Optics | 155 | Chemistry |
| 156 | Chemical Processing | 157 | Energetic & Reactive Chemistry |
| 158 | Engineered Materials | 159 | Material Chemistry |

| ID | Product |
| ---: | --- |
| 137 | Cobra HD 3000 |
| 138 | Matrix 2 |
| 139 | HR 530F 'Skirmisher' |
| 140 | M320A1 |
| 141 | 40x46mm (M441) Grenade Ammunition |

The other 71 items have dated in-repository fixture comparisons (68 Manufacturing and ammunition IDs 142–144). Recover the original video and panel references where possible, or record replacement observations. The fixtures establish what the repository transcribed and do not establish that the current game still uses those values. For Manufacturing IDs 9 and 21, keep the separately reported December timer corrections in any recheck. [Fixture files](tests/fixtures/) · [Changelog](CHANGELOG.md)

## Verify the prerequisite graph

Check the game’s required research for all 96 entries. The catalogue currently has 470 listed prerequisite relationships across 92 entries. Confirm that the four entries with empty lists genuinely have no research prerequisite (IDs 100, 124, 145 and 149). For each item, separate prerequisites explicitly listed by the game from prerequisites inherited through another research and product parent relationships.

| Priority | Exact claims to check against a dated game panel or observation |
| --- | --- |
| Cobra HD 3000 (137) | Confirm Manufacturing requirements and the wiki-derived Education links currently recorded as 146, 147, 152, 154, 156, 158 and 159. |
| Matrix 2 (138) | Confirm Manufacturing requirements and the Education links 146, 147, 148, 151, 152, 153, 154, 156, 158 and 159. |
| M320A1 (140) | Confirm Manufacturing requirements and the Education links 148, 151, 153, 154, 156, 157 and 158. |
| Skirmisher (139) | Check the claimed exclusions of six tier III items, IDs 2, 9, 18, 19, 21 and 23. Record whether each is absent, optional or required. |
| M441 ammunition (141) | Check the M320A1 parent association, required research and the recorded zero cash cost. |
| Rocket and linked ammunition (142–144) | Verify the Skirmisher parent association and requirement, inclusion of the six extra tier III items above, and the absence of Science IDs 149–159 from their explicit lists. Check separately what they inherit through the Skirmisher. |

Also verify the exact titles for the three clipped-title entries (IDs 19, 111 and 123) and the alternate names recorded for IDs 103, 133, 134, 141 and 146. Mark a name as a game label or a planner search alias as appropriate.

## Recheck economy values and provenance

- **Staff and deliveries.** The 120 staff figures, four sale prices and six-hour delivery delay match two dated wiki revisions. Obtain current readings for 15 ranks across Operations (four resource rates per rank), storage, delivery efficiency, defense and healing, plus current prices and an observed dispatch-to-arrival duration. Check the planner’s derived conservative delivery capacity separately from the reported efficiency.
- **Wiki reuse.** Confirm page-specific reuse terms and attribution for any retained expression or table arrangement. Record which material is independently observed, which is taken from the wiki and which is a planner assumption. Replace uncertain material if its origin and applicable terms cannot be established. The catalogue and fixtures remain outside the project's MIT grant.

Use fictional or redacted public evidence. Keep game-panel captures or video excerpts out of the repository unless their redistribution rights are clear. A row is ready to change when another maintainer can match the recorded observation to its stable ID and reproduce the affected calculation.
