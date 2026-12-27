# Catalogue verification checklist

This checklist covers the 96 research items in [the bundled catalogue](src/catalog.json). The [source inventory](DATA-SOURCES.md#brm5-catalogue-and-test-data) distinguishes wiki references and recorded observations. Keep existing research IDs when correcting data, since saves refer to them.

The [in-game evidence update](CATALOGUE-EVIDENCE.md#in-game-evidence-supplied-after-the-source-comparison) records ten panels and the recovered October walkthrough. An active System Integration timer is the one missing observation the maintainer can easily supply during normal play. The item-by-item current Skirmisher and ammunition lists can be checked further if required.

## Public-source comparison for 25 entries

The December community wiki contains all 25 entries. All 25 agree with the planner on cash and the four material costs. Twenty-two also agree on power and time. The initial differences were Cobra HD 3000 duration, Skirmisher power and System Integration duration. The [isolated corrections](CATALOGUE-EVIDENCE.md#corrections-applied-to-the-isolated-catalogue) use the observed Cobra and Skirmisher values. The effective System Integration timer is still open. See the [dated per-entry comparison and targeted game-panel checklist](CATALOGUE-EVIDENCE.md) for what the public sources establish and what still needs direct evidence.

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

The corrected catalogue has 476 listed prerequisite relationships across 92 entries. The initial wiki comparison agreed with 88 of 96 lists, including four empty lists (IDs 100, 124, 145 and 149). The initial comparison flagged five conflicting lists and three underspecified by the wiki. [Exact outstanding requirements](CATALOGUE-EVIDENCE.md#prerequisites-across-the-96-item-catalogue) identify the field to capture for each node. Separate prerequisites explicitly listed by the game from inherited requirements and product parent relationships.

Also verify the exact titles for the three clipped-title entries (IDs 19, 111 and 123) and the alternate names recorded for IDs 103, 133, 134, 141 and 146. Mark a name as a game label or a planner search alias as appropriate.

## Recheck economy values and provenance

- **Staff and deliveries.** The 120 staff figures, four sale prices and six-hour delivery delay match two dated wiki revisions. Obtain current readings for 15 ranks across Operations (four resource rates per rank), storage, delivery efficiency, defense and healing, plus current prices and an observed dispatch-to-arrival duration. Check the planner’s derived conservative delivery capacity separately from the reported efficiency.
- **Redistribution.** See the [field-level ledger](CATALOGUE-EVIDENCE.md#redistribution-and-field-provenance) for observed, Wiki-derived and modelled fields. The [data notices](THIRD-PARTY-NOTICES.md#brm5-data-and-fixtures) document attribution, the excluded files and the [confirmed license for the Wiki-derived portions](BRM5-DATA-LICENSE.md). Separate fixture and media permissions remain outside that grant. Capture media stay local.

Use fictional or redacted public evidence. Keep game-panel captures or video excerpts out of the repository unless their redistribution rights are clear. A row is ready to change when another maintainer can match the recorded observation to its stable ID and reproduce the affected calculation.
