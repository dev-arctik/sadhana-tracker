<!-- docs/tech-overview.md
Technical overview of the sadhana tracker, covering what is built and what is still a plan: stack, databases, privacy rules, sync, release and testing.
Product rules and the P and Q lists are in docs/overview.md; build order is in docs/planning/android-mvp.md.
-->

# Sadhana Tracker - Technical Overview

**Type:** Technical Overview
**Created:** 2026-12-29
**Last modified:** 2026-12-31

> **Most of this is built** (checked against commit `f6294a6`). Built: the app shell, the offline daily card with its database on the phone, the mala streak, the week and month views, and an automatic check and build. Built, being tested: sign-in, the start, sync, links, devotees and comments, sharing, the reminder, the update notice, "My profile" and deleting the account. Still a plan: backups, the hosted project, the release workflow with its signing key, and a first release. The server database is two migrations (numbered database change scripts) that have been tested but do not run on a hosted project yet. On GitHub are `claude/phase-1-sign-in` (`fa231ab`), `claude/phase-4-sync` (`25ddd04`), `claude/phase-5-links` (`646e19d`), `claude/phase-6-devotees` (`b531d7c`) and `claude/phase-7-sharing` (`be7a75b`). `claude/phase-8-settings` is on GitHub at `3cfbebe`; its newest commit `f6294a6` is not there yet. Status per step: [build plan](planning/android-mvp.md#phases).

Labels: **Decided** (the project owner said so), **Proposed** (not confirmed), **Open** (no answer yet). Decided are only: a free Android app, React Native, Material 3, Supabase, Google through Supabase as the only sign-in (2026-12-29), no Play Store, public GitHub repository, app files on GitHub Releases, an update notice in the app, the product rules marked Decided in the [overview](overview.md), the decided parts of P2, P6, P7, P10, P11 and P14 (agreed 2026-12-29), and D1 (photo and temple or city) and D2 (the shorter start) in the overview. **Everything else technical here is Proposed**, including what is already built. **In use** means a proposal is built into the app and still waits for the owner's yes. P and Q numbers refer to the overview; T numbers are listed under [Proposed and Open](#proposed-and-open).

## Scope

The app records daily sadhana and shares it with mentors and a counsellor. It does not include a japa counter or multiple languages (Decided). A home screen widget comes later (Decided). The first version has no push notifications (P15) and no export of own data (P16).

## Architecture

```
  ANDROID PHONE                                  SUPABASE (hosted)
  +-------------------------------+              +--------------------------------+
  | screens (Expo + Paper)        |              | Auth (Google sign-in)          |
  |      |               |        |              |                                |
  |      v               |        |    HTTPS     | API -> Postgres database       |
  | SQLite (own cards)   |        |              |        grants                  |
  |      |               |        |              |        row-level security      |
  |      v               v        |              |        functions               |
  | sync code ----> supabase-js <==============> |                                |
  |                               |              +--------------------------------+
  | reminder (made by the phone)  |
  |                               |              GITHUB
  | update check <================================ Releases: APK + latest.json
  +-------------------------------+
```

The drawing shows the finished app, and the phone's side of it is written. No hosted Supabase project exists yet, and there is no release, so there is no `latest.json` to read.

There is no server of our own, so the phone talks to Supabase directly. That means the database itself must decide who may read what, using **grants** (which actions a signed-in user may try on a table) and **row-level security** (rules inside the database that decide which rows a person can read or change). Anything the app merely hides on screen is not protected. A person's own cards are also kept in **SQLite** (a small database inside the phone) so the daily card works without internet.

## Tech stack

Versions were read with `npm view` on 2026-12-29. Expo SDK 58 supports Android 7 and later and needs Node 22.13 or later ([Expo versions](https://docs.expo.dev/versions/latest/), [SDK 58 changelog](https://expo.dev/changelog/sdk-58)). All listed packages use the MIT licence, except TypeScript (Apache-2.0) and the Anek Latin font itself (SIL Open Font License). The package list also holds a few helper libraries that Expo and the screens need. Install with `npx expo install`, which picks the versions Expo expects, even where npm has newer ones (react-native 0.89.1, typescript 7.1.2).

**Installed** means the app's package list has it today. **Planned** means it is not added yet.

| Part | Choice | Reason | Status |
|------|--------|--------|--------|
| App framework | React Native (Decided) with Expo 58.1.5 (P1): React Native 0.88.2, React 19.3.0 | Expo is a toolkit that handles most Android build set-up | Installed |
| Language | TypeScript ~6.0.3 (P1) | Catches mistakes before the app runs; the version Expo pins | Installed |
| Screens | expo-router ~58.1.2 (T1) | Each file in a folder becomes a screen | Installed |
| UI parts | react-native-paper 5.15.5 (P1) | Ready Material parts ([guide](https://oss.callstack.com/react-native-paper/docs/guides/getting-started)). Do not use 6.0.0-beta.0. Checked on React Native 0.88 on an Android 15 virtual phone. The calendar and the time window are the app's own (`month-calendar.tsx` and `time-window.tsx` in `src/features/card/`): the library calendar tried first had day buttons that were too small and accepted wrong dates | Installed |
| 12 or 24 hours | expo-localization ~58.0.5 | Tells the app how the phone writes times. It has native code (parts built into the app file), so it needs a new app build. Stored times do not change | Installed |
| Font | Anek Latin, from `@expo-google-fonts/anek-latin` | One font for the whole app, packed inside it | Installed |
| Data on phone | expo-sqlite ~58.0.20 (P1) | Offline cards | Installed |
| Session storage | expo-secure-store ~58.0.4 (T2) | Keeps the sign-in session in Android's protected storage | Installed |
| Sign-in return | expo-web-browser ~58.1.0 (T3) | Opens the browser and comes back to the app | Installed |
| Secure random numbers | expo-crypto ~58.0.9 | Gives the Supabase library secure random numbers and SHA-256 (a one-way fingerprint of data). React Native has neither, and the library would only warn | Installed |
| Photo | expo-image-picker ~58.0.10, expo-image-manipulator ~58.0.16 (T20) | Android's photo picker, which needs no permission, and making the picture small | Installed |
| Network state | expo-network ~58.0.6 (T7) | Tells sync when internet returns. It adds the permission `ACCESS_NETWORK_STATE` | Installed |
| Reminder | expo-notifications ~58.1.12 (P5, P15, T12) | Notifications made by the phone itself, never sent from a server | Installed |
| Own version number | expo-application 58.1.2 (T10) | Shows the installed version; used for the update check | Installed |
| Backend client | @supabase/supabase-js 2.121.0 | Official library for Supabase | Installed |
| Database tools | Supabase CLI 3.8.0 | Migrations (numbered database change scripts) and dumps | In use in GitHub's check |
| Tests | jest-expo ~58.0.18, pgTAP (database tests), `@electric-sql/pglite` and `@electric-sql/pglite-pgtap` (T14) | App logic and privacy rules. PGlite is a small Postgres that runs inside Node, for development only | Installed |
| Build and release | GitHub Actions (T10) | Standard runners are free for public repositories ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)) | Check and test build in use, release workflow planned |

### Supabase free plan

| Fact | Detail |
|------|--------|
| Limits | 500 MB database, 50,000 monthly active users, 5 GB egress (data sent out), 2 active projects, **no automatic backups** ([pricing](https://supabase.com/pricing)) |
| Pausing | A project is paused after 1 week of inactivity. "A few user requests to the database each day" is typically enough to stay active. A warning is sent about one week before. A paused project can be restored for up to 1 year ([pausing](https://supabase.com/docs/guides/platform/free-project-pausing)) |
| Size estimate | About 0.8 KB per filled card without photos (measured in the database test, with 200 letters of notes). 100 people for a year is about 30 MB. Photos add at most 100 KB per person, so about 10 MB for 100 people |

(Proposed, T11) Two Supabase projects: one for development, one for real users. The hosted project is set up at the very end, after everything else is built (Decided, 2026-12-30).

## Project structure (Proposed, T15)

The folder layout is described in the [build plan](planning/android-mvp.md#folder-structure-proposed-t15).

## How data moves

### Saving a card

```
  person touches plus or minus (rounds), or taps Save (other items)
        |
        v
  [one SQLite transaction]  card + needs_sync mark
        |
        v
  screen shows the saved value
        |
        v   3 seconds after the edit, and at the other times listed under sync
  save_card(p_owner, p_date, p_edited_at, p_card) --> server
        |
        +-- stored card is the phone's edit --> clear needs_sync
        +-- stored card is a newer edit --> take it and tell the person
```

The card is written to the phone first so that saving never waits for the network. A **transaction** (several writes that all happen or none happen) keeps the card and its "still to send" mark together, so a crash cannot leave a saved card that is never sent.

## The phone database (as built)

One file, `sadhana.db`. Its definition is `src/lib/db/migrations.ts`. The tables `mala_goals`, `daily_cards`, `reading_entries`, `hearing_entries` and `seva_entries` have the same columns as on the server, including `no_seva`, and nearly the same limits. Dates and times are stored as text (times as `HH:MM`), and yes/no values as 0 or 1.

These exist only on the phone:

| Table or column | What it is for |
|-----------------|----------------|
| `owners` (`id`, `account_id`) | One separate set of cards, goals and drafts for each account used on this phone. `account_id` is empty for cards made before anyone signed in |
| `profiles` (`owner_id`, `display_name`, `temple_or_city`, `role`) | The account of a set that has finished the start, so its cards open without internet |
| `start_answers` (`account_id`, `content`) | What was filled in at the start, until the account is made |
| `drafts` (`owner_id`, `path`, `title`, `card_date`, `content`, `started_from`) | What was typed but not saved, one per screen, so it survives Android closing the app. Never part of a card and never sent. Today lists them under "Not saved yet" with Continue and Discard. `started_from` is what the card said when the form was opened, empty for older drafts (migration 5, not released) |
| `needs_sync` on `mala_goals` and `daily_cards` | The "still to send" mark. Set on every save. Goals and cards that come from the server are stored without it |
| `daily_cards.notice` | What the person should know about a day after sending: `refused` or `replaced` (migration 5) |
| `owners.fetched_until` | The `updated_at` of the last card fetched from the server, so the next fetch starts there. Empty means that all cards are fetched again (migration 5, not released yet) |
| `owners.time_zone` | The time zone that the server was told last (migration 5) |
| `closed_notices` (`account_id`, `notice`) | Which quiet lines an account has removed (only the random number of the link, never a name), and `find-a-guide` for the offer on Today (migration 6). It stays after a sign-out, so removed lines do not come back. Deleting the account clears it |
| `reminders` (`account_id`, `since`, `time`, `offer_closed`) | The evening reminder of an account on this phone (migration 8). `since` is the day the account was first opened here, and `time` is empty while the reminder is off |
| `updates` (`latest`, `seen`) | One row (migration 8): the last content of `latest.json`, and the version that the window was shown for |

- `daily_cards.updated_at` may be empty on the phone, because only the server sets it.
- **Migrations** (numbered database changes) run in order and are counted in SQLite's `user_version`. A released step is never edited.
- Migration 7 removes `seva_entries.minutes`, also from forms that are not saved yet. Descriptions stay.
- Two **triggers** (rules the database runs by itself on a change) refuse "no seva" together with seva entries.
- Rounds are saved at every touch. The other screens have a Save button.
- A whole card with its mark is written in one transaction. A save checks only the parts it changes, so an old value cannot block other changes to that day.
- `https://` is added when a link was typed without it.
- `edited_at` always moves forward: the later of now and the last value plus 1 ms.
- The day rule reads the clock on the wall (before 02:00 counts as the day before). It is also tested in places where the clocks change.
- The phone holds no data about people who never used it.
- What the app knows about other people (links, photos, found people, streaks, devotees' cards and comments) is in memory only (`src/lib/memory.ts`). It is never written to the phone and is emptied at the sign-out, and for one devotee when the link ends. An answer that arrives later is thrown away. `src/features/people/others.ts` starts and stops links, devotees and comments together. So these need internet. After a lost connection the app loads the links again before it says that a request failed.
- Besides sync and sign-in, the app calls `my_links`, `search_people`, `friend_profile`, `photos_of`, `request_link`, `answer_link`, `end_link`, `change_role`, `my_devotees`, `cards_of`, `new_comments`, `set_my_photo` and `delete_my_account`, and reads and writes comments directly. It also asks `auth.getUser`, where the code `user_not_found` is the clear answer that an account is gone. It no longer calls `streak_for`.

## Data model (Proposed)

The whiteboard has 8 tables: `profiles`, `daily_cards`, `reading_entries`, `hearing_entries`, `seva_entries`, `mentor_links`, `friend_visibility`, `comments`. We add three: `mala_goals` (T5), because a missed day filled in later needs the goal that applied on that day; `profile_photos` (T20); and `comment_reads` (T21).

```
auth.users 1--1 profiles 1--1 friend_visibility
                 profiles 1--0..1 profile_photos
                 profiles 1--* mala_goals
                 profiles 1--* daily_cards 1--* reading_entries
                                           1--* hearing_entries
                                           1--* seva_entries
                                           1--* comments  (helper_id -> profiles)
                                                  comments 1--* comment_reads  (reader_id -> profiles)
                 profiles 1--* mentor_links  (devotee_id and helper_id -> profiles)
```

`auth.users` is Supabase's own account table. Email addresses stay there and are never shown to other people. Deleting a row there removes everything below it (**cascade**). A **primary key** is what makes each row unique.

Types: `app_role` = `devotee`, `mentor`, `counsellor`. `link_kind` = `mentor`, `counsellor`. `link_status` = `pending`, `active`, `declined`, `cancelled`, `ended`.

### profiles

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key; refers to `auth.users`, cascade |
| `display_name` | text | Required, at most 60 characters, at least 2 not counting joiners (invisible signs that join letters) |
| `temple_or_city` | text | Optional (empty = null), at most 60 characters (T17) |
| `role` | app_role | Required, default `devotee` |
| `is_visible` | boolean | Required, default true |
| `time_zone` | text | Required, default `Asia/Kolkata`; an unknown time zone is refused |
| `created_at` | timestamptz (date and time) | Required, default now |

Two triggers (rules the database runs by itself on a change) guard this table. `tidy_profile` keeps the name and the temple or city on one line, without extra spaces and invisible signs; the joiners that Indian scripts and emoji need stay. `check_time_zone` refuses an unknown time zone, which would otherwise break the search and the profile view for other people. All limits count the whole stored text. A name needs at least two visible letters, and a comment and a seva description at least one (`private.visible` on the server, `src/lib/tidy.ts` in the app). The photo is in its own table.

### profile_photos (Proposed, in use, T20)

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Primary key; refers to `profiles`, cascade |
| `photo` | bytea (raw bytes) | Required; must start like a JPEG (a common picture format); at most 100 KB (102,400 bytes) |

One small photo per person, kept in the database, so hiding, deleting and backups follow the same rules as the profile. The app never takes the Google photo by itself. It makes a square picture of at most 512 dots a side and draws it again, so no camera or location details stay in it.

### friend_visibility

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Primary key; refers to `profiles`, cascade |
| `show_rounds`, `show_reading`, `show_hearing`, `show_seva`, `show_wake_sleep`, `show_phone_waste` | boolean | Required, default false |

### mala_goals

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Refers to `profiles`, cascade |
| `starts_on` | date | First day the goal applies; 2000-01-01 to 2100-01-01 |
| `goal` | smallint | Required, 1 to 200 |

Primary key: (`owner_id`, `starts_on`).

### daily_cards

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Refers to `profiles`, cascade |
| `card_date` | date | The sadhana day; 2000-01-01 to 2100-01-01 |
| `mala_goal` | smallint | Required, 1 to 200; the goal for this day |
| `rounds` | smallint | 0 to 500, may be empty |
| `wake_time`, `sleep_time` | time | May be empty; 24:00 is refused |
| `phone_waste_minutes` | smallint | 0 to 1440, may be empty |
| `no_seva` | boolean | Required, default false; true only when the person said "No seva" |
| `edited_at` | timestamptz | Required; when the person last edited, from the phone |
| `updated_at` | timestamptz | Required, default now; when the server row last changed |

Primary key: (`owner_id`, `card_date`), so two offline phones cannot make two cards for one day. Index `daily_cards_pull_idx` on (`owner_id`, `updated_at`).

`no_seva` is a separate value because a card with no seva entries already means "not filled in", which is not the same as "I did no seva" (Decided, 2026-12-29). Two triggers, `no_seva_with_entries` on `daily_cards` and `seva_entry_with_no_seva` on `seva_entries`, refuse a day that has both (error `no_seva_with_entries`). They also apply to direct table writes and to administrators.

### reading_entries, hearing_entries, seva_entries

All three have `owner_id` uuid, `card_date` date and `position` smallint (1 to 20). Primary key: (`owner_id`, `card_date`, `position`). Foreign key (a value that must exist in another table): (`owner_id`, `card_date`) refers to `daily_cards`, cascade. They are replaced as a whole when the card is saved.

| Table | Other columns | Rules |
|-------|---------------|-------|
| `reading_entries` | `minutes` smallint | Required, 0 to 1440 |
| | `book` text | Optional, up to 200 characters |
| `hearing_entries` | `minutes` smallint | Required, 0 to 1440 |
| | `notes` text | Optional, up to 2000 characters |
| | `link` text | Optional, up to 500 characters, must start with `http://` or `https://` |
| `seva_entries` | `description` text | Required, up to 300 characters, not only spaces |

### mentor_links

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key, generated |
| `devotee_id`, `helper_id` | uuid | Required; refer to `profiles`, cascade; must differ |
| `kind` | link_kind | Required |
| `status` | link_status | Required, default `pending` |
| `requested_by` | uuid | Required; must be `devotee_id` or `helper_id` |
| `created_at` | timestamptz | Required, default now |
| `accepted_at`, `closed_at` | timestamptz | May be empty |
| `closed_by` | uuid | May be empty; `devotee_id` or `helper_id`. Who declined, cancelled or ended the link. When a counsellor is replaced, it is the devotee, whoever answers last |

Indexes: `one_active_counsellor`, `one_open_link_per_pair` (no second pending or active link of the same kind for the same pair), `mentor_links_helper_idx` on (`helper_id`, `status`).

The "one counsellor" rule is a **partial unique index** (a no-duplicates rule that applies only to some rows). Even an administrator cannot insert a second active counsellor.

```sql
create unique index one_active_counsellor
  on public.mentor_links (devotee_id) where (kind = 'counsellor' and status = 'active');
```

### comments (Proposed, in use, T21)

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key; chosen by the app, so a comment sent twice appears once |
| `owner_id`, `card_date` | uuid, date | Required; refer to `daily_cards`, cascade |
| `helper_id` | uuid | Required; the mentor or counsellor of the conversation; refers to `profiles`, cascade; not the owner |
| `author_id` | uuid | Required; must be `owner_id` or `helper_id` |
| `body` | text | Required, up to 1000 characters, not empty |
| `created_at` | timestamptz | Required, default now |

Indexes: `comments_card_idx` on (`owner_id`, `card_date`), `comments_helper_idx` on (`helper_id`).

A conversation belongs to one day and one mentor or counsellor. The owner can reply, but not start one, and only while the link is active. A comment needs a card, so a day that was never sent cannot be commented. When a mentor or counsellor deletes their account, their whole conversations go, including the devotee's replies.

### comment_reads (Proposed, in use, T21)

| Column | Type | Rules |
|--------|------|-------|
| `comment_id` | uuid | Refers to `comments`, cascade |
| `reader_id` | uuid | Refers to `profiles`, cascade |

Primary key: (`comment_id`, `reader_id`). Index `comment_reads_reader_idx` on (`reader_id`). It records what each person has read, and only that person sees it.

## Privacy rules, table by table

The approach follows Supabase's advice: take away all rights first, then grant only what is needed, then apply row rules ([securing the API](https://supabase.com/docs/guides/api/securing-your-api), [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)). Signed-out callers have no rights on any table or function.

In this table, **owner** is the person the data belongs to, and **helper** is that person's active mentor or counsellor.

| Table | Read | Write by a signed-in user |
|-------|------|---------------------------|
| `profiles` | ✅ owner, helper. 🚫 others | ✅ owner may update `display_name`, `temple_or_city`, `is_visible`, `time_zone` only. 🚫 insert, delete, change `role` directly |
| `profile_photos` | 🚫 nobody directly; read through `photos_of` | 🚫 nobody directly; written through `set_my_photo` |
| `friend_visibility` | ✅ owner. 🚫 helper and others | ✅ owner may update the six checkboxes. 🚫 insert, delete |
| `mala_goals` | ✅ owner, helper. 🚫 others | ✅ owner only |
| `daily_cards` | ✅ owner, helper. 🚫 others | ✅ owner only |
| `reading_entries`, `hearing_entries`, `seva_entries` | ✅ owner, helper. 🚫 others | ✅ owner only |
| `mentor_links` | ✅ the two people in the link. 🚫 others | 🚫 nobody; only the functions write |
| `comments` | ✅ owner; the helper of that conversation while the link is active. 🚫 other helpers and others | ✅ add: that helper under their own name, or the owner as a reply. ✅ delete: the owner any comment on their card; a helper only their own, while the link is active. 🚫 edit |
| `comment_reads` | ✅ each person their own marks. 🚫 others | ✅ add own marks, only for comments they can read. 🚫 edit, delete |

For comments, it is decided that only the owner and the writer see one, and other mentors cannot read it (Decided, 2026-12-29, P14). (Proposed, in use, P14) The writer loses access when the link ends. (Proposed, in use) Who may delete is as in the table. (Proposed, in use, T21, beside P14) Also, a reply is written by the owner and is read by the mentor or counsellor of that conversation, because that is what a reply is for.

One of the policies (a policy is one row rule):

```sql
create policy read_own_or_helped on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_active_helper(id));
```

**One rule for what a hidden profile still shows.** The function `private.may_see` decides who sees a person's photo, temple or city, role and streak: the person, anyone signed in if the profile is visible, and the person's active mentors and counsellor.

`auth.uid()` is the ID of the signed-in caller. `private.is_active_helper` checks for an `active` link, so a pending request or an ended link gives nothing.

Some functions need to look past the row rules. These are **security definer** functions (they run with the rights of their creator, not the caller). They live in a `private` schema (a named group of database objects) that the API does not expose, with a thin public function in front of each, as Supabase advises. Views (saved queries) skip row rules unless set to `security_invoker`, so the plan uses none.

**Later migrations start closed.** Postgres and Supabase normally open new things to many callers ([Postgres privileges](https://www.postgresql.org/docs/current/ddl-priv.html)). The migration changes these default rights, so new tables, sequences (number counters) and functions start closed. A new function needs its explicit grant and its test.

## Friends and links

### Friend path

Anyone with an account can see the ticked items, strangers included, and there are no friend requests (Decided, 2026-12-29, P7). Friends cannot read any table row. They call `friend_profile(p_person)`, which builds an answer that contains only ticked items. A key that is not ticked is absent, not just empty. A visible profile also gives the role, `temple_or_city` and the streak. There is no streak checkbox (Proposed, in use, Q9). A hidden one gives only the name, also to a mentor or counsellor, who can read the profile row itself.

```sql
create function private.friend_profile(p_person uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
-- signed out or unknown person: null
-- always: person_id, display_name, is_visible      (stops here if not visible)
-- role, temple_or_city and mala_streak
-- days (only if a box is ticked; last 7, by the owner's time zone): card_date plus only the ticked keys
-- no_seva comes together with seva, only when show_seva is on
$$;
```

Search is `search_people(p_query)`: at least 2 letters, at most 20 results, the caller excluded. It returns `person_id`, `display_name`, `temple_or_city`, `role`, `mala_streak` (Proposed, in use, T23) and `is_visible`. For a hidden person, `temple_or_city`, `role` and `mala_streak` are empty, unless the caller is their active mentor or counsellor. Only names are searched, never the temple or city, so a hidden person cannot be found through that line. A hidden person can still be found by name (P2) and sent a request.

### Linking

```
  devotee or helper: request_link(p_other, p_kind, p_i_am_devotee)
                |
             pending ----------- asking side: end_link ------> cancelled
                |
   other side: answer_link(p_link, p_accept)
        |                    |
     false                 true
        v                    v
     declined             active ------ either side: end_link ------> ended
                             |
                 if counsellor: old counsellor link -> ended,
                 devotee's own waiting requests to
                 other counsellors -> cancelled
                 offers from others go on waiting
                 (same step, same transaction)
```

All changes go through functions, so the side that asked cannot accept its own request and nobody can write a link directly. The functions lock both people's profile rows in a fixed order, so two actions at the same moment should not break the rules (tested for the cases under [What was tested](#what-was-tested)). A request that the helper started can never push out a present counsellor: it is refused. When a counsellor link is accepted, a mentor link with that same person also ends.

**Requests to hidden people (Proposed, T24, in use).** A request to a hidden person always just waits, so nobody can learn their role, or whether they have a counsellor, by sending one. `request_link` still checks the caller's own role. It refuses because of the other person's role or counsellor only when the caller may see that person. `answer_link` checks the role and the counsellor place when the request is accepted, and declining always works. The devotee's own waiting requests to other counsellors are cancelled. Offers from other mentors and counsellors go on waiting, so nobody learns from them that a hidden person has a counsellor. Waiting requests from others no longer block a role change. The caller's own waiting requests and active links still do. One function, `private.can_help`, holds the rule for which role can do which job. This follows from D1 (a hidden profile shows only the name).

**Closed links (Proposed, in use, T22, goes with P22).** `my_links` also returns links that the other person declined or ended in the last 30 days. The person who closed it gets no line. A line disappears when the two have a newer request or link, also when that newer one is closed by now, and when a mentor became the counsellor. A line stays until the person touches "Remove" or the 30 days are over, and the phone remembers which lines were removed (Proposed, in use). A cancelled request is never listed.

## Functions the app calls

| Function | What it does | Errors it can raise |
|----------|--------------|---------------------|
| `create_profile(p_name, p_role, p_goal, p_time_zone, p_temple_or_city, p_past_goals, p_photo)` | Creates profile, checkbox settings, all goals and the photo together, or nothing; `p_goal` counts from today; the last three values may be left out (T18) | `not_signed_in`, `date_in_future`, invalid time zone, value checks; a second call for the same account is refused |
| `set_my_photo(p_photo)` | Saves the caller's photo, given as base64 (a picture written as text); empty (null) removes it | `not_signed_in`, value checks |
| `photos_of(p_people)` | Photos of at most 50 people; leaves out people without one or hidden from the caller | `too_many_people` |
| `new_comments()` | Comments by the other person that the caller has not read | |
| `change_role(p_role)` | Changes role; refused while an active link, or the caller's own waiting request, needs the old role. Waiting requests from others do not count (T24) | `end_links_first` |
| `set_mala_goal(p_owner, p_goal, p_starts_on)` | Saves the goal, updates the cards it covers and returns all goals, following the [goal rule](#goals-between-phones-and-server) | `wrong_account`, `no_profile`, `date_in_future`, value checks |
| `save_card(p_owner, p_date, p_edited_at, p_card)` | Saves one whole card unless the server has a later edit, and returns the card as stored. The later `edited_at` wins as a whole card. `p_card` may hold `mala_goal` (1 to 200), used only when the card is new. `no_seva` (missing means false) is set last, after the old entries are replaced | `wrong_account`, `no_profile`, `date_in_future`, `no_seva_with_entries`, value checks |
| `my_cards(p_owner, p_since, p_after)` | The person's own changed cards, in parts of 200, with times as `HH:MM`. The first part goes back five more minutes. `p_since` and `p_after` may be left out | `wrong_account`, `no_profile` |
| `request_link(p_other, p_kind, p_i_am_devotee)` | Starts a request; returns the link ID. The other person's role and counsellor place are checked only when the caller may see that person | `not_signed_in`, `helper_role_not_allowed`, `counsellor_place_taken` |
| `answer_link(p_link, p_accept)` | Accept or decline, by the side that did not ask. The role and the counsellor place are checked when accepting. Declining always works | `link_not_found`, `link_not_pending`, `helper_role_not_allowed`, `counsellor_place_taken` |
| `end_link(p_link)` | End an active link, or cancel own pending request | `link_not_found` |
| `my_links()` | Pending and active links, and closed ones as described under [Linking](#linking), with `closed_at`, the other person's name and `other_temple_or_city`, which is empty for a hidden person unless the caller is their active mentor or counsellor (a waiting request gives no exception, and a devotee does not see it for their own hidden mentor or counsellor) | |
| `search_people(p_query)` | Search by name; also returns `temple_or_city`, `role` and `mala_streak`, empty for a hidden person unless the caller is their active mentor or counsellor | |
| `friend_profile(p_person)` | The friend view; a visible profile always has the streak | |
| `my_devotees()` | One row for each devotee of the caller: `devotee_id`, `today` (the day where the devotee is), `last_card` (last day with anything filled in; a cleared card does not count), `mala_streak` and `days` (rounds and goal of the last 8 days that have rounds; eight, so that seven are there when the caller's day is one behind) | |
| `cards_of(p_person, p_from, p_to)` | Full cards between two days, at most 31; empty (null) without an active link, an empty list when there is no card | |
| `streak_for(p_person)` | Streak for the owner or a helper; empty for anyone else. The app no longer calls it | |
| `delete_my_account()` | Deletes the account and, by cascade, all its table rows, so the photo and temple or city go too | |

`set_mala_goal`, `save_card`, `my_cards`, `cards_of` and `new_comments` run with the caller's own rights (`security invoker`), so the row rules still apply to them. `set_mala_goal`, `save_card` and `my_cards` refuse any account but the signed-in one and lock its profile row. Comments, replies and read marks have no function: the app writes and deletes those rows directly, within the row rules.

## Offline use and sync (Proposed, T7, in use)

Built, being tested. The app's code is in `src/features/sync/`. Read [Known limits](#known-limits) with this section.

- Save writes the card and a `needs_sync` mark in one SQLite transaction, then the screen says saved.
- Sync runs at the start, 3 seconds after an edit, when the app is opened or left, when the internet returns, and after a failure, with waits of 30 seconds up to 15 minutes. Nothing runs while the app is closed.
- Order on the phone: send the time zone (only when it is another one than the server was told last), fetch goals, send own unsent goals, send cards (oldest first), fetch own cards changed since the last fetch. A time zone name that the server does not know stops nothing. All goals are fetched, and compared with the server's count. Cards come in parts of 200, and the server goes back five more minutes on the first part.
- A card waiting to be sent is never overwritten by a fetch. A card that was sent and not edited since takes the server's version. `save_card` gives back the stored card, so the phone sees at once which edit won.
- Cards and goals dated after today wait on the phone until their day comes.
- A card that the server refuses is marked and does not stop the others. It is tried again when it is changed, and once when sync starts again, for example when the app is opened anew. A goal that the server can never store is dropped, and the server's goals count.
- Every request names the account whose cards are open. The server refuses it when somebody else is signed in.
- If the server ends the session, the cards stay on the phone.
- Search, requests, other people's cards and comments need internet. Other people's cards are held in memory only and never saved on the phone.
- The app opens offline with the saved session.
- The app offers no way to delete a card, so sync does not have to carry deletions of cards.

While all goes well, nothing is shown. There are only four notices:

| Notice | Where |
|--------|-------|
| A day has been waiting for more than 24 hours | Today |
| The phone's date is ahead | Today |
| The server refused a day | Today, with a button that opens the day, and on that day |
| A later edit from another phone took this day's place | On that day |

### Signing out

**(Proposed, in use, T19; the approved design says unsent cards are lost, so the owner decides.)** The app first sends what waits, for up to 10 seconds, and then always asks. It never signs out by itself.

- Sent cards are taken off the phone.
- Unsent cards, an unsent goal and forms that were never saved stay on the phone, hidden and tied to that account. While something stays, the account's goals stay too, because the waiting cards are judged by them.
- A card or a goal for a day that has not come yet counts as not sent, but the app does not try to send it. When nothing that waits can be sent today, the window says so, and that it is sent when that day has come and the person is signed in here again.
- The next sign-in of that account needs internet. It fetches everything before a card opens and sends what waited.
- Removing the app before that loses what waited.

The words of the windows come from [part 6 of the sharing specification](ui/sharing-and-settings.md#6-dangerous-moment-1-signing-out).

Signing out also removes the planned reminders.

**Deleting the account** (Proposed, in use, P16) removes from the phone the account's cards, goals, forms and profile, and its rows in `start_answers`, `closed_notices` and `reminders`, after the server has deleted it. Cards of another account stay.

### Signing in on a phone that has cards (Proposed, in use, T18 and T19)

Built, being tested.

- Each account has its own cards, goals and drafts on the phone. Cards from before the first sign-in go to the first account that gets in, whether it finishes the start or already exists. A second account gets its own set and never sees the first one's.
- A new account gets the phone's goal history through `create_profile`, together with the profile and photo. The goal chosen in the start counts from today.
- A phone whose date was once wrong can finish the start: goals dated in the future are left out, or moved to today if no goal has begun, and goals from before 2000 are moved to 2000-01-01. A goal dated after the server's today is refused, and the app says that the phone's date is ahead.
- An account that already exists is opened without the start. It takes the server's goals, and goals made before sign-in are not sent. Cards keep the goal they were made with. What stayed on the phone at a [sign-out](#signing-out) is kept and sent.
- A phone where the account signs in anew fetches all its cards before the first card is shown, so an empty day cannot replace a full one.
- When both the phone and the account have a card for a day, the later `edited_at` wins (T7).

### Goals between phones and server

**Proposed, in use.** The server part is in the migration linked in [Appendix A](#appendix-a-the-server-database-scripts). The phone part is on the branch `claude/phase-4-sync`.

1. `set_mala_goal` accepts a goal with an older start day. It counts up to the day before the next goal starts. The error `newer_goal_exists` is gone.
2. When a goal for today is chosen, `set_mala_goal` removes goals that start later, because they can only come from a phone whose clock was ahead. A goal for an older day removes nothing. A date more than one day after the server's date is still refused.
3. The phone sends a card's goal only when it differs from the goal of that day, for example on cards taken over at sign-in. Otherwise the server fills the goal in. A card that exists keeps its goal in `save_card`.
4. A goal that was sent, and is gone on the server, also goes on the phone, but only after a complete list. The server cuts long lists off without an error, so the app compares with the server's count and fetches the rest. The days it covered get the goal before it.
5. A goal on the phone that is not sent yet is not replaced by a fetched goal for the same day.
6. `save_card` and `set_mala_goal` give back what the server has stored.
7. When a fetched goal list changes anything on the phone, the phone fetches all its cards again. Otherwise a phone that is paused in the middle of its sync could keep a wrong goal for a card.

`set_mala_goal`, `save_card` and `my_cards` lock the owner's profile row, so two phones at the same moment wait for each other. When an account takes over cards at sign-in, the server's goals count as already known, so the old cards keep their own goal.

### Conflict rule

Only the owner writes a card, so a clash happens only when one person uses two phones. **The whole card with the later edit wins. Items are not merged.** The phone whose edit lost says so. The phone sets `edited_at` to the later of (now) and (last known `edited_at` for that card + 1 ms), so a phone with a slow clock can still correct a card it has seen. `save_card` never accepts an `edited_at` in the future: it uses the server's time instead.

**Open forms (Proposed, in use).** Sync can change a card while one of its forms is open. A form that nobody touched follows the card. A changed form stays as it is, and Save first asks which of the two to keep ([words and buttons](ui/sharing-and-settings.md#12-when-another-phone-changed-the-same-thing-proposed)). The draft remembers what it started from, so this also holds after the app was closed or after a sign-out. All five forms use this rule, in `src/features/card/follow.ts`: reading, lecture hearing, seva, times and phone waste, and the goal.

## Day, date, goal and streak

- The day changes at 2 am (Decided, 2026-12-29, P10): the sadhana day is the local time minus 2 hours, then only the date.
- (Proposed, P10) The local time is the person's own time zone, which the server reads from `profiles.time_zone`. The date is always shown and can be changed.
- (Proposed, in use, T8) When the phone's time zone is another one than the server was told last, the next sync sends it.
- Sleep time on a card is the night before that morning (Decided, 2026-12-29, P11).
- (Proposed, P11) A sleep time of 12:00 noon or later belongs to the evening before the card date; earlier than noon belongs to the card date itself.
- `wake_time` and `sleep_time` are plain clock times. Which night they mean is a rule of the app, not stored in the data, so it must not change once real data exists.
- Filling a missed day repairs the streak (Decided, 2026-12-29, P6).
- (Proposed, P6) There is no time limit on filling a missed day.
- A new card on the server gets the goal it brings from the phone, or else the latest goal that started on or before that date (the first goal for earlier dates). A card that exists keeps its goal (T6). The phone uses the same rule for offline cards.
- `set_mala_goal` changes only cards on or after the start date the app sends (P12). With the [goal rule](#goals-between-phones-and-server), an older start day counts only up to the day before the next goal.
- `save_card` and `set_mala_goal` refuse dates more than one day after the server's own date. Card and goal dates must lie between 2000-01-01 and 2100-01-01.
- (Proposed, in use, T4) Streak = days in a row where `rounds` >= that card's own `mala_goal`, ending today or yesterday. It is calculated each time and never stored. With no streak the app shows nothing.
- The phone calculates it in `src/features/streak/streak.ts`, the server in `private.mala_streak(p_owner, p_today)`. Both pass the same 35 cases in `shared/streak-cases.json`.

## Sign-in

**Decided (2026-12-29):** Google, through Supabase, is the only way to sign in. **So a person needs a Google account to use the app.** The method is Proposed (P18) and in use: through the phone's browser. It is built and being tested. Google's own page has not been tried.

- The app uses PKCE (a one-time secret, so that only the phone that started a sign-in can finish it). It refuses to start when the secret would not be protected by a hash (a one-way fingerprint).
- It never accepts a ready session from an address, only a one-time code. An address could otherwise sign a person in to a stranger's account.
- Google asks each time which account to use, because a phone can be shared.
- A build plugin, `plugins/fresh-sign-in-page.js`, stops an old Google page from coming back after Android closed the app.
- An unknown address goes back to the screen that was open, so typed text is not lost. When the app was closed, the first open screen appears: Today, the start or the sign-in.
- Without the two Supabase values the app works on the phone alone, without sign-in. A release build treats a server address without `https` in the same way.

The other method, Android's own account picker (`signInWithIdToken`), is not used. It needs the signing key's fingerprint in Google Cloud, and its free library uses a sign-in kit that Google may remove ([library docs](https://react-native-google-signin.github.io/docs/install)). It can be added later. With the browser method, Google's screen shows `<project>.supabase.co` unless a custom domain or brand verification is set up.

Set-up for the hosted project, still to do: one "Web" client in Google Cloud, whose client ID and client secret are entered on the Google provider page of the Supabase dashboard; Supabase's callback address added to that client ([guide](https://supabase.com/docs/guides/auth/social-login/auth-google)); and `sadhana://auth-callback` added to Supabase's allowed redirect addresses ([deep links](https://supabase.com/docs/guides/auth/native-mobile-deep-linking)). The client secret never goes into the app or the repository.

Apps that ask Google only for name, email and profile are exempt from the 100 test user limit and the unverified app warning ([Google](https://support.google.com/cloud/answer/15549945)).

**Session storage (T2, in use):** the session is in Android's protected storage, through expo-secure-store. Expo sets no size limit but warns that large values can be refused by the platform ([SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)). A real Google session has not been tried there. The library renews the session by the phone's clock, so with a clock that is behind nothing was sent any more. Now a database request that the server refuses with 401 (not signed in) renews the session and is sent once more, but never when somebody else is signed in by then (`src/lib/connect.ts`).

## Phone settings and reminder

Already set in `app.config.ts`: the link scheme `sadhana`, `allowBackup: false` (also for the secure storage), the `versionCode` formula, no developer list of screens, and blocked permissions that packages had added and the app does not use: reading storage, writing storage, drawing over other apps, fingerprint and face unlock (`USE_BIOMETRIC`, `USE_FINGERPRINT`), reading Wi-Fi details (`ACCESS_WIFI_STATE`), messages from a server (`com.google.android.c2dm.permission.RECEIVE`) and 20 for numbers on the app's icon. expo-network adds `ACCESS_NETWORK_STATE`, and expo-notifications adds `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` and `WAKE_LOCK`; these are kept. The photo picker needs no permission.

- (T9, in use for this part) Android Auto Backup is off with `android.allowBackup: false`. It is on by default and would copy the app's database to the person's Google account ([Auto Backup](https://developer.android.com/identity/data/autobackup)).
- (Decided, D2) The app offers the reminder on Today on the day after the start, not during the start.
- (Proposed, in use, T12) Reminder: a daily repeating notification cannot know whether the card is empty. So there is one notification for each of the next 7 days with an empty card, planned again after every change of a card and every opening. It names the sadhana day and opens it. It is not exact: Android may delay it by up to an hour (seen on Android 15). Android 13 and later asks the person to allow notifications. If the app is not opened for 7 days, reminders stop. Signing out and deleting the account remove what is planned ([notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)).
- (Proposed, in use, P5) The reminder is offered on Today from the day after the account was first opened on this phone. The offer of a guide comes after it.

## Keys and secrets

The **publishable key** (`sb_publishable_...`) may ship inside the app. The **secret key** (`sb_secret_...`) skips every row rule and must never be in the app or the repository ([API keys](https://supabase.com/docs/guides/getting-started/api-keys)). Variables starting with `EXPO_PUBLIC_` can be read in the built app, so they are not secrets ([Expo](https://docs.expo.dev/guides/environment-variables/)).

`.env.example` (a sample settings file with names and no real values) holds these names only. The app reads all three when it is built. The update address must start with `https`, and without it the app never speaks of versions.

| Name | Meaning |
|------|---------|
| `EXPO_PUBLIC_SUPABASE_URL` | Address of the Supabase project |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `EXPO_PUBLIC_UPDATE_URL` | Address of `latest.json` |

| Where | Secrets |
|-------|---------|
| GitHub Actions of the public repository | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` |
| Private backup repository only | `SUPABASE_DB_URL`, `BACKUP_ENCRYPTION_KEY` |

## Release path (Proposed, T10)

**Built so far:** `.github/workflows/check.yml` runs on every push, in three jobs. `code` does the type check, the code style check, the unit tests, the day rule again in two time zones with clock changes, and an Expo package check. `database` starts a temporary Supabase and runs the database tests; it needs no secret and never touches a real project. Its new last step runs `dev/test-two-at-once.mjs` with two connections. This step passed on both branches. `android` does a full Android build and keeps the APK for 7 days as an artifact (a file a build run keeps). That APK is signed with the public testing key: it is for testing only and can never update a real release. It is built without the Supabase values, so it has no sign-in. In a public repository anyone signed in to GitHub can download it.

**Not built:** the release workflow below. No signing key exists and there is no release. The workflow must set `EXPO_PUBLIC_UPDATE_URL`: a first version built without it could never tell anyone about an update.

```
  tag v1.2.3
      |
      v
  GitHub Actions: checks + tests
      |
      v
  npx expo prebuild --platform android  ->  Gradle assembleRelease
      |
      v
  sign with apksigner  (needs approval for the signing secrets)
      |
      v
  certificate fingerprint is the expected one?  -- no --> stop
      | yes
      v
  GitHub Release: APK + latest.json
      |
      v
  phone reads latest.json  ->  higher versionCode?  ->  "update available"
```

An **APK** is the Android app file. Android accepts an update only if it is signed with the same key as the installed app, so the fingerprint check stops a release that no phone could install. [apksigner](https://developer.android.com/tools/apksigner) signs and checks APKs.

- `versionCode` (the number Android compares) = major*10000 + minor*100 + patch, so it always grows as long as minor and patch stay below 100. In use: `app.config.ts` computes it (0.1.0 = 100) and refuses a version outside that limit.
- Action versions on 2026-12-29: [actions/checkout](https://github.com/actions/checkout) v7.0.1, [actions/setup-node](https://github.com/actions/setup-node) v7.2.0, [actions/setup-java](https://github.com/actions/setup-java) v6.3.0, [actions/upload-artifact](https://github.com/actions/upload-artifact) v7.0.2, [supabase/setup-cli](https://github.com/supabase/setup-cli) v3.2.0. Pin them to full commit hashes, as `check.yml` does.
- Anyone signed in to GitHub with read access can download workflow artifacts, so in a public repository they are public ([artifacts](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)). Never keep a secret or the key in one.
- Scheduled workflows in a public repository switch off after 60 days without activity ([GitHub](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)).
- Old app versions stay in use because normal updates force nobody. Database changes must keep working with the previous app version: add first, remove later.

### Signing key

Not made yet. It will be made once and stored as a base64 (text form of a file) GitHub Actions secret in a protected environment that needs approval, never in the repository. Two backups in separate places, plus the password in a password manager. **If it is lost, no more updates are possible: everyone must uninstall and reinstall an app signed with a new key.**

### Update check

The app reads `latest.json`, a small file attached to each release, through `https://github.com/OWNER/REPO/releases/latest/download/FILE` ([linking to releases](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases)). Drafts and prereleases are never "latest". It does not use the GitHub API, which allows only 60 requests per hour per internet address without login, and phones on one mobile network can share an address ([rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)). Any published limit on release file downloads is Not verified.

| Field in `latest.json` | Meaning |
|------------------------|---------|
| `versionCode` | Compared with `nativeBuildVersion` from expo-application |
| `versionName` | Shown to the person |
| `notes` | What changed |
| `apkUrl` | Download link, `https` only |
| `sha256` | Fingerprint of the APK file, for checking a download. The app does not read it |
| `minVersionCode` | Lets a future breaking change say "please update to continue". The very first released version must already read it |

(Proposed, in use, T10) The app asks when it is opened, and after an answer not again on that day while it keeps running. A failed check shows nothing by itself; only the version row in Settings says "Could not check for a new version".

The page "Please update to continue" shows only when `minVersionCode` and `versionCode` are both higher than the installed version, so a mistake in the file cannot lock out the newest version. While it applies, sending and fetching are paused. "Fill in my card first" holds until the app is started again. Which pages show it: [part 4 of the sharing specification](ui/sharing-and-settings.md#4-update-notice-phase-8).

| | Open the download link in the browser | Install from inside the app |
|---|---------------------------------------|-----------------------------|
| Permission | None extra | `REQUEST_INSTALL_PACKAGES` |
| Code | Little | Download, file sharing and an install request |
| Person | Taps the download; Android asks to allow installs from the browser | Android still asks |

**Recommendation (Proposed, in use, T10): the browser link** for the first version.

## Backups (Proposed, T13)

Free Supabase projects have no automatic backups. Daily backups are only on Pro and above, and Supabase tells free projects to export regularly with `supabase db dump` and keep copies elsewhere ([backups](https://supabase.com/docs/guides/platform/backups), [workflow example](https://supabase.com/docs/guides/deployment/ci/backups)). That example warns: never back up your data to a public repository.

- A **separate private** repository runs `supabase db dump` every night.
- The file is encrypted (locked with a key) before it is stored, and kept 30 days. Store it where deleting really removes it: a file committed to Git stays in the history.
- GitHub runners use IPv4 (the older kind of internet address) only, so the workflow needs Supabase's "Session pooler" connection string.
- Practise a restore once before real users join, then every few months.
- The phone's SQLite is a second copy of a person's own cards, not a backup plan.
- A backup holds everyone's data, photos included, so few people should hold the key.

## Google developer verification

**This corrects an earlier note from the start of the project.** Sources: [FAQ](https://developer.android.com/developer-verification/guides/faq) (answers dated June, July and November 2026) and [guides](https://developer.android.com/developer-verification/guides).

- Since 2026-09-30 it is enforced only for installs from listed app stores in Brazil, Indonesia, Singapore and Thailand. For apps people install directly, Google says the requirements "won't apply to your app yet".
- In 2027 it goes worldwide for all apps on certified devices. No month is given. Then an unregistered app needs the "advanced flow": developer mode, a restart, a one-time one-day wait, then a warning at each install. Updates to unregistered apps fail if that flow is off.
- **Limited account:** free, no ID, up to 50 devices that each accept an invitation. **Full account:** $25 and ID. Limited can be upgraded to full, not the other way.
- Registration needs the package name and the SHA-256 fingerprint of the signing key. A lost key cannot be registered.
- (Proposed, T16) Small pilot first, then a full account before the 2027 rollout if there are more than 50 phones. Who pays is open (Q8).

## Testing

### What was tested

On 2026-12-30, on a copy of commit `3cfbebe`:

- **360 app tests** in 25 suites pass. The tests of the parts about other people run several phones. The sync tests among them run the app's real SQL against the server's SQL through `dev/stand-in-api.mjs` and `dev/stand-in-worker.mjs`.
- **460 database checks** in 10 pgTAP files pass in PGlite (`npm run test:db`). The same command plays the four stories of `dev/test-two-at-once.mjs` one after the other, which tries the test itself, not the locks.
- The case of the paused phone passes.
- `two-phones-test.ts` plays random stories with two phones, which also sign out and come back (`FIRST` and `STORIES` choose which). 1,200 extra stories passed on commit `d7cb630`; they were not run on `3cfbebe`.

Commits `fa231ab` and `25ddd04` both passed GitHub's check in all three jobs, with 420 database checks on the real, temporary Supabase, and with 220 and 268 app tests. GitHub's check has also passed on `646e19d`, and on `b531d7c` and `be7a75b` with 460 database checks and 325 and 332 app tests, in all three jobs. It has also passed on `3cfbebe` in all three jobs, the type check and the code style check included, with 360 app tests and 460 database checks, and the four cases with two connections were right in 100 of 100 rounds. Neither GitHub's check nor the tests on a copy have run on `f6294a6`. The last database step let two connections act at the same moment, 100 rounds for each of four cases, all right:

- Two counsellors become active for one devotee: always exactly one.
- A request is accepted while the helper changes the role: never a link that the role does not allow.
- A new goal and a new card are saved: the card has the goal of its day.
- Two people accept each other: neither blocks the other.

Then the test takes the locks away and must find mistakes in the first three cases, and it did.

On commit `331ab26`, 260 separate checks passed on Postgres 17.5 and 19.0.

The server part of the goal rule was checked on Postgres 17.5 and 19.0. A model of three phones (wrong clocks, cut connections, lost answers) ran the rule in 18,600 random runs without a difference. One rare case, found by hand, still left two different goals: a phone that is paused for more than five minutes in the middle of its sync. Rule 7 under [Goals between phones and server](#goals-between-phones-and-server) is there for it. The case was reproduced on commit `35f9439` and is solved on `d7cb630`. It passes on `25ddd04` and `3cfbebe` too.

The file `supabase/tests/070_streak.sql` is made from `shared/streak-cases.json` by a script and is not kept in Git. **Not tested:** two people sending each other a request, and two phones saving the same card, at the same moment; a hosted project; Google's own sign-in page; any real phone; installing a real update from GitHub Releases; and the reminder on a real phone. Screen checks by hand used an Android 15 virtual phone, where the reminder was seen.

### Plan (Proposed, T14)

1. pgTAP database tests on every change, in CI (automatic checks on GitHub) ([Supabase testing guide](https://supabase.com/docs/guides/database/postgres/testing-row-level-security)). In use.
2. A few calls through the real supabase-js client with two test users.
3. By hand on two phones before each release that touches sharing.

Unit tests (jest-expo) cover the date, card, streak and account logic. The named privacy cases are in the [build plan](planning/android-mvp.md#how-the-privacy-rules-get-tested).

## Known limits

Found by reading and running the server script and the app code, and by comparing them with the new screens. Each item says whether a solution is chosen.

Sync and sign-in:

- **a. Later goals.** Solved by the [goal rule](#goals-between-phones-and-server), which is built. One thing stays: when two phones choose a goal for the same day and one is offline, the last one sent counts, not the last one chosen. All phones and the server still agree.
- **b. Goal history at sign-in:** solved and built (T18).
- **c. Goals before cards:** solved and built. When the goal changes, the phone changes today's card without marking it for sending, because `set_mala_goal` does the same on the server. Sync sends goals before cards.
- **d. Rules on one side only.** The refusals in P20 are still not repeated in the server database, and the app is also stricter about web links. The server refuses card dates before 2000-01-01, while the app sets no earliest day. Such a day is now marked as refused.
- **e. Two sets of cards:** solved and built, for sign-in (T19) and for sending.
- **k. Goal of days before the first goal:** solved and built (goal rule, point 3).
- **m. The row lock** that makes two phones take turns works in GitHub's test for a goal and a card saved at the same moment. Two phones saving the same card at the same moment is not tested.
- **n. A card or goal dated ahead** waits on the phone until its day comes. At [sign-out](#signing-out) it counts as not sent, is not tried, and stays on the phone.

The new screens:

- **f. Photo:** solved, see T20.
- **g. Replies and "New" comments:** solved, see T21.
- **h. Ended and declined links:** solved, see T22. After an account is deleted there is still no line about its links, and a devotee's own request that is cancelled because another counsellor was accepted disappears without a line. An offer from somebody else goes on waiting, and cannot be accepted while there is a counsellor.
- **i. Streak in search results:** solved, see T23.
- **j. Two hidden people with the same name** cannot be told apart, also when one of them sends a request. This follows from D1.

Other limits:

- The owner has direct write rights on their own `daily_cards`, entry tables and `mala_goals`, because `save_card` and `set_mala_goal` run with the caller's rights. Someone using the publishable key outside the app can skip the function checks on their own data (future `edited_at`, a lower stored goal). Others are not affected as far as tested.
- Another app on the same phone can end a sign-in that is under way, by opening a false return address. Nothing leaks, and the next try works.
- `search_people` has no rate limit, so a signed-in person can collect many names.
- A comment carries only IDs (`helper_id` and `author_id`), no names. The app takes the name from `my_links`, or after the link ended from `friend_profile`, which always gives the name.
- P23 ("longest time without a card"): solved, `my_devotees()` gives the last card day of all devotees.
- A reading or hearing entry needs `minutes`. The app therefore refuses a book or note without a time (P21, in use).

## Not verified

- The app on a real phone, and sharing between two real phones. Checks so far used a virtual phone.
- Installing a real update from GitHub Releases, and the reminder on a real phone.
- The server database on a hosted Supabase project. It was tested on a temporary one.
- Two people sending each other a request, and two phones saving the same card, at the same moment.
- Sign-in with Google's own page.
- Whether a real Google session fits in expo-secure-store.
- Any published limit on GitHub release file downloads.
- Whether the nightly backup alone counts as activity that stops a free project from pausing.

## Proposed and Open

Product items P1 to P23 and open questions Q1 to Q9 are in the [overview](overview.md#proposed). Some of the P items are now decided, fully or in part, and Q3 is answered. Technical proposals, with **in use** marking those already built:

| ID | Proposal |
|----|----------|
| T1 | expo-router for screens. **In use** |
| T2 | Sign-in session in expo-secure-store. **In use** |
| T3 | The sign-in returns to the app with expo-web-browser and the app's own link scheme (goes with P18). **In use** |
| T4 | Streak counts days in a row ending today or yesterday; calculated, never stored; same test cases for phone and server. **In use** on the phone |
| T5 | Extra table `mala_goals`. **In use** on the phone |
| T6 | Each card stores its own `mala_goal`. **In use** |
| T7 | Offline save, sync order and "later whole card wins". **In use** |
| T8 | The app keeps `time_zone` in step with the phone. **In use** |
| T9 | Android Auto Backup off; signed-out callers have no rights; email never shown. **In use:** the backup setting, and the rights in the server database |
| T10 | Tag-based release, `versionCode` formula, `latest.json`, browser download for updates, signing key storage. **In use:** the `versionCode` formula and the update notice; not the release workflow or the signing key |
| T11 | Separate Supabase projects for development and real users |
| T12 | Seven single reminders scheduled ahead. **In use** |
| T13 | Nightly encrypted backup in a separate private repository, 30 days |
| T14 | Three levels of privacy testing. **In use:** unit tests and pgTAP database tests |
| T15 | Folder structure. **In use** for the parts that exist |
| T16 | Pilot first, then a full developer account if more than 50 phones |
| T17 | The temple or city line is stored as `profiles.temple_or_city`, at most 60 characters. The name and the limit are our choice. **In use** |
| T18 | `create_profile` also takes the goals the phone already has and stores them with the profile, or nothing at all. **In use** |
| T19 | Each account has its own cards on a phone; cards from before sign-in go to the first account that gets in; an existing account keeps its server goals; unsent things stay over a sign-out. **In use**; the owner decides about signing out |
| T20 | Photo kept in the database (`profile_photos`), a small JPEG of at most 100 KB, read only through a function. **In use** |
| T21 | One conversation per day and mentor or counsellor; the owner can reply, not start, and that mentor or counsellor reads the reply; read marks are private. **In use** |
| T22 | `my_links` also returns links the other person declined or ended in the last 30 days. **In use** |
| T23 | Search results show the streak, with the same rule as the temple or city line. **In use** |
| T24 | A request to a hidden person always just waits, and refusals about the other person's role and counsellor place are given only for a person the caller may see. **In use** |

The data model and functions as a whole are Proposed too. Open technical points are Q2 (names, account, region), Q8 (who holds accounts and keys) and the items under [Known limits](#known-limits) that have no chosen solution.

## Appendix A: the server database scripts

The server database is two migrations: [`20261229120000_first_version.sql`](https://github.com/dev-arctik/sadhana-tracker/blob/b531d7c/supabase/migrations/20261229120000_first_version.sql) and [`20261230120000_devotees_and_comments.sql`](https://github.com/dev-arctik/sadhana-tracker/blob/b531d7c/supabase/migrations/20261230120000_devotees_and_comments.sql).
The first holds the tables, row rules, functions and grants. The second adds the two functions for devotees, lets the app choose a comment's `id` and corrects which closed links are shown.
Their tests are in `supabase/tests/`.

They have not run on a hosted project. Before they do, they may still change. After that, every change is a new file.
