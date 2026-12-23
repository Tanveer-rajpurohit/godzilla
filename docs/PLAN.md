# Build plan

## Stack

| Part | Choice | Why |
|---|---|---|
| Rules | Rust, `crates/core`, no packages | Same behaviour on phone and PC, tests run in seconds |
| App shell | Tauri 2 | One codebase for Windows and Android |
| Screens | React, TypeScript, Vite | Best tools for the motion this app needs |
| Storage | SQLite on the device | Offline, one file, easy to back up |

Not chosen: Dioxus. It is almost all Rust, but has fewer ready-made animation tools.

## Approved packages

| Package | Why |
|---|---|
| `tauri`, `tauri-build`, `@tauri-apps/cli`, `@tauri-apps/api` | App shell and the bridge to Rust |
| `rusqlite` (bundled SQLite) | Storage |
| `tauri-plugin-opener` | Open YouTube and the releases page in the browser |
| `tauri-plugin-updater` | Install a new version on Windows with one tap |
| `serde`, `serde_json` | Pass data to the screens, write backups |
| `react`, `react-dom`, `@types/react`, `@types/react-dom` | Screens |
| `vite`, `@vitejs/plugin-react`, `typescript` | Build and type checks |
| `gsap` | Stick figure and screen motion |
| `vitest`, `@playwright/test` | Screen tests and e2e tests |

Tools for the app build: Rust (GNU toolchain) with portable MinGW-w64 on drive D, and the
Android SDK and NDK. Visual Studio is not used because the PC is short on space. Tauri only
officially supports the Microsoft compiler on Windows, so every Windows build is checked by
opening the real app.

## Folders

    crates/core/    rules, no UI and no storage (exists)
    app/            React screens, e2e tests that drive the real app
    app/src-tauri/  Tauri shell, storage, commands
    docs/           plan and training guide

## Build order

1. Core rules: make the tests in `crates/core/tests` pass
2. Storage and backup
3. Design direction, then the Today screen
4. Workout logging, rest timer, stick figures
5. Weight, food and progress
6. Life reset, quests and posture
7. PC demo, then the signed APK and Windows installer on GitHub Releases

## If the repo ever goes public

The repo stays private for now. Before changing that:

- Replace any Godzilla film art and review the name: both belong to Toho.
- Check the full git history for personal data and keys.
- Android signing key lives only in GitHub secrets and one offline copy.
