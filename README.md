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

Without the two `EXPO_PUBLIC_SUPABASE_` values of `.env.example` the app works on the phone alone and has no sign-in.

`npm run check` runs the type check, the code style check and the tests. The `android/` folder is generated, so change `app.config.ts` instead of editing files there.

## Server database

The tables, the privacy rules and the functions are in `supabase/migrations/`, and their tests in `supabase/tests/`. GitHub runs the tests on a real Supabase. `npm run test:db` runs the same tests on a small Postgres inside Node, without Docker.

To try the sign-in in a development build without a Supabase project, run `npm run stand-in`, then `adb reverse tcp:54390 tcp:54390`, and start the app with `EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54390 EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=stand-in npx expo start`. A release build refuses such an address.
