<!-- README.md
Front page of the repository: what the app is, where the plans are, and how to run it.
-->

# Sadhana

A free Android app for ISKCON devotees to record their daily sadhana (rounds, reading, hearing, seva, sleep and phone time), keep a mala streak, and share it with their mentors and counsellor.

The app is being built and there is no release to download yet.

## Plans

- [What the app does](docs/overview.md)
- [How it is built](docs/tech-overview.md)
- [Build plan](docs/planning/android-mvp.md)

## Run it on a computer

You need Node 24, Java 17 and the Android SDK, plus an Android phone or emulator.

```bash
npm install
npm run android
```

`npm run check` runs the type check, the code style check and the tests. The `android/` folder is generated, so change `app.config.ts` instead of editing files there.
