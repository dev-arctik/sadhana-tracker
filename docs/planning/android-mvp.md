<!-- docs/planning/android-mvp.md
Build plan for the first Android version: phases, folder structure, privacy testing, risks and needed confirmations.
Product rules and the P and Q lists are in docs/overview.md; technical detail and T proposals are in docs/tech-overview.md.
-->

# Feature: Android MVP (first usable version)

**Type:** Implementation Guide
**Created:** 2026-12-29
**Last modified:** 2026-12-31
**Status:** In progress. Phases 2 and 3 are built. Phases 1 (sign-in) and 4 to 8 are built and being tested. Phase 0 is partly done, and Phase 9 has not begun. Checked against commit `f6294a6`.

## Goal

A first version that a small group can use on real phones: record daily sadhana offline, keep a mala streak, share with mentors and a counsellor, and receive updates from GitHub Releases. See the [overview](../overview.md) and the [technical overview](../tech-overview.md). The code of Phase 1 and the server database are on GitHub on the branch `claude/phase-1-sign-in` (commit `fa231ab`). Sync is on the branch `claude/phase-4-sync` (commit `25ddd04`). Links are on `claude/phase-5-links` (commit `646e19d`), devotees and comments on `claude/phase-6-devotees` (`b531d7c`), and sharing on `claude/phase-7-sharing` (`be7a75b`), all on GitHub. Phase 8 is on `claude/phase-8-settings`, on GitHub at `3cfbebe`; its newest commit `f6294a6` is not there yet.

The phases are a **Proposed** plan. Each phase ends with a check on an Android phone. The checks recorded so far used a virtual phone (a phone simulated on a computer, Android 15), not a real one. There are no calendar estimates.

## Design and review

The design has a page "After the UI/UX review" (UI and UX mean the look of the screens and how easy they are to use). For the coming screens it is newer than the first designs, so it wins where they differ.

The screens of Phases 5 and 6 are specified in [People screens](../ui/people-screens.md), and those of Phases 7 and 8 in [Sharing and settings](../ui/sharing-and-settings.md). Both are Proposed.

Every phase with screens is reviewed against [the UX checklist](../ui/ux-checklist.md) before it counts as done.

## Build order

**Order: 0, 2, 3, 1, 4, 5, 6, 7, 8, 9.** The owner agreed to build the daily card and the streak before sign-in, because they need no accounts. The phase numbers stay as they were, and the phases are listed below in number order.

## Before a phase starts

Each phase needs these answers first. "Confirm" means a yes or no on a proposal; "answer" means an open question.

| Phase | Confirm | Answer |
|-------|---------|--------|
| 0 | P1 (tools), T1, T10 (release), T15 (folders) | Q2 app name and package name, before the first release; where signing key backups live (part of Q8) |
| 1 | **P18 (how Google sign-in works)**, P13 (roles), P16 (deletion), and what shapes the tables and row rules: P2, P9; T2, T3, T5, T6, T9, T11, T14, T17 (temple or city), T18 (goal history), T19 (cards on a phone and accounts), T20 (photo) | Q2 Supabase region; Q4 (unproven mentors); Q7 (minors); Q8 (who holds Supabase) |
| 2 | P17 (empty and zero), P19 (starting goal), P20 (times that are refused), P21 (entries need a time) | Q1 (marks or raw values); Q6 (seva; minutes answered on 2026-12-30) |
| 3 | P5 (week and month views), P12 (goal change), T4 | |
| 4 | T7 (sync and conflict rule), T8 (time zone), T19 (cards on a phone and accounts) | |
| 5 | P3 (counsellor swap), P4 (removing links), P13 (changing the role), P22 and T22 (line when a request is declined or a link ends), T23 (streak in search), T24 (requests to hidden people) | Q5 (ask again, block; there is a suggested answer) |
| 6 | P5 (comments and replies), P14 (who may delete), T21 (conversations), P23 (order of "My devotees") | |
| 7 | P2, P8, P9 | Q9 (no streak checkbox; in use). Q3 is answered |
| 8 | P5 and P15 (reminder, no push), T12 | |
| 9 | T13 (backups), T16 (developer verification) | Q8 (who pays) |

**Phases 1 to 8 are already built with proposed answers:** P18, T2, T3, T18, T19 and T20 (Phase 1), P17, P19, P20, P21, Q1, Q6 and the details of P10 and P11 (Phase 2), the week and month views of P5, P12 and T4 (Phase 3), T7 and T8 (Phase 4), P3, P4, P13, P22 and T22 to T24 (Phase 5), the comments of P5, P14, T21 and P23 (Phase 6), P2, P8, P9 and Q9 (Phase 7), and the reminder of P5, P15, P16, T12 and the update notice of T10 (Phase 8). They still need the owner's yes before real people record real data. The minutes part of Q6 was answered on 2026-12-30: seva has no minutes.

P6, P7, P10, P11 and P14 are decided (2026-12-29). The small details still Proposed can be settled during their phase and do not block it: Phase 2, P10 (own time zone; date shown and changeable) and P11 (noon rule); Phase 3, P6 (no time limit on missed days); Phase 6, P14 (who may delete a comment; the writer losing access when the link ends).

## Phases

### Phase 0: Shell app and release path

- **Status:** Partly done. Done: the app shell, `.env.example`, an automatic check and Android build on every push, and React Native Paper checked on Expo SDK 58. Not done: the signing key and its backups, the release workflow, and installing from Releases and updating over it. The release workflow must set `EXPO_PUBLIC_UPDATE_URL`, or the first version could never tell anyone about an update.
- **Goal:** prove that an app can be built, downloaded and updated before writing features.
- **Build:** an empty Material 3 app with tabs; `.env.example`; a GitHub Actions workflow that builds and signs an APK; the signing key and its backups; the update address (`EXPO_PUBLIC_UPDATE_URL`) set in the release build.
- **Done when:** on a phone, the APK is downloaded from Releases and installed, then a second version is published and installed over it.
- **Automatic tests:** type check and lint (code style check); the certificate fingerprint check in the release workflow.
- **Depends on:** nothing.

### Phase 1: Sign-in and set-up

- **Status:** Built, being tested. Google's own sign-in page has not been tried, and no hosted Supabase project exists yet.
- **Goal:** a person signs in and has a profile.
- **Built:** Google sign-in through Supabase (Decided), through the phone's browser (P18, in use); then three steps (Decided, D1 and D2): (1) name, with an optional photo and "Temple or city (optional)", and a line saying who can see them; (2) role; (3) daily goal, with a sentence that anyone with an account can see the streak, and then the first card opens. "What others see" is not part of the start. Settings shows the account and "Sign out". The server database holds all tables, row rules (who may read and write what), grants and functions from the first migration (database change script), with their tests.
- **What the app does (Proposed, in use, T18 to T20):**
  - Cards, goals and unsaved drafts already on the phone go to the first account that gets in there, new or existing. Each other account on that phone gets its own set.
  - For a new account, it sends the profile, the photo and the phone's goals in one call, `create_profile`, so there is never half an account.
  - An account that exists already is opened without the start. Its goals come from the server, and the old cards keep the goal they had.
  - It makes the photo small (a square JPEG of at most 512 dots a side and 100 KB) and draws it again, so no camera or location details stay in it.
  - A phone whose date was once wrong can finish the start, because goals dated in the future or before 2000 are left out or moved. If the date is ahead now, the app can say so.
  - An unknown address goes back to the screen that was open, so typed text is not lost. When the app was closed, the first open screen appears: Today, the start or the sign-in.
  - Without the two Supabase settings it works on the phone alone, without sign-in.
- **Not part of it:** changing name, photo, role or temple or city later, "What others see", and a delete account button (these came in Phases 5 to 8). Sending cards is Phase 4.
- **Done when:** on a phone, a new person signs in with Google, goes through the three steps, lands on the first card, closes the app, and is still signed in. On a phone that already had cards before sign-in existed, the account still has them, each with the goal it had. A second account on that phone sees none of them. Not yet shown with Google and a hosted project.
- **Automatic tests:** unit tests for the sign-in, the start and the separate sets of cards; pgTAP (database test) files for the server database, `delete_my_account` included. They pass on the temporary Supabase that GitHub starts, not yet on a hosted project.
- **Depends on:** Phases 0 and 2.

### Phase 2: Daily card, offline

- **Status:** Built, and checked on a virtual phone only. It also includes changing the daily goal in Settings (first planned for Phase 3) and a row showing the last seven days. It uses proposals that are not yet confirmed (see [Before a phase starts](#before-a-phase-starts)).
- **Goal:** record a day with no internet.
- **Build:** the card screen; SQLite storage with the `needs_sync` mark; missed days; the 02:00 rule; the sleep time meaning; "No seva today"; unsaved drafts.
- **Done when:** in aeroplane mode, a card is filled, saved and still there after restarting the app; at a time between 00:00 and 02:00 the app shows yesterday as "today".
- **Automatic tests:** date logic (02:00 boundary, time zones), sleep time rule, empty versus 0, input limits matching the database.
- **Depends on:** Phase 0.

### Phase 3: Streak, goal change and views

- **Status:** Built, and checked on a virtual phone only. The streak shows on Today and Progress, and Progress has a week view and a month view. The shared streak cases (35 now) pass on the phone and on the server database function.
- **Goal:** the streak and history are correct.
- **Build:** streak calculation on the phone; week and month views, with the app's own calendar. Goal change in settings was already done (Phase 2).
- **Done when:** on a phone, meeting the goal raises the streak, a missed day breaks it, filling that day repairs it, and a new goal affects today and later only.
- **Automatic tests:** one shared list of streak cases, run against both the phone function and the database function.
- **Depends on:** Phase 2.

### Phase 4: Sync and conflicts

- **Status:** Built, being tested.
- **Goal:** cards reach the server safely.
- **Built (Proposed, in use, T7 and T8):** sync in this order: send the time zone when it changed, fetch goals, send own unsent goals, send cards, fetch cards. Retries; the conflict rule; four short notices; only the signed-in account's cards are sent; a new phone gets all cards before the first one is shown; the [goal rule](../tech-overview.md#goals-between-phones-and-server), on the server and on the phone; open forms that follow a changed card or ask before replacing it; a session renewed when the server refuses it. Details: [Offline use and sync](../tech-overview.md#offline-use-and-sync-proposed-t7-in-use).
- **Still open:** read [Known limits](../tech-overview.md#known-limits), items a, d, m and n.
- **Signing out (Proposed, in use, T19; the owner decides):** unsent cards stay on the phone for that account, and sent ones are taken off. See [Signing out](../tech-overview.md#signing-out).
- **Done when:** cards made in aeroplane mode appear on the server after reconnecting; the same day edited on two phones (or a phone and an emulator) ends with the later card on both. Not yet shown with a hosted project.
- **Automatic tests:** the app tests cover the later card winning, a slow phone clock, a waiting card not overwritten by a fetch, a refused card, goals sent before cards, signing out with unsent cards and coming back, open forms, a renewed session, and random stories with two phones.
- **Depends on:** Phases 1, 2 and 3.

### Phase 5: Links

- **Status:** Built, being tested.
- **Goal:** connect devotees with mentors and a counsellor.
- **Built:** the complete search, with name, streak (T23), role, temple or city and hidden people (`search_people`; Proposed, in use); for a mentor or counsellor a fifth tab, Devotees, at first in a simple form (completed in Phase 6), using `my_links` and `photos_of` (Proposed, in use); an offer on Today to find a guide, which can be closed with "Not now" (Decided, D2); a profile with a large photo and the temple or city line (Decided, D1); request, accept, decline, cancel, end; change counsellor; the page "My role", to change the role later ([People screens](../ui/people-screens.md), part 1.11); one quiet line in People when a request is declined or a link ends (P22 and T22, in use, not confirmed). A line stays until "Remove" or for 30 days, and the phone remembers which lines were removed (Proposed, in use). A request to a hidden person always just waits, so it tells nothing about them (Proposed, T24, in use). The screens are in [People screens](../ui/people-screens.md). See [Known limits](../tech-overview.md#known-limits), items h and j.
- **Still open:** there is no hosted Supabase project, and it has not been tried on two real phones.
- **Done when:** on two phones, each side can send a request and the other accepts; a second counsellor is refused; a counsellor swap works in one step. Not yet shown on phones with a hosted project.
- **Automatic tests:** `request_link`, `answer_link`, `end_link`, `my_links` including closed links and the 30 days, role rules, `change_role`, hidden person in `search_people` and `photos_of`, and two requests at the same moment. App tests also run several phones with the real app code against the real SQL.
- **Depends on:** Phases 1 and 4, because the streaks of other people need cards on the server.

### Phase 6: My devotees and comments

- **Status:** Built, being tested.
- **Goal:** a mentor or counsellor can review a devotee.
- **Built (Proposed, in use, T21):** the complete tab Devotees: the list in one fixed order (new comments first, then the longest time without a card, then the name; P23); a devotee's seven days with the table, the chosen day and "Last card"; comments and the devotee's replies, with a mark on new ones. A second migration adds the two functions for devotees and lets the app set a comment's `id`, so a comment sent twice after a lost connection appears once. Seva without minutes, in the app and on the server (Decided, 2026-12-30). The screens are in [People screens](../ui/people-screens.md).
- **Still open:** there is no hosted Supabase project, and it has not been tried on two real phones.
- **Done when:** on two phones, the mentor sees the devotee's days including older ones, cannot change them, and writes a comment. The devotee sees it marked as new and replies, and the mentor sees the reply. After the link ends, the mentor sees nothing and the devotee cannot reply. Not yet shown on phones with a hosted project.
- **Automatic tests:** helper read access; mentor cannot edit; comments and replies are hidden from another mentor; the owner cannot start a conversation; deleting; read marks. App tests also run several phones with the real app code against the real SQL.
- **Depends on:** Phases 4 and 5.

### Phase 7: Visibility and friend profile

- **Status:** Built, being tested.
- **Goal:** friends see exactly what was ticked.
- **Built:** the six checkboxes and the visibility switch (the "What others see" screen, reached from Settings only, D2), with no checkbox for the streak (Proposed, in use, Q9); the shared items on a person's page and on the page of your own mentor or counsellor (Proposed, in use). The screens are in [Sharing and settings](../ui/sharing-and-settings.md).
- **Still open:** there is no hosted Supabase project, and it has not been tried on two real phones. See [Known limits](../tech-overview.md#known-limits), item j.
- **Done when:** on two phones, ticking and unticking changes what the other sees, and turning visibility off leaves only the name. Not yet shown on phones with a hosted project.
- **Automatic tests:** `friend_profile` returns only ticked keys; 7-day limit; a visible profile always has the streak.
- **Depends on:** Phases 4 and 5.

### Phase 8: Reminder, updates, settings, account deletion

- **Status:** Built, being tested.
- **Goal:** the everyday extras.
- **Built (Proposed, in use):** the evening reminder, offered on Today from the day after the account was first opened on the phone and not during the start (Decided, D2); the update notice from `latest.json`; Settings, with the page "My profile" (change name, photo, temple or city); delete account, which also clears the account's rows on the phone, `closed_notices` included. The screens are in [Sharing and settings](../ui/sharing-and-settings.md). Signing out exists since Phase 1. The very first version given to users must already read `minVersionCode` and be built with the update address. No version goes to a real user before Phase 9 is done, because the page "Delete my account" promises that the safety copies are gone after 30 days ([Sharing and settings](../ui/sharing-and-settings.md), part 7).
- **Still open:** the reminder has been seen only on a virtual phone, installing a real update from GitHub Releases has not been tried, and there is no hosted Supabase project.
- **Done when:** on a phone, the reminder is offered on Today on the day after the start, a reminder appears for an empty card and not for a filled one; an older installed version shows the update notice; deleting a test account removes its data. Not yet shown on phones with a hosted project.
- **Automatic tests:** version comparison; reminder scheduling logic; deletion removes all rows.
- **Depends on:** Phases 0 to 7.

### Phase 9: Before real users

- **Status:** Not started.
- **Goal:** safe to hand to a small pilot group.
- **Build:** the hosted Supabase project, set up at the very end, after everything else is built (Decided, 2026-12-30). The checks in Phase 1 and Phases 4 to 8 that need a hosted project happen then. Then a first release through the release workflow, with the signing key and the update address set; a nightly encrypted backup in a private repository; a practised restore; privacy checks on the production project; a plain privacy note for users; the developer verification decision.
- **Done when:** a backup has been restored successfully, the privacy cases below pass on the production project with test accounts, and pilot users have installed the app on their phones.
- **Automatic tests:** the backup job reports failure clearly; all database tests pass.
- **Depends on:** Phase 8.

## Folder structure (Proposed, T15)

What exists today at commit `f6294a6` (tests sit in `__tests__` folders beside the code, and the database tests in `supabase/tests/`):

```
src/
  app/              screens (expo-router), with (tabs)/ and day/[date]/
  features/
    account/
    card/
    comments/
    devotees/
    people/
    progress/
    reminder/
    sharing/
    streak/
    sync/
    update/
  lib/              dates, the Supabase connection and other small helpers
    db/             SQLite
  ui/               shared screen parts
shared/             test cases used by both the phone and the server
supabase/
  config.jsonc
  migrations/
  tests/            pgTAP files
dev/                stand-in for Supabase and the database test runner, not part of the app
plugins/            build settings for the Android app
.github/workflows/
  check.yml
docs/
```

Streak and date logic are plain functions with unit tests. The phone and the server both calculate the streak, so one shared list of test cases (`shared/streak-cases.json`) is used for both.

## How the privacy rules get tested

| Level | What | When |
|-------|------|------|
| 1 | pgTAP database tests, in CI (automatic checks on GitHub). In use | Every change |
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
| Another mentor | Read anything in a conversation that is not theirs, the devotee's replies included | 🚫 |
| Active mentor or counsellor | Read all cards, including old ones | ✅ |
| Removed or waiting person | Read the photo of a hidden profile, a reply, or a new comment | 🚫 |
| Card owner | Reply after the link ended, or start a conversation | 🚫 |
| Anyone | See whether their own comment was read | 🚫 |
| Third person | See a declined or ended link of two others | 🚫 |

## Risks

| Risk | What to do |
|------|------------|
| Signing key lost: no updates ever | Two backups in separate places, password in a password manager |
| Phone and server keep different goals for a day, so "goal met" differs | The [goal rule](../tech-overview.md#goals-between-phones-and-server) is built on both sides and tested with two phones |
| A privacy rule is wrong | Tests from the first migration; hand checks before release; remove default function rights in every new migration |
| Data lost (free plan has no backups) | Nightly dump and practised restore before real users |
| Free project paused when unused | Watch for the warning; a paused project can be restored for up to 1 year |
| Google developer verification in 2027 makes installing hard | Decide before the rollout (T16) |
| Old app versions keep running | Database changes add first, remove later; `minVersionCode` from the first release |
| Sleep time meaning changed after data exists | The meaning is decided (P11: the night before) and must not change after real data exists |
| People share more than they expect | Say plainly that ticked items are visible to anyone with an account, strangers included (P7, decided) |

Untested points are listed under [Not verified](../tech-overview.md#not-verified).

## Proposed and Open

**Proposed:** this phase plan (except the build order), the folder structure (T15), the testing levels (T14), every P and T item named in the table "Before a phase starts", and the remaining details of P6, P10, P11 and P14 listed under that table. Those of Phases 1 to 8 are in use: built, but not confirmed.

**In use** (built as proposed, waiting for the owner's yes): see the notes in the [overview](../overview.md#proposed) and the [technical overview](../tech-overview.md#proposed-and-open).

**Decided (2026-12-30):** seva has no minutes, and the hosted Supabase project is set up at the very end, after everything else is built.

**Decided (2026-12-29):** the build order, the "No seva today" choice, P7, and the main parts of P6, P10, P11 and P14 (see the [overview](../overview.md#decided-from-the-proposals-2026-12-29)). Also D1 (photo and temple or city; a hidden profile shows only the name) and D2 (the shorter start) (see [Decided on names and the start](../overview.md#decided-on-names-and-the-start-2026-12-29)).

**Open:** Q1 to Q9, listed in the [overview](../overview.md#open-questions). Q3 is answered (D1). Q5 and Q9 have suggested answers that are not confirmed; the one for Q9 is in use.
