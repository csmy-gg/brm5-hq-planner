# BRM5 HQ Planner 2.0.0 • guest preview review
19 December 2026 · AI-assisted development and QA with Codex

[Open candidate](http://127.0.0.1:5274/) · [Open baseline](http://127.0.0.1:5273/)

Both builds run on this computer, on separate origins. They have no account credentials. Test in a clean browser profile. To see the example, use the [fictional backup](output/example-hq.json) in a fresh preview only via Settings → Account & data → Import backup. It replaces that test guest. Pick Blueprint and compact layout in Appearance, then All items. Screenshots freeze time at 13:00 Prague on Dec 19. Manual testing uses the real clock.

| Matched scene | 1.5.1 | 2.0.0 |
|---|---|---|
| Desktop | [Before](output/playwright/before-chromium/home-1440.png) | [After](output/playwright/preview-chromium/home-1440.png) |
| Phone | [Before](output/playwright/before-chromium/home-390.png) | [After](output/playwright/preview-chromium/home-390.png) |
| Tablet | [Before](output/playwright/before-chromium/home-768.png) | [After](output/playwright/candidate-chromium/home-768.png) |
| First visit | [Before](output/playwright/before-chromium/first-390.png) | [After](output/playwright/candidate-chromium/first-390.png) |
| Research | [Before](output/playwright/before-chromium/home-1440-research.png) | [After](output/playwright/candidate-chromium/home-1440-research.png) |

## Second review · 19 December

Local guest build `build-0d6101db-f217-4a55-b1b3-5236f1b2deaa`. The app uses the same preview address and local storage. Refresh any older tab after saving drafts. No production changes.

| Area | Revised behavior | Evidence |
| --- | --- | --- |
| [Setup](http://127.0.0.1:5274/#guide) | A distinct finish row follows the backup controls with a 26.4 px desktop gap and 21.6 px phone gap. Original wording retained. | [Desktop](output/playwright/candidate-chromium/fresh-finish-1440.png) · [Phone](output/playwright/candidate-chromium/fresh-finish-390.png) |
| [Current session](http://127.0.0.1:5274/#today) | The angled blueprint now shows the island airfield, runway, helipad, tower, hangars and support buildings from the supplied max-HQ references. It is an illustration, independent of stored level. | [Drawing](output/playwright/candidate-chromium/diagram.png) · [Phone](output/playwright/candidate-chromium/widget-390.png) |
| [Staff](http://127.0.0.1:5274/#staff) | Select a department, enter ranks, check the available count and save. Assignment capacity uses saved values. A warning explains when saving fewer staff will reduce assignments. Advanced mode adapts between a table, paired departments and a single column. | [Previously](output/playwright/preview-chromium/original-staff-1440.png) · [Desktop](output/playwright/candidate-chromium/refined-staff-1440.png) · [Phone](output/playwright/candidate-chromium/refined-staff-390.png) · [Advanced](output/playwright/candidate-chromium/wide-roster-1440.png) |
| [Research](http://127.0.0.1:5274/#research) | Search and Filters have independent pop-outs. Phone sheets prevent taps reaching controls underneath. Clear filters preserves the query, and Clear below the toolbar resets both. Layout is kept. | [Board](output/playwright/candidate-chromium/refined-board-1440.png) · [Search](output/playwright/candidate-chromium/refined-search-1440.png) · [Filters on phone](output/playwright/candidate-chromium/refined-filters-390.png) |

**Second review verification**

- Eleven targeted scenarios passed in each of Chromium, Firefox and WebKit. Tests cover invalid counts in two departments, unsaved edits, assignment caps and automatic reductions, save and reload, Escape, tap-through, no results and separate resets. Chromium found and verified fixes for a one-frame pop-out placement issue and competing validation focus in hidden departments.
- Thirteen broader scenarios passed in Chromium and Firefox. WebKit passed 12 of 13 in the first full run. Immediate extra check-in failed on both the original v1.5.1 and the redesign. The previous dialog's deferred close could cancel a new forecast. Fixed in the preview and verified the failed case, draft preservation and staffing on a targeted WebKit rerun. The rapid transition regression passed four cycles per engine with the entire saved guest profile compared after every discard. Revision and scheduled-visit checks remain in place.
- Chromium captured 35 targeted views across five sizes with no measured overflow or logged errors. The last Advanced roster pass checked all 96 numeric inputs across nine width and text-size combinations. No clipping detected. The expanded axe scan found zero violations in 17 theme and interface states. These are automated checks. Real screen reader, physical keyboard and mobile keyboard testing remain open.
- Final local build and 196 project tests passed. Targeted type checks include the six new JS modules. Lint retained the previous 15 warnings. Some checks were carried forward after the last localized check-in and Advanced layout changes. Final checks targeted those changes. The earlier recording dry run below predates these changes.

## What changed
The overview leads with visit time, action and goal. The original logo and local fonts stay. The HQ drawing and navigation icons are original SVG. The sidebar exposes previously hidden destinations. Mobile keeps three frequent actions accessible and puts secondary destinations in Menu. The guide keeps its wording. Balances, status corrections, sort, search and filter controls are closer to the relevant work. Temporary checkboxes compare research costs, including unique prerequisites, current stock and cash reserve. Use View to jump to a requirement. Clearing or reloading drops the comparison. No profile migration, game-data edit, new production dependency or authentication change.

## Test record
- Baseline 192/192. Candidate 196/196 including all individual prerequisite cost paths, overlapping selections, reserve, running/completed items and stable sort. Guest production builds passed. Release check against 9cbd9b0bacc3d3ae39d2f0ea447e039e7d534b8d and explicit working version comparison passed. Local changes remain uncommitted. Repeat against actual committed HEAD before shipping.
- Original nine Chromium flows passed before and after. Expanded suite passed 13/13 in Chromium and Firefox. WebKit initially passed 11/13. Explicit skip focus and document Escape fixed the two failures, both passed on targeted reruns plus large text in WebKit and Chromium. Results combine runs. No unexpected failed requests or browser console errors reported. Raw full logs in output/*.log, latest targeted runs replace flows.json.
- Covered five-step setup controls, selection reversal, section links, feedback and privacy, stock validation, staff, allocation, delivery, research deduction and already-paid actions, timer correction, filters, sorting, shared costs, rapid input, settings discard/save, restore/undo, import/export, invalid backup, refresh, draft retention, check-in, extra visit, mobile menu, skip link, reduced motion and a simulated 100ms request delay.
- Chromium viewport audit used 320×640, 375×812, 390×844, 412×915, 384×824 (S23 Ultra approximation), 768×1024, 1024×768, 1440×900, 1920×1080, 2560×1440, 3440×1440, 844×390, 915×412, 824×384 and 568×320. No document overflow reported. Fixed candidate 320px title wrap, oversized branding at 150%, missing Easy links and stale keyboard menu. Some long native select values can truncate at very large text sizes.
- Axe WCAG A/AA subset on six themes, Blueprint settings and check-in found no violations on the second candidate pass. Original light and Christmas had contrast failures. Static design detector still flags possible contrast combinations and styling patterns, so manual checks remain worthwhile. No screen-reader certification. Temporary ESLint recommended rules found zero errors and 15 unused-symbol warnings. Targeted TypeScript checkJs passed for the four new app modules and imported dependencies. No full-project type or lint script exists.
- Untested includes real OAuth, remote sync and database integration, production update propagation, physical devices, every possible control/state combination and the whole live Shorts pipeline. No private data was read. See the second review for later targeted verification.

## Performance
Five measured trials after warm-up, separate guest contexts, Chromium local build, medians. These are development observations. Mobile is a viewport, with desktop CPU. The right-hand figures use the second-review build. The baseline was measured earlier on this PC. Timings are sensitive to background load. No field or bandwidth claims.

| Metric | Desktop before → after | Mobile before → after |
|---|---|---|
| Load event ms | 158.9 → 176.8 | 154 → 189.2 |
| First contentful paint ms | 84 → 32 | 80 → 184 |
| Layout shift | .1659 → 0 | .5502 → .0001 |
| Filter work ms | 8 → 7.93 | 7.91 → 8.59 |
| Long task total ms | 77 → 119 | 73 → 126 |
| JS heap MiB after GC | 3.17 → 3.32 | 3.20 → 3.35 |
| Scroll intervals over 25ms of 34 | 0 → 0 | 0 → 0 |

The initial loading message can count as first paint. The board caches nodes to avoid rebuilding on repeated searches. More initial controls increased work. DOM size was 5,798 → 6,892 nodes. Final gzip JS 158.08 → 164.28 kB and CSS 13.99 → 22.36 kB. The theme-tinted vector illustration is 4.73 kB gzipped. The existing >500 kB JS build warning remains. Consider profiling deferred rendering of closed research details on a slower device.

## Recording
Recreated the Nov 29 guest Fabrication example with the same IDs and crop geometry. Recorded two silent, accelerated local WebMs in output/playwright/preview-chromium/video. Both hit the already-paid checkbox, started research and retained $5,000 and all resources. At 1265×712, after aligning the research section, the old pointer at 215,364 still hits. Mobile 390×844 used the actual control center. Five legacy crops fit below the title and above the 1120px overlay at 1080×1920. Some edge text and the last heading are cut by fixed crops. Reframe using measured panel bounds before recording a real Short. The external recorder, subtitle synchronization, narration, schedules and publishing were untouched.

## Release gate
Review this preview first. Before approval for production, resolve recording framing, test on real devices, check slower startup, and verify sign-in, save conflicts and recovery with a separate nonproduction test project if available. Recheck main for drift and rebase only the reviewed edits. Refresh the Prague changelog date, commit with a configured author and rerun release checks, builds, tests and a guest smoke pass. Only after explicit approval merge to main, verify Vercel READY, alias, version, build ID, assets and guest flow, then publish v2.0.0 at the deployed SHA. For rollback, restore the last verified production deployment (currently v1.5.1, dpl_BbXQJve9Gmywn8zn457mASETrk4q), verify the alias and assets and reconcile code by revert. Never reset HQ storage or delete historical tags.
