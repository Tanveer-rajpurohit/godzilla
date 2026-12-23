# Godzilla

A daily app for getting strong and straight at home: train, eat enough, and keep going.

| Train | Eat | You |
|---|---|---|
| ![The day's workout, with a figure that shows the movement](docs/screenshots/train.png) | ![Protein left today and quick food buttons](docs/screenshots/eat.png) | ![The year's goal, daily quests and progress](docs/screenshots/you.png) |

On a PC:

![The workout next to the monster, which rises with every day in a row](docs/screenshots/windows.png)

The pictures show sample data.

## Get it

Open the [newest release](https://github.com/Tanveer-rajpurohit/godzilla/releases/latest):

- **Android 11 or newer:** download `Godzilla.apk` on the phone and open it. Allow installs from the browser when asked.
- **Windows:** download the file that ends in `setup.exe` and open it. If Windows warns about an unknown app, choose More info, then Run anyway.

The app says so when there is a newer version. Your data stays on your device.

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

## Build the Android app

Needs JDK 17, the Android SDK 36 and NDK 29, with `ANDROID_HOME` and `NDK_HOME` set. To sign it, put
`password`, `keyAlias` and `storeFile` in `app/src-tauri/gen/android/keystore.properties`. Git ignores that file.

```sh
cd app
pnpm tauri android build --apk --target aarch64 --target armv7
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
