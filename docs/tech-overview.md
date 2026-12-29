<!-- docs/tech-overview.md
Technical overview of the sadhana tracker, covering what is built and what is still a plan: stack, databases, privacy rules, sync, release and testing.
Product rules and the P and Q lists are in docs/overview.md; build order is in docs/planning/android-mvp.md.
-->

# Sadhana Tracker - Technical Overview

**Type:** Technical Overview
**Created:** 2026-12-29
**Last modified:** 2026-12-29

> **Part of this is built, most is still a plan** (app code checked against commit `9a7f17e`). Built: the app shell with four tabs, the offline daily card with its database on the phone, the mala streak, the week and month views, and an automatic check and build. Still a plan: sign-in (next), the server, sync, links, comments, sharing, search, reminder, update notice, backups and releases. The server database exists only as a draft script (Appendix A), tested outside Supabase. Status per step: [build plan](planning/android-mvp.md#phases).

Labels: **Decided** (the project owner said so), **Proposed** (not confirmed), **Open** (no answer yet). Decided are only: a free Android app, React Native, Material 3, Supabase, Google through Supabase as the only sign-in (2026-12-29), no Play Store, public GitHub repository, app files on GitHub Releases, an update notice in the app, the product rules marked Decided in the [overview](overview.md), the decided parts of P2, P6, P7, P10, P11 and P14 (agreed 2026-12-29), and D1 (photo and temple or city) and D2 (the shorter start) in the overview. **Everything else technical here is Proposed**, including what is already built. **In use** means a proposal is built into the app and still waits for the owner's yes. **To be used** means a proposal is chosen for building, but the owner has not confirmed it. P and Q numbers refer to the overview; T numbers are listed under [Proposed and Open](#proposed-and-open).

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

The drawing shows the finished app. Today only the screens and SQLite exist. The app does not yet talk to Supabase or to GitHub Releases.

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
| Session storage | expo-secure-store ~58.0.4 (T2) | Keeps the sign-in session in Android's protected storage | Planned |
| Sign-in return | expo-web-browser ~58.1.0 (T3); expo-auth-session 58.0.21 is available if needed | Opens the browser and comes back to the app | Planned |
| Network state | expo-network ~58.0.6 (T7) | Tells sync when internet returns | Planned |
| Reminder | expo-notifications 58.1.12 (P5, P15) | Notifications made by the phone itself | Planned |
| Own version number | expo-application 58.1.2 (T10) | Shows the installed version; later used for the update check | Installed |
| Backend client | @supabase/supabase-js 2.121.0 | Official library for Supabase | Planned |
| Database tools | Supabase CLI 3.8.0 | Migrations (numbered database change scripts) and dumps | Planned |
| Tests | jest-expo ~58.0.18, pgTAP (database tests) (T14) | App logic and privacy rules | jest-expo installed, pgTAP planned |
| Build and release | GitHub Actions (T10) | Standard runners are free for public repositories ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)) | Check and test build in use, release workflow planned |

### Supabase free plan

| Fact | Detail |
|------|--------|
| Limits | 500 MB database, 50,000 monthly active users, 5 GB egress (data sent out), 2 active projects, **no automatic backups** ([pricing](https://supabase.com/pricing)) |
| Pausing | A project is paused after 1 week of inactivity. "A few user requests to the database each day" is typically enough to stay active. A warning is sent about one week before. A paused project can be restored for up to 1 year ([pausing](https://supabase.com/docs/guides/platform/free-project-pausing)) |
| Size estimate | About 0.8 KB per filled card without photos (measured in the database test, with 200 letters of notes). 100 people for a year is about 30 MB. Photos add at most 100 KB per person, so about 10 MB for 100 people |

(Proposed, T11) Two Supabase projects: one for development, one for real users.

## Project structure (Proposed, T15)

The folder layout, both what exists and what is planned, is described in the [build plan](planning/android-mvp.md#folder-structure-proposed-t15).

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
        v   PLANNED from here: after a save, app opened or brought to front, internet back
  save_card(p_date, p_edited_at, p_card) --> server
        |
        +-- true  --> clear needs_sync
        +-- false --> server has a newer edit; fetch that one
```

The card is written to the phone first so that saving never waits for the network. A **transaction** (several writes that all happen or none happen) keeps the card and its "still to send" mark together, so a crash cannot leave a saved card that is never sent. The top half is built. Nothing sends cards yet.

## The phone database (as built)

One file, `sadhana.db`. Its definition is `src/lib/db/migrations.ts`. The tables `mala_goals`, `daily_cards`, `reading_entries`, `hearing_entries` and `seva_entries` have the same columns and limits as the server draft below, including `no_seva`. Dates and times are stored as text, and yes/no values as 0 or 1.

These exist only on the phone:

| Table or column | What it is for |
|-----------------|----------------|
| `owners` (`id`, `account_id`) | Cards belong to a local owner made at the first start. `account_id` is empty until sign-in exists. Then it is filled in and the cards stay as they are. A second account will need its own owner (T19) |
| `drafts` (`owner_id`, `path`, `title`, `card_date`, `content`) | What was typed but not saved, one per screen, so it survives Android closing the app. Never part of a card and never sent. Today lists them under "Not saved yet" with Continue and Discard |
| `needs_sync` on `mala_goals` and `daily_cards` | The "still to send" mark. Set on every save. Nothing reads it yet |

- `daily_cards.updated_at` may be empty on the phone, because only the server sets it.
- **Migrations** (numbered database changes) run in order and are counted in SQLite's `user_version`. A released step is never edited.
- Two **triggers** (rules the database runs by itself on a change) refuse "no seva" together with seva entries.
- Rounds are saved at every touch. The other screens have a Save button.
- A whole card with its mark is written in one transaction. A save checks only the parts it changes, so an old value cannot block other changes to that day.
- `https://` is added when a link was typed without it.
- `edited_at` always moves forward: the later of now and the last value plus 1 ms.
- The day rule reads the clock on the wall (before 02:00 counts as the day before). It is also tested in places where the clocks change.
- The phone holds no data about other people.

## Data model (draft, Proposed)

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
| `display_name` | text | Required, 2 to 60 characters after trimming spaces |
| `temple_or_city` | text | Optional (empty = null), at most 60 characters after trimming (T17) |
| `role` | app_role | Required, default `devotee` |
| `is_visible` | boolean | Required, default true |
| `time_zone` | text | Required, default `Asia/Kolkata` |
| `created_at` | timestamptz (date and time) | Required, default now |

A trigger, `tidy_temple_or_city`, trims the temple or city, turns line breaks and repeated spaces into one space, and stores empty text as null. A check (a rule on the column) refuses longer text. The photo is in its own table.

### profile_photos (Proposed, to be used, T20)

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Primary key; refers to `profiles`, cascade |
| `photo` | bytea (raw bytes) | Required; must start like a JPEG (a common picture format); at most 100 KB (102,400 bytes) |

One small photo per person, kept in the database, so hiding, deleting and backups follow the same rules as the profile. The app never takes the Google photo by itself. It makes the picture small, aiming well below the limit because a list loads many photos, and encodes it again so no camera or location details stay in it.

### friend_visibility

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Primary key; refers to `profiles`, cascade |
| `show_rounds`, `show_reading`, `show_hearing`, `show_seva`, `show_wake_sleep`, `show_phone_waste` | boolean | Required, default false |

### mala_goals

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Refers to `profiles`, cascade |
| `starts_on` | date | First day the goal applies |
| `goal` | smallint | Required, 1 to 200 |

Primary key: (`owner_id`, `starts_on`).

### daily_cards

| Column | Type | Rules |
|--------|------|-------|
| `owner_id` | uuid | Refers to `profiles`, cascade |
| `card_date` | date | The sadhana day |
| `mala_goal` | smallint | Required, 1 to 200; the goal for this day |
| `rounds` | smallint | 0 to 500, may be empty |
| `wake_time`, `sleep_time` | time | May be empty |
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
| `seva_entries` | `description` text | Required, 1 to 300 characters after trimming |
| | `minutes` smallint | Optional, 0 to 1440 |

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

### comments (Proposed, to be used, T21)

| Column | Type | Rules |
|--------|------|-------|
| `id` | uuid | Primary key, generated |
| `owner_id`, `card_date` | uuid, date | Required; refer to `daily_cards`, cascade |
| `helper_id` | uuid | Required; the mentor or counsellor of the conversation; refers to `profiles`, cascade; not the owner |
| `author_id` | uuid | Required; must be `owner_id` or `helper_id` |
| `body` | text | Required, 1 to 1000 characters after trimming |
| `created_at` | timestamptz | Required, default now |

Indexes: `comments_card_idx` on (`owner_id`, `card_date`), `comments_helper_idx` on (`helper_id`).

A conversation belongs to one day and one mentor or counsellor. The owner can reply, but not start one, and only while the link is active. A comment needs a card, so a day that was never sent cannot be commented. When a mentor or counsellor deletes their account, their whole conversations go, including the devotee's replies.

### comment_reads (Proposed, to be used, T21)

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

For comments, it is decided that only the owner and the writer see one, and other mentors cannot read it (Decided, 2026-12-29, P14). (Proposed, P14) The writer loses access when the link ends. (Proposed, to be used) Who may delete is as in the table, and a reply by the owner is read by the one mentor or counsellor of that conversation (T21).

One of the policies (a policy is one row rule):

```sql
create policy read_own_or_helped on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_active_helper(id));
```

**One rule for what a hidden profile still shows.** The function `private.may_see` decides who sees a person's photo, temple or city, role and streak: the person, anyone signed in if the profile is visible, and the person's active mentors and counsellor.

`auth.uid()` is the ID of the signed-in caller. `private.is_active_helper` checks for an `active` link, so a pending request or an ended link gives nothing.

Some functions need to look past the row rules. These are **security definer** functions (they run with the rights of their creator, not the caller). They live in a `private` schema (a named group of database objects) that the API does not expose, with a thin public function in front of each, as Supabase advises. Views (saved queries) skip row rules unless set to `security_invoker`, so the plan uses none.

**Rule for every later migration:** Postgres lets everyone run a newly created function by default ([Postgres privileges](https://www.postgresql.org/docs/current/ddl-priv.html)). The draft removes that once, for the functions that exist. Each new function needs the same removal and an explicit grant, and a test for signed-out callers.

## Friends and links

### Friend path

Anyone with an account can see the ticked items, strangers included, and there are no friend requests (Decided, 2026-12-29, P7). Friends cannot read any table row. They call `friend_profile(p_person)`, which builds an answer that contains only ticked items. A key that is not ticked is absent, not just empty. A visible profile also gives the role, `temple_or_city` and the streak. There is no streak checkbox (Proposed, to be used, Q9). A hidden one gives only the name, also to a mentor or counsellor, who can read the profile row itself.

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

Search is `search_people(p_query)`: at least 2 letters, at most 20 results, the caller excluded. It returns `person_id`, `display_name`, `temple_or_city`, `role`, `mala_streak` (Proposed, to be used, T23) and `is_visible`. For a hidden person, `temple_or_city`, `role` and `mala_streak` are empty, unless the caller is their active mentor or counsellor. Only names are searched, never the temple or city, so a hidden person cannot be found through that line. A hidden person can still be found by name (P2) and sent a request.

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
                 other waiting counsellor requests -> cancelled
                 (same step, same transaction)
```

All changes go through functions, so the side that asked cannot accept its own request and nobody can write a link directly. The functions lock both people's profile rows in a fixed order, so two actions at the same moment should not break the rules (not tested). A request that the helper started can never push out a present counsellor: it is refused. When a counsellor link is accepted, a mentor link with that same person also ends.

**Closed links (Proposed, to be used, T22, goes with P22).** `my_links` also returns links that the other person declined or ended in the last 30 days. The person who closed it gets no line. A line disappears when the two have a newer request or link, and when a mentor became the counsellor. The phone remembers which line was already seen. A cancelled request is never listed.

## Functions the app calls

| Function | What it does | Errors it can raise |
|----------|--------------|---------------------|
| `create_profile(p_name, p_role, p_goal, p_time_zone, p_temple_or_city, p_past_goals)` | Creates profile, checkbox settings and all goals together, or nothing; `p_goal` counts from today; the last two values may be left out (T18) | `not_signed_in`, `date_in_future`, invalid time zone, value checks |
| `set_my_photo(p_photo)` | Saves the caller's photo, given as base64 (a picture written as text); empty (null) removes it | `not_signed_in`, value checks |
| `photos_of(p_people)` | Photos of at most 50 people; leaves out people without one or hidden from the caller | `too_many_people` |
| `new_comments()` | Comments by the other person that the caller has not read | |
| `change_role(p_role)` | Changes role; refused while a pending or active link needs the old role | `end_links_first` |
| `set_mala_goal(p_goal, p_starts_on)` | Saves the goal and updates cards from that date | `date_in_future`, `newer_goal_exists` |
| `save_card(p_date, p_edited_at, p_card)` | Saves one whole card, including `no_seva` (missing means false), which it sets last, after the old entries are replaced; returns false if the server's edit is newer | `date_in_future`, `no_seva_with_entries`, value checks |
| `request_link(p_other, p_kind, p_i_am_devotee)` | Starts a request; returns the link ID | `not_signed_in`, `helper_role_not_allowed`, `counsellor_place_taken` |
| `answer_link(p_link, p_accept)` | Accept or decline, by the side that did not ask | `link_not_found`, `link_not_pending`, `counsellor_place_taken` |
| `end_link(p_link)` | End an active link, or cancel own pending request | `link_not_found` |
| `my_links()` | Pending and active links, and closed ones as described under [Linking](#linking), with `closed_at`, the other person's name and `other_temple_or_city`, which is empty for a hidden person unless the caller is their active mentor or counsellor (a waiting request gives no exception, and a devotee does not see it for their own hidden mentor or counsellor) | |
| `search_people(p_query)` | Search by name; also returns `temple_or_city`, `role` and `mala_streak`, empty for a hidden person unless the caller is their active mentor or counsellor | |
| `friend_profile(p_person)` | The friend view; a visible profile always has the streak | |
| `streak_for(p_person)` | Streak for the owner or a helper; empty for anyone else | |
| `delete_my_account()` | Deletes the account and, by cascade, all its table rows, so the photo and temple or city go too | |

`set_mala_goal`, `save_card` and `new_comments` run with the caller's own rights (`security invoker`), so the row rules still apply to them. Comments, replies and read marks have no function: the app writes and deletes those rows directly, within the row rules.

## Offline use and sync (Proposed, T7)

Saving on the phone is built. Sending and fetching are not. Read [Known limits of the draft](#known-limits-of-the-draft) before building them.

- Save writes the card and a `needs_sync` mark in one SQLite transaction, then the screen says saved.
- Sync runs after a save, when the app opens or returns to the front, and when internet returns. There is no background sync in the first version.
- Order: goal changes first, then cards (oldest first), then fetch own cards changed since the last fetch (using `updated_at`, with a 5 minute overlap). `profiles`, `friend_visibility` and `mala_goals` have no `updated_at`, so these small tables are fetched whole.
- A card still waiting to be sent is never overwritten by a fetch.
- A failed send is retried with growing waits. An error that will never succeed (bad data) is shown on the card. It is not retried forever and not dropped.
- Search, requests, other people's cards and comments need internet. Other people's cards are held in memory only and never saved on the phone.
- The app opens offline with the saved session. Sign out warns if a card is not sent yet, then removes only the signed-in account's cards from the phone (Proposed, to be used, T19).
- The app offers no way to delete a card, so sync does not have to carry deletions of cards.

### Signing in on a phone that has cards (Proposed, to be used, T18 and T19)

Not built. The app today only ever uses one local owner.

- Cards on a phone belong to the first account that signs in there. A second account on that phone gets its own empty set and never sees the first one's.
- A new account gets the phone's goal history through `create_profile`, together with the profile. A goal dated after today is refused. The goal chosen in the start counts from today and is the newest. The app then marks those goals as sent.
- An account that already has a profile keeps the goals of the server, and the phone's own goals are not sent. Every new install starts with a goal of 16, dated today and marked for sending, which would replace the person's real goal (confirmed by running it).
- When both the phone and the account have a card for a day, the later `edited_at` wins (T7).
- The app sends only cards of the owner who belongs to the signed-in account, because the server cannot notice a mix-up.

### Conflict rule

Only the owner writes a card, so a clash happens only when one person uses two phones. **The whole card with the later edit wins. Items are not merged.** The phone sets `edited_at` to the later of (now) and (last known `edited_at` for that card + 1 ms), so a phone with a slow clock can still correct a card it has seen. `save_card` never accepts an `edited_at` in the future: it uses the server's time instead.

## Day, date, goal and streak

- The day changes at 2 am (Decided, 2026-12-29, P10): the sadhana day is the local time minus 2 hours, then only the date.
- (Proposed, P10) The local time is the person's own time zone, which the server reads from `profiles.time_zone`. The date is always shown and can be changed.
- (Proposed, T8) The app updates `time_zone` when the phone's time zone changes.
- Sleep time on a card is the night before that morning (Decided, 2026-12-29, P11).
- (Proposed, P11) A sleep time of 12:00 noon or later belongs to the evening before the card date; earlier than noon belongs to the card date itself.
- `wake_time` and `sleep_time` are plain clock times. Which night they mean is a rule of the app, not stored in the data, so it must not change once real data exists.
- Filling a missed day repairs the streak (Decided, 2026-12-29, P6).
- (Proposed, P6) There is no time limit on filling a missed day.
- `save_card` copies the goal from `mala_goals` into the card when the card is first created and does not change it on later saves (T6). It takes the latest goal that started on or before that date, or the first goal for earlier dates. The phone must use the same rule for offline cards.
- `set_mala_goal` changes only cards on or after the start date the app sends, which is today (P12).
- `save_card` and `set_mala_goal` refuse dates more than one day after the server's own date.
- (Proposed, in use, T4) Streak = days in a row where `rounds` >= that card's own `mala_goal`, ending today or yesterday. It is calculated each time and never stored. With no streak the app shows nothing.
- The phone calculates it in `src/features/streak/streak.ts`, the server in `private.mala_streak(p_owner, p_today)`. Both pass the same 33 cases in `shared/streak-cases.json`.

## Sign-in

**Decided (2026-12-29):** Google, through Supabase, is the only way to sign in. **So a person needs a Google account to use the app.** What is still Proposed (P18) is only the method. There are two.

| | (a) Through the browser | (b) Android's own account picker |
|---|------------------------|----------------------------------|
| How | `supabase.auth.signInWithOAuth` opens the phone's browser and returns by the app's own link scheme (a web-style address that opens the app) | A list of the phone's Google accounts inside the app: `@react-native-google-signin/google-signin` + `signInWithIdToken` |
| Google Cloud set-up | One "Web" client only | A "Web" client and an "Android" client with the package name and the SHA-1 fingerprint (short ID) of the key that signs the APK |
| Signing key | No fingerprint needed | Testing and release keys have different fingerprints and both must be added. Changing the key breaks sign-in until the new fingerprint is added |
| Supabase dashboard | The Web client ID and client secret | All client IDs, with the Web client ID first |
| Downside | The Google screen shows `<project>.supabase.co` unless a custom domain or brand verification is set up | The free library uses Google's deprecated (being retired) sign-in SDK, which the [library docs](https://react-native-google-signin.github.io/docs/install) say Google may remove; the newer version is paid |

**Recommendation (Proposed, P18): use (a) in the first version.** Supabase also supports (b) for Android and Expo, so it can be added later.

Sources: [Google sign-in guide](https://supabase.com/docs/guides/auth/social-login/auth-google), [deep links for Expo](https://supabase.com/docs/guides/auth/native-mobile-deep-linking), [certificate fingerprints](https://developers.google.com/android/guides/client-auth) (`keytool -printcert -jarfile app.apk`).

Set-up for (a): the Google client ID and client secret are entered on the Google provider page of the Supabase dashboard, and Supabase's callback address is added to the Google client ([guide](https://supabase.com/docs/guides/auth/social-login/auth-google)). The app's link scheme (`sadhana`, already set in `app.config.ts`) is added to Supabase's allowed redirect addresses ([deep links](https://supabase.com/docs/guides/auth/native-mobile-deep-linking)). The client secret never goes into the app or the repository.

Apps that ask Google only for name, email and profile are exempt from the 100 test user limit and the unverified app warning ([Google](https://support.google.com/cloud/answer/15549945)).

**Session storage (T2):** Expo's Supabase guide keeps the session in expo-sqlite's localStorage. The whiteboard says secure storage, so the plan is expo-secure-store as the storage adapter for supabase-js. Expo sets no size limit but warns that large values can be refused by the platform ([SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)). Test on a phone.

## Phone settings and reminder

Already set in `app.config.ts`: the link scheme `sadhana`, `allowBackup: false`, the `versionCode` formula, and three permissions the app does not use are blocked (reading storage, writing storage, drawing over other apps).

- (T9, in use for this part) Android Auto Backup is off with `android.allowBackup: false`. It is on by default and would copy the app's database to the person's Google account ([Auto Backup](https://developer.android.com/identity/data/autobackup)).
- (Decided, D2) The app offers the reminder on Today on the day after the start, not during the start.
- (T12, planned) Reminder: a daily repeating notification cannot know whether the card is empty. So schedule single reminders for the next 7 days and cancel today's when the card is saved. They are not exact to the minute, because exact alarms need an extra permission that new Android versions deny by default. Android 13 and later asks the person to allow notifications. If the app is not opened for 7 days, reminders stop ([notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)).

## Keys and secrets

The **publishable key** (`sb_publishable_...`) may ship inside the app. The **secret key** (`sb_secret_...`) skips every row rule and must never be in the app or the repository ([API keys](https://supabase.com/docs/guides/getting-started/api-keys)). Variables starting with `EXPO_PUBLIC_` can be read in the built app, so they are not secrets ([Expo](https://docs.expo.dev/guides/environment-variables/)).

`.env.example` (a sample settings file with names and no real values) exists and holds these names only. The app does not read them yet.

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

**Built so far:** `.github/workflows/check.yml` runs on every push. It does the type check, the code style check, the unit tests, the day rule again in two time zones with clock changes, an Expo package check, and a full Android build. It keeps the APK for 7 days as an artifact (a file a build run keeps). That APK is signed with the public testing key: it is for testing only and can never update a real release. In a public repository anyone signed in to GitHub can download it.

**Not built:** the release workflow below. No signing key exists and there is no release.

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
- Action versions on 2026-12-29: [actions/checkout](https://github.com/actions/checkout) v7.0.1, [actions/setup-node](https://github.com/actions/setup-node) v7.2.0, [actions/setup-java](https://github.com/actions/setup-java) v6.3.0, [actions/upload-artifact](https://github.com/actions/upload-artifact) v7.0.2, [supabase/setup-cli](https://github.com/supabase/setup-cli) v3.2.0 (planned). Pin them to full commit hashes, as `check.yml` does.
- Anyone signed in to GitHub with read access can download workflow artifacts, so in a public repository they are public ([artifacts](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)). Never keep a secret or the key in one.
- Scheduled workflows in a public repository switch off after 60 days without activity ([GitHub](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)).
- Old app versions stay in use because nobody is forced to update. Database changes must keep working with the previous app version: add first, remove later.

### Signing key

Not made yet. It will be made once and stored as a base64 (text form of a file) GitHub Actions secret in a protected environment that needs approval, never in the repository. Two backups in separate places, plus the password in a password manager. **If it is lost, no more updates are possible: everyone must uninstall and reinstall an app signed with a new key.**

### Update check

The app reads `latest.json`, a small file attached to each release, through `https://github.com/OWNER/REPO/releases/latest/download/FILE` ([linking to releases](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases)). Drafts and prereleases are never "latest". It does not use the GitHub API, which allows only 60 requests per hour per internet address without login, and phones on one mobile network can share an address ([rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)). Any published limit on release file downloads is Not verified.

| Field in `latest.json` | Meaning |
|------------------------|---------|
| `versionCode` | Compared with `nativeBuildVersion` from expo-application |
| `versionName` | Shown to the person |
| `notes` | What changed |
| `apkUrl` | Download link |
| `sha256` | Fingerprint of the APK file, for checking a download. With the browser link the app does not check it |
| `minVersionCode` | Lets a future breaking change say "please update to continue". The very first released version must already read it |

The check runs when the app opens. If it fails, nothing is shown.

| | Open the download link in the browser | Install from inside the app |
|---|---------------------------------------|-----------------------------|
| Permission | None extra | `REQUEST_INSTALL_PACKAGES` |
| Code | Little | Download, file sharing and an install request |
| Person | Taps the download; Android asks to allow installs from the browser | Android still asks |

**Recommendation (Proposed, T10): the browser link** for the first version.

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

The SQL in Appendix A was run on 2026-12-29 in PGlite (Postgres running inside Node), on Postgres 17.5 and 19.0, with a small stand-in for Supabase's auth schema. **260 checks passed on both**: 125 from the earlier draft and 135 new ones, 33 of them the shared streak cases. A few earlier checks were adjusted to the new comment and streak rules. 53 deliberately broken copies (23 from before, 30 new) each made at least one check fail, which shows the checks can catch mistakes. **Not tested:** a real Supabase project, two requests at the same moment (including the "no seva" rule), and whether `delete_my_account` has the needed permissions on hosted Supabase. The test scripts were throwaway and will be rewritten as pgTAP files in `supabase/tests/`.

The app's own unit tests (small automatic checks of one piece of code) are in use: 170 pass on a clean copy of commit `9a7f17e`, with a real SQLite database run by Node for the storage tests. The automatic GitHub check for that commit was still running when this was written. App checks by hand used an Android 15 virtual phone.

### Plan (Proposed, T14)

1. pgTAP database tests on every change, in CI (automatic checks on GitHub) ([Supabase testing guide](https://supabase.com/docs/guides/database/postgres/testing-row-level-security)).
2. A few calls through the real supabase-js client with two test users.
3. By hand on two phones before each release that touches sharing.

Unit tests (jest-expo) cover the date, card and streak logic today. The named privacy cases are in the [build plan](planning/android-mvp.md#how-the-privacy-rules-get-tested).

## Known limits of the draft

Found by reading and running the SQL and the app code, and by comparing the draft with the new screens. Each item says whether a solution is chosen.

Sync and sign-in must handle these:

- **a. Later goals.** Setting a goal on the phone deletes goals dated later (they can only come from a phone whose clock was ahead). The server's `set_mala_goal` refuses in that case, with `newer_goal_exists`. Sync must show it, not retry forever. It can also happen with two phones offline. `create_profile` also refuses a goal dated after today, so a phone with a wrong date cannot finish the start until its date is right. The app should say so.
- **b. Goal history at sign-in.** Solved in the draft by T18; the app part is not built. The app must send the phone's goals with `create_profile`, before any card, or older days are judged by the sign-in goal.
- **c. Goals before cards.** When the goal changes, the phone also changes today's card but does not mark that card for sending. This is on purpose, because `set_mala_goal` does the same on the server. So sync must always send goals before cards.
- **d. Rules only in the app.** The refusals in P20 are not in the server draft, and the app is also stricter about web links. Decide in Phase 4 whether the server needs them.
- **e. Two sets of cards.** Answered by T19; the app part is not built. One gap, found by reading the draft and not by running it: phone cards that go to an account that already has a profile are judged by the server's goals, so "goal met" can differ from what the phone showed. No fix is chosen.
- **k. Goal of days before the first goal.** Rare: on the very first day someone fills in an earlier day, then changes the goal before anything is sent. The phone keeps the goal the card had, the server uses the new goal (confirmed by running it: 16 on the phone, 4 on the server). No fix is chosen. One way: let `save_card` take the goal the card has on the phone.

Needed for the new screens:

- **f. Photo:** solved in the draft, see T20.
- **g. Replies and "New" comments:** solved in the draft, see T21.
- **h. Ended and declined links:** solved in the draft, see T22. After an account is deleted there is still no line about its links, and a request that is cancelled because the devotee chose another counsellor disappears without a line.
- **i. Streak in search results:** solved in the draft, see T23.
- **j. Two hidden people with the same name** cannot be told apart, also when one of them sends a request. This follows from D1.

Other limits:

- The owner has direct write rights on their own `daily_cards`, entry tables and `mala_goals`, because `save_card` and `set_mala_goal` run with the caller's rights. Someone using the publishable key outside the app can skip the function checks on their own data (future `edited_at`, a lower stored goal). This also lets two values of one person make the search and the profile view fail for other people: an unknown `time_zone` on their profile, and a card date at the very edge of what Postgres knows. Nobody can read or change someone else's data this way. Appendix A still has both holes. The server migration on branch `claude/phase-1-sign-in` (commit `0963cc6`) closes them: a trigger, `check_time_zone`, refuses an unknown time zone, and card and goal dates must lie between 2000-01-01 and 2100-01-01. Checked on 2026-12-29 on Postgres 17.5 and 19.0: one person tried 120 extreme values as direct writes, the migration accepted 76, and none of those broke a call made by a stranger or an active mentor.
- `search_people` has no rate limit, so a signed-in person can collect many names.
- A comment carries only IDs (`helper_id` and `author_id`), no names. The app takes the name from `my_links`, or after the link ended from `friend_profile`, which always gives the name.
- For P23 ("longest time without a card") no function gives the last card day of all devotees. It belongs to Phase 6.
- A reading or hearing entry needs `minutes`. The app therefore refuses a book or note without a time (P21, in use).

## Not verified

- The app on a real phone. Checks so far used a virtual phone.
- The database script on a real Supabase project.
- Two requests at the same moment.
- `delete_my_account` permissions on hosted Supabase.
- Whether the session fits in expo-secure-store.
- Any published limit on GitHub release file downloads.
- Whether the nightly backup alone counts as activity that stops a free project from pausing.

## Proposed and Open

Product items P1 to P23 and open questions Q1 to Q9 are in the [overview](overview.md#proposed). Some of the P items are now decided, fully or in part, and Q3 is answered. Technical proposals, with **in use** marking those already built:

| ID | Proposal |
|----|----------|
| T1 | expo-router for screens. **In use** |
| T2 | Sign-in session in expo-secure-store |
| T3 | The sign-in returns to the app with expo-web-browser and the app's own link scheme (goes with P18) |
| T4 | Streak counts days in a row ending today or yesterday; calculated, never stored; same test cases for phone and server. **In use** on the phone |
| T5 | Extra table `mala_goals`. **In use** on the phone |
| T6 | Each card stores its own `mala_goal`. **In use** |
| T7 | Offline save, sync order and "later whole card wins" |
| T8 | The app keeps `time_zone` in step with the phone |
| T9 | Android Auto Backup off; signed-out callers have no rights; email never shown. **In use:** only the backup part (`allowBackup: false`) |
| T10 | Tag-based release, `versionCode` formula, `latest.json`, browser download for updates, signing key storage. **In use:** only the `versionCode` formula |
| T11 | Separate Supabase projects for development and real users |
| T12 | Seven single reminders scheduled ahead |
| T13 | Nightly encrypted backup in a separate private repository, 30 days |
| T14 | Three levels of privacy testing. **In use:** only unit tests |
| T15 | Folder structure. **In use** for the parts that exist |
| T16 | Pilot first, then a full developer account if more than 50 phones |
| T17 | The temple or city line is stored as `profiles.temple_or_city`, at most 60 characters. The name and the limit are our choice |
| T18 | `create_profile` also takes the goals the phone already has and stores them with the profile, or nothing at all. **To be used** |
| T19 | Cards on a phone belong to the first account that signs in there; the app sends only the signed-in account's cards; an existing account keeps its server goals. **To be used** |
| T20 | Photo kept in the database (`profile_photos`), a small JPEG of at most 100 KB, read only through a function. **To be used** |
| T21 | One conversation per day and mentor or counsellor; the owner can reply, not start; read marks are private. **To be used** |
| T22 | `my_links` also returns links the other person declined or ended in the last 30 days. **To be used** |
| T23 | Search results show the streak, with the same rule as the temple or city line. **To be used** |

The data model and functions as a whole are a draft, so they are Proposed too. Open technical points are Q2 (names, account, region), Q8 (who holds accounts and keys) and the items under "Known limits of the draft" that have no chosen solution.

## Appendix A: tested draft SQL

This is the exact script that was tested (see Testing). It is a draft, not a finished migration. It must not be run on a server, because the migration on branch `claude/phase-1-sign-in` (`supabase/migrations/20261229120000_first_version.sql`) replaces it and closes two holes (see [Known limits of the draft](#known-limits-of-the-draft)).

```sql
-- ===== 1. Types and tables =====
create schema if not exists private;

create type public.app_role as enum ('devotee', 'mentor', 'counsellor');
create type public.link_kind as enum ('mentor', 'counsellor');
create type public.link_status as enum ('pending', 'active', 'declined', 'cancelled', 'ended');

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text not null check (char_length(btrim(display_name)) between 2 and 60),
  -- Optional line that tells people with the same name apart. Empty is always stored as null.
  temple_or_city text check (char_length(temple_or_city) between 1 and 60),
  role           public.app_role not null default 'devotee',
  is_visible     boolean not null default true,
  time_zone      text not null default 'Asia/Kolkata',
  created_at     timestamptz not null default now()
);

-- One small JPEG per person, made by the app. In the database, so that hiding, deleting and backups follow the same rules as the profile.
create table public.profile_photos (
  owner_id uuid primary key references public.profiles (id) on delete cascade,
  photo    bytea not null check (octet_length(photo) <= 102400 and substr(photo, 1, 3) = '\xffd8ff'::bytea)
);

create table public.friend_visibility (
  owner_id         uuid primary key references public.profiles (id) on delete cascade,
  show_rounds      boolean not null default false,
  show_reading     boolean not null default false,
  show_hearing     boolean not null default false,
  show_seva        boolean not null default false,
  show_wake_sleep  boolean not null default false,
  show_phone_waste boolean not null default false
);

create table public.mala_goals (
  owner_id  uuid not null references public.profiles (id) on delete cascade,
  starts_on date not null,
  goal      smallint not null check (goal between 1 and 200),
  primary key (owner_id, starts_on)
);

create table public.daily_cards (
  owner_id            uuid not null references public.profiles (id) on delete cascade,
  card_date           date not null,
  mala_goal           smallint not null check (mala_goal between 1 and 200),
  rounds              smallint check (rounds between 0 and 500),
  wake_time           time,
  sleep_time          time,
  phone_waste_minutes smallint check (phone_waste_minutes between 0 and 1440),
  -- True only when the person said "No seva". False without seva entries still means "not filled in".
  no_seva             boolean not null default false,
  edited_at           timestamptz not null,
  updated_at          timestamptz not null default now(),
  primary key (owner_id, card_date)
);
create index daily_cards_pull_idx on public.daily_cards (owner_id, updated_at);

create table public.reading_entries (
  owner_id  uuid not null,
  card_date date not null,
  position  smallint not null check (position between 1 and 20),
  minutes   smallint not null check (minutes between 0 and 1440),
  book      text check (char_length(book) <= 200),
  primary key (owner_id, card_date, position),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade
);

create table public.hearing_entries (
  owner_id  uuid not null,
  card_date date not null,
  position  smallint not null check (position between 1 and 20),
  minutes   smallint not null check (minutes between 0 and 1440),
  notes     text check (char_length(notes) <= 2000),
  link      text check (char_length(link) <= 500 and link ~* '^https?://'),
  primary key (owner_id, card_date, position),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade
);

create table public.seva_entries (
  owner_id    uuid not null,
  card_date   date not null,
  position    smallint not null check (position between 1 and 20),
  description text not null check (char_length(btrim(description)) between 1 and 300),
  minutes     smallint check (minutes between 0 and 1440),
  primary key (owner_id, card_date, position),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade
);

create table public.mentor_links (
  id           uuid primary key default gen_random_uuid(),
  devotee_id   uuid not null references public.profiles (id) on delete cascade,
  helper_id    uuid not null references public.profiles (id) on delete cascade,
  kind         public.link_kind not null,
  status       public.link_status not null default 'pending',
  requested_by uuid not null,
  created_at   timestamptz not null default now(),
  accepted_at  timestamptz,
  closed_at    timestamptz,
  closed_by    uuid,
  check (devotee_id <> helper_id),
  check (closed_by in (devotee_id, helper_id)),
  check (requested_by in (devotee_id, helper_id))
);
-- The database itself refuses a second active counsellor.
create unique index one_active_counsellor
  on public.mentor_links (devotee_id) where (kind = 'counsellor' and status = 'active');
-- The same pair cannot hold two open links of the same kind.
create unique index one_open_link_per_pair
  on public.mentor_links (devotee_id, helper_id, kind) where (status in ('pending', 'active'));
create index mentor_links_helper_idx on public.mentor_links (helper_id, status);

-- A conversation belongs to one day and one mentor or counsellor (helper_id). Only that person and the card's owner write in it.
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null,
  card_date  date not null,
  helper_id  uuid not null references public.profiles (id) on delete cascade,
  author_id  uuid not null,
  body       text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  foreign key (owner_id, card_date) references public.daily_cards on delete cascade,
  check (owner_id <> helper_id),
  check (author_id in (owner_id, helper_id))
);
create index comments_card_idx on public.comments (owner_id, card_date);
create index comments_helper_idx on public.comments (helper_id);

-- Which comments a person has read. Only that person sees it, so nobody learns whether their comment was read.
create table public.comment_reads (
  comment_id uuid not null references public.comments (id) on delete cascade,
  reader_id  uuid not null references public.profiles (id) on delete cascade,
  primary key (comment_id, reader_id)
);
create index comment_reads_reader_idx on public.comment_reads (reader_id);

-- ===== 2. Private helpers (this schema is never exposed by the API) =====
create function private.is_active_helper(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.mentor_links l
    where l.devotee_id = p_owner and l.helper_id = (select auth.uid()) and l.status = 'active'
  );
$$;

-- The one rule for what a hidden profile still shows (photo, temple or city, role, streak): the person, and their active mentors and counsellor.
create function private.may_see(p_person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and (
    p_person = (select auth.uid())
    or exists (select 1 from public.profiles p where p.id = p_person and p.is_visible)
    or private.is_active_helper(p_person));
$$;

-- The owner can only reply: the helper must have written in this conversation first, and the link must still be active.
create function private.may_reply(p_card_date date, p_helper uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.mentor_links l
    where l.devotee_id = (select auth.uid()) and l.helper_id = p_helper and l.status = 'active'
  ) and exists (
    select 1 from public.comments c
    where c.owner_id = (select auth.uid()) and c.card_date = p_card_date and c.helper_id = p_helper and c.author_id = p_helper
  );
$$;

-- The sadhana day starts at 02:00 in the owner's own time zone.
create function private.sadhana_today(p_owner uuid) returns date
language sql stable security definer set search_path = '' as $$
  select ((now() at time zone p.time_zone) - interval '2 hours')::date
  from public.profiles p where p.id = p_owner;
$$;

-- Counts days in a row that met that day's own goal, ending today or yesterday. Must pass every case in shared/streak-cases.json.
create function private.mala_streak(p_owner uuid, p_today date) returns integer
language sql stable security definer set search_path = '' as $$
  with done as (
    select c.card_date, c.card_date - (row_number() over (order by c.card_date))::int as run
    from public.daily_cards c
    where c.owner_id = p_owner and c.rounds >= c.mala_goal and c.card_date <= p_today
  )
  select coalesce((
    select count(*)::int from done group by done.run having max(done.card_date) >= p_today - 1
  ), 0);
$$;

-- Keeps the temple or city on one line without extra spaces, however it is written.
create function private.tidy_temple_or_city() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.temple_or_city := nullif(btrim(regexp_replace(new.temple_or_city, '\s+', ' ', 'g')), '');
  return new;
end $$;
create trigger tidy_temple_or_city before insert or update of temple_or_city on public.profiles
  for each row execute function private.tidy_temple_or_city();

-- "No seva" and seva entries exclude each other, also for writes that do not go through save_card.
create function private.refuse_no_seva_with_entries() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.seva_entries s where s.owner_id = new.owner_id and s.card_date = new.card_date) then
    raise exception 'no_seva_with_entries';
  end if;
  return new;
end $$;
create trigger no_seva_with_entries before update of no_seva on public.daily_cards
  for each row when (new.no_seva) execute function private.refuse_no_seva_with_entries();

-- "for share" makes this wait for a change to the same card that is still going on.
create function private.refuse_entry_with_no_seva() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.daily_cards c where c.owner_id = new.owner_id and c.card_date = new.card_date for share;
  if exists (select 1 from public.daily_cards c
             where c.owner_id = new.owner_id and c.card_date = new.card_date and c.no_seva) then
    raise exception 'no_seva_with_entries';
  end if;
  return new;
end $$;
create trigger seva_entry_with_no_seva before insert or update on public.seva_entries
  for each row execute function private.refuse_entry_with_no_seva();

-- ===== 3. Row-level security =====
alter table public.profiles          enable row level security;
alter table public.profile_photos    enable row level security;
alter table public.friend_visibility enable row level security;
alter table public.mala_goals        enable row level security;
alter table public.daily_cards       enable row level security;
alter table public.reading_entries   enable row level security;
alter table public.hearing_entries   enable row level security;
alter table public.seva_entries      enable row level security;
alter table public.mentor_links      enable row level security;
alter table public.comments          enable row level security;
alter table public.comment_reads     enable row level security;

create policy read_own_or_helped on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_active_helper(id));
create policy update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy read_own on public.friend_visibility for select to authenticated
  using (owner_id = (select auth.uid()));
create policy update_own on public.friend_visibility for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- The same pair of policies on each of the five tables that make up a card.
do $$
declare t text;
begin
  foreach t in array array['mala_goals', 'daily_cards', 'reading_entries', 'hearing_entries', 'seva_entries'] loop
    execute format('create policy read_own_or_helped on public.%I for select to authenticated
      using (owner_id = (select auth.uid()) or private.is_active_helper(owner_id))', t);
    execute format('create policy write_own on public.%I for all to authenticated
      using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
  end loop;
end $$;

create policy read_my_links on public.mentor_links for select to authenticated
  using ((select auth.uid()) in (devotee_id, helper_id));

create policy read_own_conversations on public.comments for select to authenticated
  using (owner_id = (select auth.uid())
         or (helper_id = (select auth.uid()) and private.is_active_helper(owner_id)));
create policy add_as_helper on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and helper_id = (select auth.uid()) and private.is_active_helper(owner_id));
create policy reply_as_owner on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and owner_id = (select auth.uid()) and private.may_reply(card_date, helper_id));
create policy delete_owner_or_author on public.comments for delete to authenticated
  using (owner_id = (select auth.uid())
         or (author_id = (select auth.uid()) and private.is_active_helper(owner_id)));

-- The look into comments follows the rules above, so only a comment the reader can see can be marked.
create policy read_own on public.comment_reads for select to authenticated
  using (reader_id = (select auth.uid()));
create policy mark_as_read on public.comment_reads for insert to authenticated
  with check (reader_id = (select auth.uid()) and exists (select 1 from public.comments c where c.id = comment_id));

-- ===== 4. Functions the app calls =====
-- Creates the profile, the privacy settings and all goals together, or nothing at all.
-- p_goal counts from today. p_past_goals are the goals the phone already had: [{"starts_on": "2026-12-01", "goal": 16}].
create function private.create_profile(p_name text, p_role public.app_role, p_goal smallint, p_time_zone text, p_temple_or_city text, p_past_goals jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); v_today date;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  perform now() at time zone p_time_zone;
  insert into public.profiles (id, display_name, temple_or_city, role, time_zone)
  values (v_me, btrim(p_name), p_temple_or_city, p_role, p_time_zone);
  insert into public.friend_visibility (owner_id) values (v_me);
  v_today := private.sadhana_today(v_me);
  if exists (select 1 from jsonb_array_elements(p_past_goals) g where (g->>'starts_on')::date > v_today) then
    raise exception 'date_in_future';
  end if;
  insert into public.mala_goals (owner_id, starts_on, goal)
    select v_me, (g->>'starts_on')::date, (g->>'goal')::smallint from jsonb_array_elements(p_past_goals) g;
  -- The goal chosen now wins over an older choice of the same day.
  insert into public.mala_goals (owner_id, starts_on, goal) values (v_me, v_today, p_goal)
  on conflict (owner_id, starts_on) do update set goal = excluded.goal;
end $$;

-- p_photo is a JPEG as base64 text. Null removes the photo.
create function private.set_my_photo(p_photo text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  if p_photo is null then
    delete from public.profile_photos where owner_id = v_me;
    return;
  end if;
  insert into public.profile_photos (owner_id, photo) values (v_me, decode(p_photo, 'base64'))
  on conflict (owner_id) do update set photo = excluded.photo;
end $$;

-- The photos of the people on one screen, as base64 text. Someone without a photo, or hidden from the caller, is left out.
create function private.photos_of(p_people uuid[])
returns table (person_id uuid, photo text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if cardinality(p_people) > 50 then raise exception 'too_many_people'; end if;
  return query
    select f.owner_id, translate(encode(f.photo, 'base64'), E'\n', '')
    from public.profile_photos f
    where f.owner_id = any (p_people) and private.may_see(f.owner_id);
end $$;

-- A role change is refused while the person still has devotees the new role could not have.
create function private.change_role(p_role public.app_role)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  perform 1 from public.profiles where id = v_me for update;
  if exists (select 1 from public.mentor_links l
             where l.helper_id = v_me and l.status in ('pending', 'active')
               and (p_role = 'devotee' or (p_role = 'mentor' and l.kind = 'counsellor'))) then
    raise exception 'end_links_first';
  end if;
  update public.profiles set role = p_role where id = v_me;
end $$;

-- Runs with the caller's own rights, so the row rules above still apply.
create function public.set_mala_goal(p_goal smallint, p_starts_on date)
returns void language plpgsql security invoker set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if p_starts_on > current_date + 1 then raise exception 'date_in_future'; end if;
  if exists (select 1 from public.mala_goals g where g.owner_id = v_me and g.starts_on > p_starts_on) then
    raise exception 'newer_goal_exists';
  end if;
  insert into public.mala_goals (owner_id, starts_on, goal) values (v_me, p_starts_on, p_goal)
  on conflict (owner_id, starts_on) do update set goal = excluded.goal;
  update public.daily_cards set mala_goal = p_goal, updated_at = now()
  where owner_id = v_me and card_date >= p_starts_on;
end $$;

-- Saves one whole card. Returns true when saved, false when the server already has a newer edit.
create function public.save_card(p_date date, p_edited_at timestamptz, p_card jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_edited timestamptz := least(p_edited_at, now());
  v_no_seva boolean := coalesce((p_card->>'no_seva')::boolean, false);
  v_goal smallint;
  v_saved boolean;
begin
  if p_date > current_date + 1 then raise exception 'date_in_future'; end if;
  if v_no_seva and jsonb_array_length(coalesce(p_card->'seva', '[]')) > 0 then raise exception 'no_seva_with_entries'; end if;
  -- The goal that applied on that date; before the first goal, use the first one.
  select g.goal into v_goal from public.mala_goals g where g.owner_id = v_me
  order by (g.starts_on <= p_date) desc, abs(g.starts_on - p_date) limit 1;

  insert into public.daily_cards as c
    (owner_id, card_date, mala_goal, rounds, wake_time, sleep_time, phone_waste_minutes, edited_at)
  values (v_me, p_date, v_goal, (p_card->>'rounds')::smallint, (p_card->>'wake_time')::time,
          (p_card->>'sleep_time')::time, (p_card->>'phone_waste_minutes')::smallint, v_edited)
  on conflict (owner_id, card_date) do update set
    rounds = excluded.rounds, wake_time = excluded.wake_time, sleep_time = excluded.sleep_time,
    phone_waste_minutes = excluded.phone_waste_minutes, no_seva = false, edited_at = excluded.edited_at, updated_at = now()
  where c.edited_at <= excluded.edited_at
  returning true into v_saved;
  if v_saved is null then return false; end if;

  delete from public.reading_entries where owner_id = v_me and card_date = p_date;
  delete from public.hearing_entries where owner_id = v_me and card_date = p_date;
  delete from public.seva_entries    where owner_id = v_me and card_date = p_date;
  insert into public.reading_entries (owner_id, card_date, position, minutes, book)
    select v_me, p_date, e.n, (e.v->>'minutes')::smallint, e.v->>'book'
    from jsonb_array_elements(coalesce(p_card->'reading', '[]')) with ordinality as e (v, n);
  insert into public.hearing_entries (owner_id, card_date, position, minutes, notes, link)
    select v_me, p_date, e.n, (e.v->>'minutes')::smallint, e.v->>'notes', e.v->>'link'
    from jsonb_array_elements(coalesce(p_card->'hearing', '[]')) with ordinality as e (v, n);
  insert into public.seva_entries (owner_id, card_date, position, description, minutes)
    select v_me, p_date, e.n, e.v->>'description', (e.v->>'minutes')::smallint
    from jsonb_array_elements(coalesce(p_card->'seva', '[]')) with ordinality as e (v, n);
  -- Set last, because it is refused while old seva entries are still there.
  if v_no_seva then
    update public.daily_cards set no_seva = true where owner_id = v_me and card_date = p_date;
  end if;
  return true;
end $$;

-- Comments by the other person that the caller has not read. Runs with the caller's own rights, so it only finds what the caller may read.
create function public.new_comments()
returns table (comment_id uuid, owner_id uuid, card_date date, helper_id uuid, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select c.id, c.owner_id, c.card_date, c.helper_id, c.created_at from public.comments c
  where c.author_id <> auth.uid()
    and not exists (select 1 from public.comment_reads r where r.comment_id = c.id and r.reader_id = auth.uid())
  order by c.created_at desc;
$$;

-- Either side starts a link. p_i_am_devotee says which side the caller is on.
create function private.request_link(p_other uuid, p_kind public.link_kind, p_i_am_devotee boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_devotee uuid := case when p_i_am_devotee then v_me else p_other end;
  v_helper  uuid := case when p_i_am_devotee then p_other else v_me end;
  v_role public.app_role;
  v_id uuid;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  -- Locks both people in a fixed order, so two actions at once cannot break the rules.
  perform 1 from public.profiles where id in (v_devotee, v_helper) order by id for update;
  select role into v_role from public.profiles where id = v_helper;
  if v_role is null or v_role = 'devotee' or (p_kind = 'counsellor' and v_role <> 'counsellor') then
    raise exception 'helper_role_not_allowed';
  end if;
  if not p_i_am_devotee and p_kind = 'counsellor' and exists (
      select 1 from public.mentor_links where devotee_id = v_devotee and kind = 'counsellor' and status = 'active') then
    raise exception 'counsellor_place_taken';
  end if;
  insert into public.mentor_links (devotee_id, helper_id, kind, requested_by)
  values (v_devotee, v_helper, p_kind, v_me) returning id into v_id;
  return v_id;
end $$;

-- Only the side that did not ask can accept or decline.
create function private.answer_link(p_link uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); l public.mentor_links;
begin
  select * into l from public.mentor_links where id = p_link;
  if l.id is null or v_me is null or v_me not in (l.devotee_id, l.helper_id) or v_me = l.requested_by then
    raise exception 'link_not_found';
  end if;
  perform 1 from public.profiles where id in (l.devotee_id, l.helper_id) order by id for update;
  select * into l from public.mentor_links where id = p_link for update;
  if l.status <> 'pending' then raise exception 'link_not_pending'; end if;
  if not p_accept then
    update public.mentor_links set status = 'declined', closed_at = now(), closed_by = v_me where id = p_link;
    return;
  end if;
  if l.kind = 'counsellor' then
    -- A request the devotee did not start can never push out the present counsellor.
    if l.requested_by = l.helper_id and exists (
        select 1 from public.mentor_links where devotee_id = l.devotee_id and kind = 'counsellor' and status = 'active') then
      raise exception 'counsellor_place_taken';
    end if;
    -- The change of counsellor is the devotee's choice, whoever answers last.
    update public.mentor_links set status = 'ended', closed_at = now(), closed_by = l.devotee_id
    where devotee_id = l.devotee_id and status = 'active' and (kind = 'counsellor' or helper_id = l.helper_id);
    update public.mentor_links set status = 'cancelled', closed_at = now(), closed_by = l.devotee_id
    where devotee_id = l.devotee_id and status = 'pending' and id <> p_link and (kind = 'counsellor' or helper_id = l.helper_id);
  end if;
  update public.mentor_links set status = 'active', accepted_at = now() where id = p_link;
end $$;

-- Either side can end an active link; the side that asked can cancel a pending one.
create function private.end_link(p_link uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  update public.mentor_links
  set status = case when status = 'active' then 'ended'::public.link_status else 'cancelled'::public.link_status end,
      closed_at = now(), closed_by = v_me
  where id = p_link and v_me in (devotee_id, helper_id)
    and (status = 'active' or (status = 'pending' and requested_by = v_me));
  if not found then raise exception 'link_not_found'; end if;
end $$;

-- Waiting and active links, and for 30 days those that the other person declined or ended. The one who closed a link gets no line about it.
create function private.my_links()
returns table (link_id uuid, i_am_devotee boolean, other_id uuid, other_name text, other_temple_or_city text,
               kind public.link_kind, status public.link_status, i_asked boolean, created_at timestamptz, closed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.id, l.devotee_id = auth.uid(), p.id, p.display_name, case when private.may_see(p.id) then p.temple_or_city end,
    l.kind, l.status, l.requested_by = auth.uid(), l.created_at, l.closed_at
  from public.mentor_links l
  join public.profiles p on p.id = case when l.devotee_id = auth.uid() then l.helper_id else l.devotee_id end
  where auth.uid() in (l.devotee_id, l.helper_id) and (
    l.status in ('pending', 'active')
    or (l.status in ('declined', 'ended') and l.closed_by <> auth.uid() and l.closed_at > now() - interval '30 days'
        -- Out of date once the two have asked again or linked again, or when a mentor became the counsellor.
        and not exists (select 1 from public.mentor_links n
          where n.devotee_id = l.devotee_id and n.helper_id = l.helper_id and n.status in ('pending', 'active')
            and coalesce(n.accepted_at, n.created_at) >= l.closed_at)));
$$;

-- A hidden person shows only the name, except to their active mentors and counsellor. Only names are searched.
create function private.search_people(p_query text)
returns table (person_id uuid, display_name text, temple_or_city text, role public.app_role, mala_streak integer, is_visible boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, case when p.seen then p.temple_or_city end, case when p.seen then p.role end,
    case when p.seen then private.mala_streak(p.id, private.sadhana_today(p.id)) end, p.is_visible
  from (
    select f.*, private.may_see(f.id) as seen from public.profiles f
    where auth.uid() is not null and f.id <> auth.uid() and char_length(btrim(p_query)) >= 2
      and strpos(lower(f.display_name), lower(btrim(p_query))) > 0
    order by f.display_name limit 20
  ) p order by p.display_name;
$$;

-- What a friend may see. A visible profile always shows the streak; the keys of a day are present only when their box is ticked.
create function private.friend_profile(p_person uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles; v public.friend_visibility; v_today date; v_days jsonb; v_out jsonb;
begin
  if auth.uid() is null then return null; end if;
  select * into p from public.profiles where id = p_person;
  if p.id is null then return null; end if;
  v_out := jsonb_build_object('person_id', p.id, 'display_name', p.display_name, 'is_visible', p.is_visible);
  if not p.is_visible then return v_out; end if;
  select * into v from public.friend_visibility where owner_id = p_person;
  v_today := private.sadhana_today(p_person);
  v_out := v_out || jsonb_build_object('role', p.role, 'temple_or_city', p.temple_or_city,
    'mala_streak', private.mala_streak(p_person, v_today));
  if not (v.show_rounds or v.show_reading or v.show_hearing or v.show_seva or v.show_wake_sleep or v.show_phone_waste) then
    return v_out;
  end if;
  select jsonb_agg(
      jsonb_build_object('card_date', c.card_date)
      || case when v.show_rounds then jsonb_build_object('rounds', c.rounds) else '{}' end
      || case when v.show_wake_sleep then jsonb_build_object('wake_time', c.wake_time, 'sleep_time', c.sleep_time) else '{}' end
      || case when v.show_phone_waste then jsonb_build_object('phone_waste_minutes', c.phone_waste_minutes) else '{}' end
      || case when v.show_reading then jsonb_build_object('reading', (select coalesce(jsonb_agg(jsonb_build_object('minutes', r.minutes, 'book', r.book) order by r.position), '[]')
           from public.reading_entries r where r.owner_id = c.owner_id and r.card_date = c.card_date)) else '{}' end
      || case when v.show_hearing then jsonb_build_object('hearing', (select coalesce(jsonb_agg(jsonb_build_object('minutes', h.minutes, 'notes', h.notes, 'link', h.link) order by h.position), '[]')
           from public.hearing_entries h where h.owner_id = c.owner_id and h.card_date = c.card_date)) else '{}' end
      || case when v.show_seva then jsonb_build_object('no_seva', c.no_seva, 'seva', (select coalesce(jsonb_agg(jsonb_build_object('description', s.description, 'minutes', s.minutes) order by s.position), '[]')
           from public.seva_entries s where s.owner_id = c.owner_id and s.card_date = c.card_date)) else '{}' end
      order by c.card_date desc)
    into v_days
  from public.daily_cards c
  where c.owner_id = p_person and c.card_date between v_today - 6 and v_today;
  return v_out || jsonb_build_object('days', coalesce(v_days, '[]'));
end $$;

-- For the owner and their active mentors and counsellor.
create function private.streak_for(p_person uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case when p_person = auth.uid() or private.is_active_helper(p_person) then private.mala_streak(p_person, private.sadhana_today(p_person)) end;
$$;

create function private.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

-- ===== 5. Thin public doors to the private functions =====
create function public.create_profile(p_name text, p_role public.app_role, p_goal smallint, p_time_zone text,
    p_temple_or_city text default null, p_past_goals jsonb default '[]') returns void
  language sql security invoker set search_path = '' as $$
    select private.create_profile(p_name, p_role, p_goal, p_time_zone, p_temple_or_city, p_past_goals) $$;
create function public.change_role(p_role public.app_role) returns void
  language sql security invoker set search_path = '' as $$ select private.change_role(p_role) $$;
create function public.request_link(p_other uuid, p_kind public.link_kind, p_i_am_devotee boolean) returns uuid
  language sql security invoker set search_path = '' as $$ select private.request_link(p_other, p_kind, p_i_am_devotee) $$;
create function public.answer_link(p_link uuid, p_accept boolean) returns void
  language sql security invoker set search_path = '' as $$ select private.answer_link(p_link, p_accept) $$;
create function public.end_link(p_link uuid) returns void
  language sql security invoker set search_path = '' as $$ select private.end_link(p_link) $$;
create function public.my_links() returns table (link_id uuid, i_am_devotee boolean, other_id uuid, other_name text,
    other_temple_or_city text, kind public.link_kind, status public.link_status, i_asked boolean, created_at timestamptz, closed_at timestamptz)
  language sql stable security invoker set search_path = '' as $$ select * from private.my_links() $$;
create function public.search_people(p_query text) returns table (person_id uuid, display_name text, temple_or_city text,
    role public.app_role, mala_streak integer, is_visible boolean)
  language sql stable security invoker set search_path = '' as $$ select * from private.search_people(p_query) $$;
create function public.friend_profile(p_person uuid) returns jsonb
  language sql stable security invoker set search_path = '' as $$ select private.friend_profile(p_person) $$;
create function public.streak_for(p_person uuid) returns integer
  language sql stable security invoker set search_path = '' as $$ select private.streak_for(p_person) $$;
create function public.set_my_photo(p_photo text) returns void
  language sql security invoker set search_path = '' as $$ select private.set_my_photo(p_photo) $$;
create function public.photos_of(p_people uuid[]) returns table (person_id uuid, photo text)
  language sql stable security invoker set search_path = '' as $$ select * from private.photos_of(p_people) $$;
create function public.delete_my_account() returns void
  language sql security invoker set search_path = '' as $$ select private.delete_my_account() $$;

-- ===== 6. Grants: start from nothing, then open only what the app needs =====
revoke all on all tables    in schema public  from public, anon, authenticated;
revoke all on all functions in schema public  from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on schema private from public, anon;

grant usage on schema private to authenticated;
grant select on all tables in schema public to authenticated;
-- Photos are read and written only through set_my_photo and photos_of.
revoke select on public.profile_photos from authenticated;
grant update (display_name, temple_or_city, is_visible, time_zone) on public.profiles to authenticated;
grant update (show_rounds, show_reading, show_hearing, show_seva, show_wake_sleep, show_phone_waste)
  on public.friend_visibility to authenticated;
grant insert, update, delete on public.mala_goals, public.daily_cards,
  public.reading_entries, public.hearing_entries, public.seva_entries to authenticated;
grant insert (owner_id, card_date, helper_id, author_id, body), delete on public.comments to authenticated;
grant insert on public.comment_reads to authenticated;
grant execute on all functions in schema public to authenticated;
grant execute on function private.is_active_helper(uuid), private.may_reply(date, uuid),
  private.set_my_photo(text), private.photos_of(uuid[]), private.create_profile(text, public.app_role, smallint, text, text, jsonb),
  private.change_role(public.app_role), private.request_link(uuid, public.link_kind, boolean),
  private.answer_link(uuid, boolean), private.end_link(uuid), private.my_links(), private.search_people(text),
  private.friend_profile(uuid), private.streak_for(uuid), private.delete_my_account() to authenticated;
```
