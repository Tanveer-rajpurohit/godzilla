# Godzilla

A daily app for fixing your life one small action at a time: get strong at home,
eat enough, speak better English, and get comfortable around people.

**Status:** planning. The spec and the first tests are written; the app is not built yet.

- [SPEC.md](SPEC.md): what the app does and how each goal is checked
- [docs/PLAN.md](docs/PLAN.md): stack, packages, folders and build order
- [docs/TRAINING.md](docs/TRAINING.md): the training programme in plain words
- [docs/SPEAKING.md](docs/SPEAKING.md): English, confidence and talking to people

## Run the tests

```sh
cargo test --no-fail-fast
```

They fail until the rules are built. That is on purpose: tests come first.
