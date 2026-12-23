# Godzilla

A daily app for fixing your life one small action at a time: get strong at home,
eat enough, speak better English, and get comfortable around people.

**Status:** the Windows app is complete. The Android app comes next.

- [SPEC.md](SPEC.md): what the app does and how each goal is checked
- [docs/PLAN.md](docs/PLAN.md): stack, packages, folders and build order
- [docs/TRAINING.md](docs/TRAINING.md): the training programme in plain words
- [docs/SPEAKING.md](docs/SPEAKING.md): English, confidence and talking to people
- [Courses](app/src/content/courses): English, thinking on the spot, talking to people, fixing your life

## Build and open it

```sh
cd app
pnpm install
pnpm tauri build            # the app and its installer, in target/release
../target/release/godzilla.exe --demo   # sample data, separate from yours
```

## Run the tests

```sh
cargo test
cd app
pnpm test
pnpm tauri build --debug --no-bundle && pnpm e2e   # drives the real app
```
