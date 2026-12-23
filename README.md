# Godzilla

A daily app for getting strong and straight at home: train, eat enough, and keep going.

**Status:** the Windows app is complete. The Android app comes next.

- [SPEC.md](SPEC.md): what the app does and how each goal is checked
- [docs/PLAN.md](docs/PLAN.md): stack, packages, folders and build order
- [docs/TRAINING.md](docs/TRAINING.md): the training programme in plain words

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

## About the art

A personal, non-commercial fan project. Godzilla and the artwork belong to Toho Co., Ltd.
This project is not made, approved or sponsored by them.
