# BRM5 HQ Planner

[Open the planner](https://brm5-hq-planner.vercel.app/) · [Changelog](CHANGELOG.md) · [Releases](https://github.com/csmy-gg/brm5-hq-planner/releases) · [Data sources and asset notices](DATA-SOURCES.md)

BRM5 HQ Planner is an independent fan-made tracker for Blackhawk Rescue Mission 5. Record your HQ’s research, balances, staff and deliveries, then plan what to do at your next visit. The planner uses recorded values and estimates. It has no connection to Roblox gameplay and performs no actions in the game.

Guest mode keeps progress in your browser and supports JSON backup import and export. The hosted planner also offers optional account sync. This project is unaffiliated with PLATINUM FIVE, GameLoaded Entertainment and Roblox.

## Run locally

Install **Node.js 24** and use its bundled npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) or the loopback URL Vite prints. A fresh checkout runs in guest mode with the Supabase variables unset. Open the setup guide and enter a fictional balance, roster and visit schedule to try a session. Use **Export backup** if you want to move a guest HQ to a different browser. For optional account sync in a separate environment, use a test Supabase project you control and substitute its URLs in the [account setup notes](ACCOUNT-SETUP.md).

## Checks

```sh
npm test
npm run check:release
npm run build
```

The standard checks run without account credentials. `npm run test:database` is an optional integration check for a separately configured test Supabase project.

## How it fits together

- `index.html` and `src/app.js` connect the browser interface and check-in workflow.
- `src/catalog.json`, `src/engine.js` and `src/planning.js` model research prerequisites, schedules, costs and production. Forecasts run in a Web Worker.
- `src/profile.js`, `src/backup.js` and `src/persistence.js` handle save validation, portable backups and local or optional account persistence. Database migrations live under `supabase/`.

See [contribution guidance](CONTRIBUTING.md) for reporting issues, verifying data corrections and testing save changes. Keep real HQ backups and account data out of public reports.

## Rights

First-party code, documentation and the new [original artwork](THIRD-PARTY-NOTICES.md#original-artwork-under-mit) are available under the [MIT License](LICENSE). See [license scope and third-party notices](THIRD-PARTY-NOTICES.md) for separate terms and exclusions. The bundled BRM5 catalogue and dated fixtures have their own provenance and are excluded from the software license. Built with assistance from ChatGPT and OpenAI Codex.
