<!-- docs/planning/android-mvp.md
Build plan for the first Android version: phases, folder structure, privacy testing, risks and needed confirmations.
Product rules and the P and Q lists are in docs/overview.md; technical detail and T proposals are in docs/tech-overview.md.
-->

# Feature: Android MVP (first usable version)

**Type:** Implementation Guide
**Created:** 2026-12-29
**Last modified:** 2026-12-29
**Status:** In progress. Phase 2 is built, Phase 0 is partly done, Phase 3 is being built, and the rest is not started. Checked against commit `97f1abf`.

## Goal

A first version that a small group can use on real phones: record daily sadhana offline, keep a mala streak, share with mentors and a counsellor, and receive updates from GitHub Releases. See the [overview](../overview.md) and the [technical overview](../tech-overview.md).

The phases are a **Proposed** plan. Each phase ends with a check on an Android phone. The checks recorded so far used a virtual phone (a phone simulated on a computer, Android 15), not a real one. There are no calendar estimates.

## Design and review

The design has a page "After the UI/UX review" (UI and UX mean the look of the screens and how easy they are to use). For the coming screens it is newer than the first designs, so it wins where they differ.

Every phase with screens is reviewed against [the UX checklist](../ui/ux-checklist.md) before it counts as done.

## Build order

**Order: 0, 2, 3, 1, 4, 5, 6, 7, 8, 9.** The owner agreed to build the daily card and the streak before sign-in, because they need no accounts. The phase numbers stay as they were, and the phases are listed below in number order.

## Before a phase starts

Each phase needs these answers first. "Confirm" means a yes or no on a proposal; "answer" means an open question.

| Phase | Confirm | Answer |
|-------|---------|--------|
| 0 | P1 (tools), T1, T10 (release), T15 (folders) | Q2 app name and package name, before the first release; where signing key backups live (part of Q8) |
| 1 | **P18 (how Google sign-in works)**, P13 (roles), P16 (deletion), and what shapes the tables and row rules: P2, P9; T2, T3, T5, T6, T9, T11, T14, T17 (temple or city) | Q2 Supabase region; Q4 (unproven mentors); Q7 (minors); Q8 (who holds Supabase); where photos are kept ([Known limits, item f](../tech-overview.md#known-limits-of-the-draft)) |
| 2 | P17 (empty and zero), P19 (starting goal), P20 (times that are refused), P21 (entries need a time) | Q1 (marks or raw values); Q6 (seva) |
| 3 | P5 (week and month views), P12 (goal change), T4 | |
| 4 | T7 (sync and conflict rule), T8 (time zone) | |
| 5 | P3 (counsellor swap), P4 (removing links), P22 (line when a link ends) | Q5 (ask again, block; there is a suggested answer) |
| 6 | P5 (comments), P23 (order of "My devotees") | |
| 7 | P2, P8, P9 | Q9 (hiding the streak; there is a suggested answer). Q3 is answered |
| 8 | P5 and P15 (reminder, no push), T12 | |
| 9 | T13 (backups), T16 (developer verification) | Q8 (who pays) |

**Phase 2 is already built with the proposed answers** for P17, P19, P20, P21, Q1, Q6 and the details of P10 and P11. They still need the owner's yes before real people record real data.

P6, P7, P10, P11 and P14 are decided (2026-12-29). The small details still Proposed can be settled during their phase and do not block it: Phase 2, P10 (own time zone; date shown and changeable) and P11 (noon rule); Phase 3, P6 (no time limit on missed days); Phase 6, P14 (who may delete a comment; the writer losing access when the link ends).

## Phases

### Phase 0: Shell app and release path

- **Status:** Partly done. Done: the app shell, `.env.example`, an automatic check and Android build on every push, and React Native Paper checked on Expo SDK 58. Not done: the signing key and its backups, the release workflow, and installing from Releases and updating over it.
- **Goal:** prove that an app can be built, downloaded and updated before writing features.
- **Build:** an empty Material 3 app with tabs; `.env.example`; a GitHub Actions workflow that builds and signs an APK; the signing key and its backups.
- **Done when:** on a phone, the APK is downloaded from Releases and installed, then a second version is published and installed over it.
- **Automatic tests:** type check and lint (code style check); the certificate fingerprint check in the release workflow.
- **Depends on:** nothing.

### Phase 1: Sign-in and set-up

- **Status:** Not started.
- **Goal:** a person signs in and has a profile.
- **Build:** Google sign-in through Supabase (Decided), by the method confirmed for P18; then three steps (Decided, D1 and D2): (1) name, with an optional photo and "Temple or city (optional)", and a line saying who can see them; (2) role; (3) daily goal, with a sentence that anyone with an account can see the streak, and then the first card opens. "What others see" is not part of the start. Keeping photos needs a solution first ([Known limits, item f](../tech-overview.md#known-limits-of-the-draft)). Also: all database tables, row rules and grants from the first migration, with their tests. Functions for set-up (`create_profile`, `change_role`) plus `delete_my_account`, so its permissions are checked early. Other functions arrive with the phase that uses them.
- **Takes over what is already on the phone:** a new person now signs in before the first card. But a phone may already have cards when sign-in arrives (today: phones used for testing), so sign-in must attach the cards, goals and unsaved drafts on the phone to the new account. It must bring the phone's goal history to the server before any card is sent, or old days are judged by the wrong goal ([Known limits, items b and e](../tech-overview.md#known-limits-of-the-draft)). No solution is chosen yet.
- **Done when:** on a phone, a new person signs in with Google, goes through the three steps, lands on the first card, closes the app, and is still signed in. On a phone that already had cards before sign-in existed, they are still there, each with the goal it had.
- **Automatic tests:** pgTAP tests for every table, including signed-out callers; `create_profile`; `delete_my_account` on a real Supabase project; the take-over of cards and goals from the phone.
- **Depends on:** Phases 0 and 2.

### Phase 2: Daily card, offline

- **Status:** Built, and checked on a virtual phone only. It also includes changing the daily goal in Settings (first planned for Phase 3) and a row showing the last seven days. It uses proposals that are not yet confirmed (see [Before a phase starts](#before-a-phase-starts)).
- **Goal:** record a day with no internet.
- **Build:** the card screen; SQLite storage with the `needs_sync` mark; missed days; the 02:00 rule; the sleep time meaning; "No seva today"; unsaved drafts.
- **Done when:** in aeroplane mode, a card is filled, saved and still there after restarting the app; at a time between 00:00 and 02:00 the app shows yesterday as "today".
- **Automatic tests:** date logic (02:00 boundary, time zones), sleep time rule, empty versus 0, input limits matching the database.
- **Depends on:** Phase 0.

### Phase 3: Streak, goal change and views

- **Status:** Being built.
- **Goal:** the streak and history are correct.
- **Build:** streak calculation on the phone; week and month views. Goal change in settings is already done (Phase 2).
- **Done when:** on a phone, meeting the goal raises the streak, a missed day breaks it, filling that day repairs it, and a new goal affects today and later only.
- **Automatic tests:** one shared list of streak cases, run against both the phone function and the database function.
- **Depends on:** Phase 2.

### Phase 4: Sync and conflicts

- **Status:** Not started.
- **Goal:** cards reach the server safely.
- **Build:** sync in the order goals, cards, fetch; retries; the conflict rule; errors shown on the card. Before writing it, read [Known limits of the draft](../tech-overview.md#known-limits-of-the-draft), items a to e.
- **Done when:** cards made in aeroplane mode appear on the server after reconnecting; the same day edited on two phones (or a phone and an emulator) ends with the later card on both.
- **Automatic tests:** `save_card` returning false for an older edit; a future `edited_at`; slow phone clock; a waiting card not overwritten by a fetch; a bad card not retried forever; goals sent before cards.
- **Depends on:** Phases 1, 2 and 3.

### Phase 5: Links

- **Status:** Not started.
- **Goal:** connect devotees with mentors and a counsellor.
- **Build:** a simple find-by-name to pick the person (using `search_people`); an offer on Today to find a guide, which can be closed with "Not now" (Decided, D2); a profile with a large photo and the temple or city line (Decided, D1); request, accept, decline, cancel, end; change counsellor; one quiet line in People when a link ends (P22, suggested, not confirmed). Before writing it, read [Known limits of the draft](../tech-overview.md#known-limits-of-the-draft), items f and h to j.
- **Done when:** on two phones, each side can send a request and the other accepts; a second counsellor is refused; a counsellor swap works in one step.
- **Automatic tests:** `request_link`, `answer_link`, `end_link`, `my_links`, role rules, `change_role`, and two requests at the same moment.
- **Depends on:** Phase 1.

### Phase 6: My devotees and comments

- **Status:** Not started.
- **Goal:** a mentor or counsellor can review a devotee.
- **Build:** list of devotees, in one fixed order: new comments first, then the longest time without a card, then the name (P23, suggested, not confirmed); week view of a devotee; comments. Before writing it, read [Known limits of the draft](../tech-overview.md#known-limits-of-the-draft), item g.
- **Done when:** on two phones, the mentor sees the devotee's days including older ones, cannot change them, and writes a comment the devotee sees. After the link ends, the mentor sees nothing.
- **Automatic tests:** helper read access, mentor cannot edit, comment visibility between two mentors.
- **Depends on:** Phases 4 and 5.

### Phase 7: Visibility, search and friend profile

- **Status:** Not started.
- **Goal:** friends see exactly what was ticked.
- **Build:** the checkboxes and visibility switch (the "What others see" screen, reached from Settings only, D2); the full search screen; the friend profile. Before writing it, read [Known limits of the draft](../tech-overview.md#known-limits-of-the-draft), items f, i and j.
- **Done when:** on two phones, ticking and unticking changes what the other sees, and turning visibility off leaves only the name.
- **Automatic tests:** `friend_profile` returns only ticked keys; 7-day limit; hidden person in `search_people`.
- **Depends on:** Phases 4 and 5.

### Phase 8: Reminder, updates, settings, account deletion

- **Status:** Not started.
- **Goal:** the everyday extras.
- **Build:** evening reminder, offered on Today on the day after the start and not during the start (Decided, D2); update notice from `latest.json`; settings; delete account button; sign out with warning. The very first version given to users must already read `minVersionCode`, so nothing goes to users before this phase is done.
- **Done when:** on a phone, the reminder is offered on Today on the day after the start, a reminder appears for an empty card and not for a filled one; an older installed version shows the update notice; deleting a test account removes its data.
- **Automatic tests:** version comparison; reminder scheduling logic; deletion removes all rows.
- **Depends on:** Phases 0 to 7.

### Phase 9: Before real users

- **Status:** Not started.
- **Goal:** safe to hand to a small pilot group.
- **Build:** nightly encrypted backup in a private repository; a practised restore; privacy checks on the production project; a plain privacy note for users; the developer verification decision.
- **Done when:** a backup has been restored successfully, the privacy cases below pass on the production project with test accounts, and pilot users have installed the app on their phones.
- **Automatic tests:** the backup job reports failure clearly; all database tests pass.
- **Depends on:** Phase 8.

## Folder structure (Proposed, T15)

What exists today (tests sit in `__tests__` folders beside the code):

```
src/
  app/              screens (expo-router), with (tabs)/ and day/[date]/
  features/
    card/
  lib/
    db/             SQLite
    dates.ts
    use-today.ts
  ui/               shared screen parts
.github/workflows/
  check.yml
docs/
```

The full planned layout:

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
| Any friend, visibility off | See the photo or the temple or city, in search, a request or the profile | 🚫 |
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
| Cards already on a phone when sign-in arrives get the wrong goal on the server, so "goal met" changes on old days | Phase 1 brings the goal history over before any card is sent ([Known limits, item b](../tech-overview.md#known-limits-of-the-draft)) |
| A photo stays reachable after its owner hides the profile or deletes the account | Settle how photos are kept before Phase 1 ([Known limits, item f](../tech-overview.md#known-limits-of-the-draft)) |
| A privacy rule is wrong | Tests from the first migration; hand checks before release; remove default function rights in every new migration |
| Data lost (free plan has no backups) | Nightly dump and practised restore before real users |
| Free project paused when unused | Watch for the warning; a paused project can be restored for up to 1 year |
| Google developer verification in 2027 makes installing hard | Decide before the rollout (T16) |
| Old app versions keep running | Database changes add first, remove later; `minVersionCode` from the first release |
| Sleep time meaning changed after data exists | The meaning is decided (P11: the night before) and must not change after real data exists |
| People share more than they expect | Say plainly that ticked items are visible to anyone with an account, strangers included (P7, decided) |

Untested points are listed under [Not verified](../tech-overview.md#not-verified).

## Proposed and Open

**Proposed:** this phase plan (except the build order), the folder structure (T15), the testing levels (T14), every P and T item named in the table "Before a phase starts", and the remaining details of P6, P10, P11 and P14 listed under that table.

**In use** (built as proposed, waiting for the owner's yes): see the notes in the [overview](../overview.md#proposed) and the [technical overview](../tech-overview.md#proposed-and-open).

**Decided (2026-12-29):** the build order, the "No seva today" choice, P7, and the main parts of P6, P10, P11 and P14 (see the [overview](../overview.md#decided-from-the-proposals-2026-12-29)). Also D1 (photo and temple or city; a hidden profile shows only the name) and D2 (the shorter start) (see [Decided on names and the start](../overview.md#decided-on-names-and-the-start-2026-12-29)).

**Open:** Q1 to Q9, listed in the [overview](../overview.md#open-questions). Q3 is answered (D1). Q5 and Q9 have suggested answers that are not confirmed.
