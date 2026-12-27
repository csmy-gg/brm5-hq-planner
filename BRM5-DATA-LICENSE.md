# BRM5 Wiki-derived data license

The BRM5 community Wiki-derived portions listed below are available under the **Creative Commons Attribution-ShareAlike 3.0 Unported license (CC BY-SA 3.0)**. The license applies to the covered source material and our adaptations to the extent those rights apply. The planner's [MIT license](LICENSE) continues to cover eligible first-party code, documentation and original artwork. [CC BY-SA 3.0 legal code](https://creativecommons.org/licenses/by-sa/3.0/legalcode)

## Source and attribution

Credit the **contributors to “Headquarters” on the Blackhawk Rescue Mission 5 Wiki at Fandom**. The project extracted values from the article, normalized rank and resource fields into JSON, mapped selected research names to stable planner IDs, and added separately sourced observations and planner estimates alongside them. The article links identify the credited work and its revision history. [Headquarters](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters) · [Contributors and revision history](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?action=history) · [Source revision 43266](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=43266) · [Comparison revision 50424](https://roblox-blackhawk-rescue-mission-5.fandom.com/wiki/Headquarters?oldid=50424)

The site's Copyrights page identifies **CC BY-SA 3.0 Unported**, and site metadata points to CC BY-SA. The two examined article revisions contained no separate license declaration for the covered text and tables. Fandom's reuse guidance describes credit through an article or credited revision link, or by naming the contributors. The runtime [BRM5 data notice](public/BRM5-DATA-NOTICE.txt) carries the same credit and license link with the shipped catalogue. [Wiki Copyrights page, revision 1 via the MediaWiki API](https://roblox-blackhawk-rescue-mission-5.fandom.com/api.php?action=query&prop=revisions&revids=1&rvprop=ids%7Ccontent&rvslots=main&format=json) · [Fandom licensing help](https://community.fandom.com/wiki/Help:Licensing) · [Fandom reuse guidance](https://support.fandom.com/hc/en-us/articles/360035075654-I-want-to-reuse-text-or-images-from-a-Fandom-wiki)

## Covered fields in src/catalog.json

| Scope | Covered fields |
| --- | --- |
| Staff data, all 15 ranks under `wiki.staff` | `operationsPerDay` for the four resources, `storage`, `deliveryEfficiencyPercent`, `defenseEfficiencyPercent` and `healingEfficiencyPercent` |
| Economy | The four `wiki.sellPrices` values and `wiki.deliveryHours` |
| Selected prerequisite links | The listed Education relationships below, in both the text `prerequisites` and numeric `deps` representations |

| Research ID | Wiki-derived prerequisite IDs |
| ---: | --- |
| 137 · Cobra HD 3000 | 146, 147, 152, 154, 156, 158, 159 |
| 138 · Matrix 2 | 146, 147, 148, 151, 152, 153, 154, 156, 158, 159 |
| 140 · M320A1 | 148, 151, 153, 154, 156, 157, 158 |

Retain the source and contributor credit, license URI and existing notices when sharing the covered material. Identify your changes when sharing an adaptation, apply the license's ShareAlike terms to the covered adaptation, and preserve the recipient's ability to exercise the licensed rights. Keep those conditions with an extract or bundle that contains the covered fields.

The rest of the mixed catalogue and the independently transcribed fixtures retain their separate provenance and existing exclusions. The planner's internal IDs and calculations are its own conventions. Conservative delivery unit capacity is a planner estimate derived from the licensed efficiency input. Game names, marks, art, images, recordings and raw Wiki exports are outside this notice. See the [full scope and exceptions](THIRD-PARTY-NOTICES.md#brm5-data-and-fixtures) and [evidence ledger](CATALOGUE-EVIDENCE.md#redistribution-and-field-provenance).
