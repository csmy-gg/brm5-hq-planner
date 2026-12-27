# Contributing to BRM5 HQ Planner

For a bug report, include the app version, browser, expected behavior, and steps to reproduce it with a fictional HQ. For a catalogue correction, include the stable research ID, the affected fields, the game version or observation date, and a public reference or your own observation. Avoid uploading game art or copied guide text as evidence.

- Check the [data sources and asset notices](DATA-SOURCES.md) before proposing a new dataset or asset. Include its source, author or rights holder, applicable terms and any changes you made.
- Use [local guest mode](README.md#run-locally) for development. Keep live player data, API keys, OAuth settings, exports, and personal screenshots out of issues and patches. If you suspect a credential leak, use the project's published contact channel to report it privately. Send the affected location and a description without the credential.
- Preserve research IDs and backup compatibility. Include a focused regression test for changes to calculations, save validation or scheduling. Use fictional data and a separate test environment for account-related checks.
- Run `npm test`, `npm run check:release` and `npm run build`. Describe the checks you ran, and include steps for reviewing any visible behavior change.
- Follow the [project release instructions](AGENTS.md). Keep a patch focused and list any user-facing changes in the changelog when preparing a release.

First-party contributions are accepted under [MIT](LICENSE). Submit only what you have permission to contribute. Keep third-party material separately attributed and review the [license scope and third-party notices](THIRD-PARTY-NOTICES.md) before adding it. Discuss substantial or mixed-source contributions with the maintainer first.
