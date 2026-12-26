# BRM5 catalogue source comparison

Reviewed 26 December 2026 (Europe/Prague) against the catalogue on `codex/oss-preparation` at `4a84b5bfd41410434ef0310e9fb5c1d8e4c1a958`. The December headquarters wiki revision identifies its research readings as 14 December, under game release 10.1.0. Its entries are community reports. The source comparison preserves the bundled values and does not establish a current in-game reading or change the licence scope of the catalogue and fixtures. [December revision 50424](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=50424) · [Dated revision via API](https://roblox-blackhawk-rescue-mission-5.fandom.com/api.php?action=query&prop=revisions&revids=50424&rvprop=ids%7Ctimestamp%7Ccontent&rvslots=main&format=json) · [Source and rights inventory](DATA-SOURCES.md#brm5-catalogue-and-test-data)

## The 25 entries without dated local fixtures

All 25 have a matching wiki row and agree on cash and each of the four material costs. Twenty-two also agree on power and time. The time column compares the planner's value to the wiki's reported display, which can differ from actual elapsed time. The listed requirements column compares the wiki's previous research and prerequisites to the planner's list by stable ID, normalizing aliases and group references. Nineteen entries agree on both comparisons.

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

The normalized sets agree for 88 entries, including the four roots with empty lists (100, 124, 145 and 149). Five entries have differences and three have an unenumerated requirement group. Wiki agreement confirms the secondary reference for Cobra, Matrix 2, M320A1 and the M441 parent link. M441 also agrees on zero materials, zero power and five seconds. This comparison checks listed relationships. The game may show a direct requirement, an inherited requirement or both in different places.

| ID | Unresolved claim | Smallest useful in-game capture |
| ---: | --- | --- |
| 139 | The wiki says all Manufacturing and Education (88 items). The planner has 82 and excludes IDs 2, 9, 18, 19, 21 and 23. Its recorded power is 50% against the wiki's 200%. | Full requirement list and power on the Skirmisher node. If the requirements are summarized, include an expanded view or the relevant tier III branch. |
| 137 | The planner and September wiki say 20s. December wiki says 60s. | Displayed Cobra duration. If a timer is already active, its initial time left can distinguish display from elapsed time. |
| 33 | December wiki explicitly records a 00:00:00 display. The planner uses 24h. | Displayed duration plus the first active timer reading, or dated start and ready observations if this research is already underway. |
| 31 | Both sets include the four Mathematics children. Mathematics is implicit through those children in the planner. The planner also lists Physics (150) and Chemistry (155), which the wiki does not list here. | Engineering Foundations requirement list, including any branch or category summary. |
| 154 | The planner lists Physics (150). The wiki adds Dynamics (148), Mathematical Logic (35) and Multivariable Models (147). | Waves & Optics requirement list. |
| 159 | The planner lists Chemistry (155). The wiki adds the same three Mathematics children as Waves & Optics. | Material Chemistry requirement list. |
| 107 | The planner lists Finishing (101). The wiki lists Surface Treatment, mapped to planner ID 10, Material Conditioning. ID 10 itself requires Finishing in both sets. An ID 10 dependency would add a step ahead of Surface Conditioning I and products that depend on it. | Surface Conditioning I requirement panel and exact label of the required node. |
| 142–144 | The wiki gives an aggregate prerequisite group without itemizing it. The planner explicitly lists the Skirmisher (139), the six tier III items above and no direct Science entries (149–159). Science may still be inherited through Skirmisher. | Rocket and both linked-ammunition requirement lists. Capture the parent association and any distinction between displayed and inherited requirements. |

A redacted panel sequence with the date, game build where visible, exact title and disputed fields is sufficient. Include all pages of long requirement lists. Balances, player names and account details are unnecessary. Leave any paid or time-consuming action for normal play.

## Public evidence checked before requesting panels

- **Cobra timing.** The September wiki and the Helios calculator give 20 seconds. Helios attributes its data to the same community wiki and game release 9.8.5, so it is useful as a historical cross-check. The December revision gives 60 seconds. [September revision 43266](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=43266) · [Helios HQ planner](https://heliosdev.net/hq-planner.html)
- **Displayed and elapsed times.** Reddit players report changes to costs and timers and a displayed value that can gain an extra day. The discussions checked do not attach a System Integration timer or establish its elapsed time. [10.0.3 changelog discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1xnksxh/changelog_for_1003/) · [Manufacturing research totals discussion](https://www.reddit.com/r/platinumfive/comments/1xufnqp/new_total_research_costs_for_the_manufacturing/)
- **Skirmisher and its ammunition.** Reddit posts discuss the overall research grind and ammunition prices. The 10.1 changelog discussion and the dated video chapter provide leads, with no confirmed readable power or requirement panel. [Player discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1xmxfna/just_got_the_skirmisher_its_not_worth_it/) · [10.1 changelog discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1y6iff7/changelog_for_101/) · [Video chapter at 46:02](https://www.youtube.com/watch?v=fAnxa2ttwEk&t=2762s)
- **M320A1 and M441.** A community equipment reference and Reddit discussion support the equipment and ammunition pairing. The December wiki is the source for the specific research unlock conditions and figures. [Wattle equipment reference](https://brm5.wattle.wiki/wiki/M320A1) · [Reddit equipment discussion](https://www.reddit.com/r/BlackhawkRescue/comments/1w4jmbi/smoke_granade_leak/)
- **Education and Surface Conditioning.** The public research-lab overview covers the system and categories. Searches by item and prerequisite names did not yield itemized panels to settle the listed differences. [Research-lab overview](https://d.namu.moe/w/Blackhawk%20Rescue%20Mission%205/%EB%B3%B8%EB%B6%80/%EC%97%B0%EA%B5%AC%EC%86%8C)

The exact label checks, original source captures for older fixtures, current staff and delivery values, and catalogue redistribution rights remain in the [verification checklist](CATALOGUE-VERIFICATION.md). Source snapshots and the comparison audit are retained locally and excluded from the branch.
