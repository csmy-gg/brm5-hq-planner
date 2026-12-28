# Update log

Short release notes for BRM5 HQ Planner, newest first. The version shown in the app matches these headings.

Version numbers describe the size of an update: **major.minor.patch**. The first number is a large app, code or UI overhaul; the second is a noticeable user-experience improvement; the third is a small fix or subtle change. Increasing a higher number resets the lower numbers to zero.

## [2.1.0] — 2026-12-31

- Added up to four resource targets in one stockpile with shared storage checks.
- Kept cash and resource targets separate when changing goals.
- Coordinated production and surplus deliveries across stockpile targets.
- Fixed research starts being offered with slightly too little stock.
- Fixed cash edits with fractional resource balances.
- Recovered from incomplete or invalid forecast replies.
- Fixed decimal stockpile targets at exact capacity and forecasts that stalled just short of a reachable target.
- Separated incoming payments from the amount still needed.
- Added a next objective for research, cash and resource goals based on your recorded HQ and session plan.
- Highlighted the most relevant bottlenecks, with shortcuts to review requirements and upcoming events.
- Added expandable forecast explanations for estimated dates, planning assumptions and goals beyond the 160-visit window.
- Fixed the session plan showing an old goal or a false completion while a new forecast was loading.
- Added a local fallback for unreadable forecast results and a retry option if calculation fails.
- Fixed manually added check-in items appearing as planned research starts after closing the check-in.
- Improved the contrast of the target label in light mode.
- Kept goal progress visible on narrow screens with enlarged text.

## [2.0.2] — 2026-12-27

- Added an MIT license for the planner code and original artwork, with separate attribution and a CC BY-SA 3.0 notice for identified Wiki-derived data.
- Replaced the planner icons and updated third-party credits.
- Corrected several research costs, power requirements, timers, and prerequisites, and made the 70mm M151 HE Rockets searchable by their previous name.

## [2.0.1] — 2026-12-26

- Updated Vite to fix a security vulnerability in its development server (CVE-2026-140097).

## [2.0.0] — 2026-12-24

- Redesigned the session overview, balance editor and navigation for phones and larger screens.
- Added a research cost review that counts shared prerequisites once and shows remaining shortfalls.
- Moved research search and filters into separate pop-outs and added sorting by name, cost, duration and power.
- Added a one-time welcome for returning players that waits until check-in and save dialogs close.
- Added a save indicator for unsaved edits, local saves, account sync and errors.
- Updated the HQ illustration and separated setup completion from backup actions.
- Added live staffing totals, clearer rank inputs and warnings when assignments exceed available staff.
- Added an “All research complete” message when every item is confirmed.
- Fixed a false change warning when starting an extra check-in immediately after finishing a visit.
- Improved keyboard focus, theme contrast and small-screen layouts.
- Reduced backup file sizes and restored support for large exports from long-running HQs.
- Added a fuel replacement option for cash shortages when storage is full.
- Protected saved research from incomplete, conflicting or unsupported backup records.
- Fixed unnecessary delivery suggestions caused by rounding fractional production.
- Kept the check-in refresh button readable at larger text sizes.
- Prevented delayed account responses from replacing newer progress in another tab.
- Restored the choice between guest and account saves after reconnecting.
- Closed account comparisons and recovery prompts when a session ends.
- Fixed a startup failure when the browser blocks storage access.

## [1.5.1] — 2026-12-16

- Corrected Mechanical Joining III to 30 hours and 15 minutes. BRM5 displays `6:15:00`, but the research takes an additional 24 hours.

## [1.5.0] — 2026-12-12

- Added a Christmas theme you can preview and keep from Appearance settings.
- Added an optional Christmas invitation that restores your previous look on 2 January.

## [1.4.4] — 2026-12-11

- Corrected Cosmetic & Indicative Finishing III to take 24 hours.

## [1.4.3] — 2026-12-04

- Fixed minor bugs.

## [1.4.2] — 2026-11-27

- Adjusted 7.62x51mm NATO Linked Ammunition values after the in-game update: $8,500 research cost and 140% research power.
- Adjusted 12.7x99mm NATO Linked Ammunition values after the in-game update: $10,000 research cost and 160% research power.
- Adjusted M151 HE Air-to-Ground Rockets values after the in-game update: $24,500 research cost and 180% research power.

## [1.4.1] — 2026-11-17

- Improved planning engine
- Bug fixes

## [1.4.0] — 2026-11-06

- Added extra check-ins before a scheduled visit without moving that visit.
- Plan extra-visit research, deliveries and staffing using the actual time until the scheduled check-in.
- Protect extra completion and recorded actions against duplicate submissions.

## 🎃 [1.3.0] — 2026-10-30 🎃

- Added editable resource tiles and Save current stock directly to the daily overview.

- Added a focused Easy-mode daily view with balances, next actions and upcoming deadlines.
- Added shared background forecast calculation to keep the interface responsive without reducing planning checks.
- Clarified check-in staffing comparisons and standardized research durations.
- Improved mobile cards, department editing and access to recent changes.
- Added a Halloween color theme with a matching sidebar, forms and dialogs.
- Added an optional Halloween invitation for 30 October–1 November, with automatic restoration of the previous theme on 2 November (Europe/Prague).
- Added a collapsed Seasonal Themes section in Appearance for year-round manual selection.

## [1.2.2] — 2026-10-28

- Corrected Machining IV research cost from $16,000 to $15,000.
- Kept small patch updates quiet after refreshing, without the post-update announcement popup.

## [1.2.1] — 2026-10-25

- Added a feedback button beside the date with an email option and the Discord contact csmy.

## [1.2.0] — 2026-10-24

- Added specific daily visit times alongside the existing hours-between-visits schedule.
- Added a four-visit schedule preview, time validation and daylight-saving explanations.
- Updated research, production, delivery and raid-buffer planning to use each actual gap between visits.
- Preserved unfinished sessions and existing schedules when switching to daily times.
- Updated the setup guide with daily scheduling instructions.
- Added a dismissible update message linking to Schedule settings and the Full Update Log.

## [1.1.0] — 2026-10-22

- Added this update log, linked from the repository README.
- Added the current app version to the website footer and public build metadata.
- Added a discreet repository and update-log section under Settings → Account & data → About this project.
- Added an AI-assistance credit for ChatGPT and OpenAI Codex.
- Added versioned GitHub Releases so release notes are accessible from the repository homepage.
- Added release checks for matching package versions, dated release notes and version increases when app code changes.

## [1.0.0] — 2026-10-22

Baseline recorded when versioned release notes were introduced. Earlier updates shared the package version 1.0.0; this date records the baseline, not the original launch date.

- Added research planning with prerequisites, shared power and short follow-up research within each visit.
- Added session check-ins that record research, deliveries, balances and Operations assignments.
- Added guest saves, optional account sync, backup import/export and action history.
- Added Easy and Advanced modes, themes, accessibility settings and timezone selection.
- Added raid-aware production staffing and Fuel sales checked against replacement production.
- Added website update notifications that protect unsaved edits.
- Added the estimated storage fill date and time, including the selected timezone.
- Changed resource balance controls to whole-number steps and rejected decimal resource entries when saving.
