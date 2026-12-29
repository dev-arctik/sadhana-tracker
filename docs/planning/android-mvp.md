<!-- docs/planning/android-mvp.md
Build plan for the first Android version: phases, folder structure, privacy testing, risks and needed confirmations.
Product rules and the P and Q lists are in docs/overview.md; technical detail and T proposals are in docs/tech-overview.md.
-->

# Feature: Android MVP (first usable version)

**Type:** Implementation Guide
**Created:** 2026-12-29
**Last modified:** 2026-12-29
**Status:** Planning. No code exists.

## Goal

A first version that a small group can use on real phones: record daily sadhana offline, keep a mala streak, share with mentors and a counsellor, and receive updates from GitHub Releases. See the [overview](../overview.md) and the [technical overview](../tech-overview.md).

The phases and their order are a **Proposed** plan. Each phase ends with a check on an Android phone. There are no calendar estimates.

## Before a phase starts

Each phase needs these answers first. "Confirm" means a yes or no on a proposal; "answer" means an open question.

| Phase | Confirm | Answer |
|-------|---------|--------|
| 0 | P1 (tools), T1, T10 (release), T15 (folders) | Q2 app name, package name and GitHub account; where signing key backups live (part of Q8) |
| 1 | **P18 (how Google sign-in works)**, P13 (roles), P16 (deletion), and what shapes the tables and row rules: P2, P9; T2, T3, T5, T6, T9, T11, T14 | Q2 Supabase region; Q4 (unproven mentors); Q7 (minors); Q8 (who holds Supabase) |
| 2 | P17 (empty and zero) | Q1 (marks or raw values); Q6 (seva) |
| 3 | P5 (week and month views), P12 (goal change), T4 | |
| 4 | T7 (sync and conflict rule), T8 (time zone) | |
| 5 | P3 (counsellor swap), P4 (removing links) | Q5 (ask again, block) |
| 6 | P5 (comments) | |
| 7 | P2, P8, P9 | Q3 (same names); Q9 (hiding the streak) |
| 8 | P5 and P15 (reminder, no push), T12 | |
| 9 | T13 (backups), T16 (developer verification) | Q8 (who pays) |

P6, P7, P10, P11 and P14 are decided (2026-12-29). The small details still Proposed can be settled during their phase and do not block it: Phase 2, P10 (own time zone; date shown and changeable) and P11 (noon rule); Phase 3, P6 (no time limit on missed days); Phase 6, P14 (who may delete a comment; the writer losing access when the link ends).

## Phases

### Phase 0: Shell app and release path

- **Goal:** prove that an app can be built, downloaded and updated before writing features.
- **Build:** an empty Material 3 app with tabs; `.env.example`; a GitHub Actions workflow that builds and signs an APK; the signing key and its backups.
- **Done when:** on a phone, the APK is downloaded from Releases and installed, then a second version is published and installed over it. React Native Paper and the date pickers work on Expo SDK 58 (if not, use `@expo/ui`).
- **Automatic tests:** type check and lint (code style check); the certificate fingerprint check in the release workflow.
- **Depends on:** nothing.

### Phase 1: Sign-in and set-up

- **Goal:** a person signs in and has a profile.
- **Build:** Google sign-in through Supabase (Decided), by the method confirmed for P18; name, role and goal screen; all database tables, row rules and grants from the first migration, with their tests. Functions for set-up (`create_profile`, `change_role`) plus `delete_my_account`, so its permissions are checked early. Other functions arrive with the phase that uses them.
- **Done when:** on a phone, a new person signs in with Google, sets name, role and goal, closes the app, and is still signed in.
- **Automatic tests:** pgTAP tests for every table, including signed-out callers; `create_profile`; `delete_my_account` on a real Supabase project.
- **Depends on:** Phase 0.

### Phase 2: Daily card, offline

- **Goal:** record a day with no internet.
- **Build:** the card screen; SQLite storage with the `needs_sync` mark; missed days; the 02:00 rule; the sleep time meaning.
- **Done when:** in aeroplane mode, a card is filled, saved and still there after restarting the app; at a time between 00:00 and 02:00 the app shows yesterday as "today".
- **Automatic tests:** date logic (02:00 boundary, time zones), sleep time rule, empty versus 0, input limits matching the database.
- **Depends on:** Phase 1.

### Phase 3: Streak, goal change and views

- **Goal:** the streak and history are correct.
- **Build:** streak calculation on the phone; goal change in settings; week and month views.
- **Done when:** on a phone, meeting the goal raises the streak, a missed day breaks it, filling that day repairs it, and a new goal affects today and later only.
- **Automatic tests:** one shared list of streak cases, run against both the phone function and the database function.
- **Depends on:** Phase 2.

### Phase 4: Sync and conflicts

- **Goal:** cards reach the server safely.
- **Build:** sync in the order goals, cards, fetch; retries; the conflict rule; errors shown on the card.
- **Done when:** cards made in aeroplane mode appear on the server after reconnecting; the same day edited on two phones (or a phone and an emulator) ends with the later card on both.
- **Automatic tests:** `save_card` returning false for an older edit; a future `edited_at`; slow phone clock; a waiting card not overwritten by a fetch; a bad card not retried forever.
- **Depends on:** Phases 2 and 3.

### Phase 5: Links

- **Goal:** connect devotees with mentors and a counsellor.
- **Build:** a simple find-by-name to pick the person (using `search_people`); request, accept, decline, cancel, end; change counsellor.
- **Done when:** on two phones, each side can send a request and the other accepts; a second counsellor is refused; a counsellor swap works in one step.
- **Automatic tests:** `request_link`, `answer_link`, `end_link`, `my_links`, role rules, `change_role`, and two requests at the same moment.
- **Depends on:** Phase 1.

### Phase 6: My devotees and comments

- **Goal:** a mentor or counsellor can review a devotee.
- **Build:** list of devotees; week view of a devotee; comments.
- **Done when:** on two phones, the mentor sees the devotee's days including older ones, cannot change them, and writes a comment the devotee sees. After the link ends, the mentor sees nothing.
- **Automatic tests:** helper read access, mentor cannot edit, comment visibility between two mentors.
- **Depends on:** Phases 4 and 5.

### Phase 7: Visibility, search and friend profile

- **Goal:** friends see exactly what was ticked.
- **Build:** the checkboxes and visibility switch (the "What others see" screen); the full search screen; the friend profile.
- **Done when:** on two phones, ticking and unticking changes what the other sees, and turning visibility off leaves only the name.
- **Automatic tests:** `friend_profile` returns only ticked keys; 7-day limit; hidden person in `search_people`.
- **Depends on:** Phases 4 and 5.

### Phase 8: Reminder, updates, settings, account deletion

- **Goal:** the everyday extras.
- **Build:** evening reminder; update notice from `latest.json`; settings; delete account button; sign out with warning. The very first version given to users must already read `minVersionCode`, so nothing goes to users before this phase is done.
- **Done when:** on a phone, a reminder appears for an empty card and not for a filled one; an older installed version shows the update notice; deleting a test account removes its data.
- **Automatic tests:** version comparison; reminder scheduling logic; deletion removes all rows.
- **Depends on:** Phases 0 to 7.

### Phase 9: Before real users

- **Goal:** safe to hand to a small pilot group.
- **Build:** nightly encrypted backup in a private repository; a practised restore; privacy checks on the production project; a plain privacy note for users; the developer verification decision.
- **Done when:** a backup has been restored successfully, the privacy cases below pass on the production project with test accounts, and pilot users have installed the app on their phones.
- **Automatic tests:** the backup job reports failure clearly; all database tests pass.
- **Depends on:** Phase 8.

## Folder structure (Proposed, T15)

```
src/
  app/              screens (expo-router)
  features/
    card/
    streak/
    links/
    sharing/
    search/
    settings/
    updates/
  lib/
    db/             SQLite
    sync/
    supabase/
  ui/               shared screen parts
supabase/
  migrations/
  tests/            pgTAP files
.github/workflows/
docs/
```

Streak and date logic are plain functions with unit tests. The phone and the server both calculate the streak, so one shared list of test cases is used for both.

## How the privacy rules get tested

| Level | What | When |
|-------|------|------|
| 1 | pgTAP database tests in CI | Every change |
| 2 | A few calls through the real supabase-js client with two test users | With level 1 where a test project is available, and before a release |
| 3 | By hand on two phones | Before each release that touches sharing |

Named cases that must be covered:

| Who | Tries | Result |
|-----|-------|--------|
| Unrelated person | Read another's profile, cards, entries, goals, links, comments | 🚫 |
| Unrelated person | Open a friend profile | ✅ only ticked keys appear |
| Person with a pending request | Read the devotee's cards | 🚫 |
| Removed mentor | Read cards or own old comments | 🚫 |
| Any friend, visibility off | See anything but the name | 🚫 |
| Signed-out caller | Any table or function | 🚫 |
| Mentor | Edit a devotee's card | 🚫 |
| Anyone | Add a second active counsellor | 🚫 |
| Side that asked | Accept own request | 🚫 |
| Another mentor | Read a comment they did not write | 🚫 |
| Active mentor or counsellor | Read all cards, including old ones | ✅ |

## Risks

| Risk | What to do |
|------|------------|
| Signing key lost: no updates ever | Two backups in separate places, password in a password manager |
| A privacy rule is wrong | Tests from the first migration; hand checks before release; remove default function rights in every new migration |
| Data lost (free plan has no backups) | Nightly dump and practised restore before real users |
| Free project paused when unused | Watch for the warning; a paused project can be restored for up to 1 year |
| React Native Paper does not work on SDK 58 | Checked in Phase 0; fallback `@expo/ui` |
| Google developer verification in 2027 makes installing hard | Decide before the rollout (T16) |
| Old app versions keep running | Database changes add first, remove later; `minVersionCode` from the first release |
| Sleep time meaning changed after data exists | The meaning is decided (P11: the night before) and must not change after real data exists |
| People share more than they expect | Say plainly that ticked items are visible to anyone with an account, strangers included (P7, decided) |

Untested points are listed under [Not verified](../tech-overview.md#not-verified).

## Proposed and Open

**Proposed:** this phase plan, the folder structure (T15), the testing levels (T14), every P and T item named in the table "Before a phase starts", and the remaining details of P6, P10, P11 and P14 listed under that table.

**Decided (2026-12-29):** P7, and the main parts of P6, P10, P11 and P14 (see the [overview](../overview.md#decided-from-the-proposals-2026-12-29)).

**Open:** Q1 to Q9, listed in the [overview](../overview.md#open-questions).
