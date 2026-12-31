<!-- docs/overview.md
Product overview of the sadhana tracker app: what it is, who uses it, what exists today, and the product rules.
This is the one place that holds the numbered lists of proposals (P1...) and open questions (Q1...).
-->

# Sadhana Tracker - Project Overview

**Type:** Project Overview
**Created:** 2026-12-29
**Last modified:** 2026-12-31

This describes the whole app as it is meant to be. Only part of it is built so far (see [What exists today](#what-exists-today)). This document is checked against commit `f6294a6`. The sign-in and the server database are on GitHub on the branch `claude/phase-1-sign-in` (commit `fa231ab`), and sync is on the branch `claude/phase-4-sync` (commit `25ddd04`). Links are on `claude/phase-5-links` (commit `646e19d`), devotees' days and comments on `claude/phase-6-devotees` (`b531d7c`), and sharing on `claude/phase-7-sharing` (`be7a75b`), all on GitHub. The reminder, the update notice, "My profile" and deleting the account are on `claude/phase-8-settings`, on GitHub at `3cfbebe`; its newest commit `f6294a6` is not there yet. "Sadhana Tracker" is a working name, and the app itself currently calls itself "Sadhana" (see Q2).

Three labels are used in all project documents. **Decided** means the owner of the project said so. **Proposed** means it is a suggestion that has not been confirmed. **Open** means nobody has answered yet. Anything tagged "(Proposed)" below can still change. One extra note can follow "Proposed". **In use** means the suggestion is already built into the app, but still waits for the owner's yes.

## What the app is

A free Android app for ISKCON devotees to record their daily sadhana (daily spiritual practice) and share it with their mentors and their counsellor. (Decided)

Related documents: [technical overview](tech-overview.md), [build plan](planning/android-mvp.md) and [UX checklist](ui/ux-checklist.md) (UX means how easy and clear the app is to use).

The main choices already made:

- Android only, built with React Native (a way to write phone apps in JavaScript or TypeScript), with the Material 3 look (Google's current Android design style). (Decided)
- Supabase (a hosted database and sign-in service) as the backend, because there is no own server. (Decided)
- Google, through Supabase, is the only way to sign in, so a person needs a Google account to use the app. (Decided, 2026-12-29)
- Not on the Play Store. The code is in a public GitHub repository (an online project folder), the app files are downloaded from GitHub Releases, and the app says when an update exists. (Decided)

## What exists today

**Built:** the app's tabs (Today, Progress, People, Settings, and for a mentor or counsellor a fifth one, Devotees) and the daily card. The card works without internet. Earlier days can be opened and filled in, and the daily goal can be changed in Settings. Typed but unsaved text is kept, and Save asks which version to keep when another phone changed the same thing meanwhile (Proposed, in use). The mala streak shows on Today and at the top of Progress. Progress has a week view and a month view. The app has its own calendar and time window.

**Built, being tested:** sign-in with Google, the three-step start (name, role, goal) with an optional photo, separate cards for each account on one phone, sending cards to the server and fetching them (sync), and signing out. Also links with mentors and a counsellor (search, requests, "My role"), the days of your devotees, comments and replies, "What others see" and what a friend shares, the evening reminder, the update notice, "My profile" and deleting the account. What concerns other people needs internet. The server database is written and tested, but no hosted Supabase project exists yet, so it does not run anywhere for real users. Google's own sign-in page has not been tried.

**Still to come:** backups, the hosted Supabase project, the release workflow with its signing key, and a first release. There is no app file to download yet.

The card and streak screens have been checked on a virtual phone (a phone simulated on a computer), not on a real one. The reminder was seen on a virtual Android 15 phone. The status of each step is in the [build plan](planning/android-mvp.md#phases).

## Who uses it

People register as **devotee**, **mentor** or **counsellor**. Everyone records their own sadhana, whatever their role. (Decided)

| Role | What they do in the app |
|------|-------------------------|
| Devotee | Records daily sadhana. Can connect with mentors and one counsellor. |
| Mentor | Records own sadhana. Sees the sadhana of devotees once the link is accepted. |
| Counsellor | Records own sadhana. Can be a devotee's one counsellor, or a mentor to them. |

A "link" is the accepted connection between a devotee and a mentor or counsellor. A devotee can have many mentors but only one counsellor. (Decided)

(Proposed, in use, P13) A person registered as mentor can only be linked as a mentor. A counsellor can be linked as counsellor or mentor. A devotee cannot be linked as either. Mentors and counsellors can have their own mentors and counsellor.

## The daily card

One card per person per day. (Decided, except where tagged)

| Item | What is recorded |
|------|------------------|
| Rounds | Number of mala rounds (rounds of japa on prayer beads) |
| Reading | Time spent reading and which book |
| Lecture hearing | Time spent, with notes or a link |
| Wake time | When the person got up |
| Sleep time | When the person went to bed, the night before that morning (Decided, 2026-12-29, P11) |
| Phone waste | Time wasted on the phone |
| Seva | A list of tasks that were done, each with a short description and no time (Decided, 2026-12-30). Or the choice "No seva today" (Decided, 2026-12-29) |

## User journeys

### Getting started

1. Download the app file from GitHub Releases and install it. Android asks the person to allow installs from the browser.
2. Sign in with Google. (Decided) Google's sign-in page opens in the phone's browser, then returns to the app. Google asks each time which account to use. (Proposed, in use, P18)
3. Enter a name. A photo and a line for "Temple or city" are optional. The screen says who can see them. (Decided, D1 and D2) What is typed is kept if the app is closed. (Proposed, in use)
4. Choose a role. (Decided, D2)
5. Set a daily mala goal. This step says that anyone with an account can see the streak. Then the first card opens. (Decided, D2)

Someone who already has an account goes straight to their cards, without these steps. (Proposed, in use)

The app is meant to offer two more things on Today after the start, and each offer can be closed with "Not now" (Decided, D2). Both are built (in use). The reminder is offered from the day after the account was first opened on the phone, and the offer of a guide comes after it:

- Finding a guide, meaning a mentor or counsellor.
- The evening reminder, on the next day. Only the time of this offer is decided. The reminder itself is still Proposed (in use, P5 and P15).

Choosing what others see is not part of the start. It is in Settings. (Decided, D2)

The start needs internet, because signing in comes first. The card itself works without internet afterwards.

### Every day

1. Open today's card and fill it in. Items can be left empty. (Proposed, in use, P17: empty means "not filled in", 0 means "did none")
2. Save. Rounds are saved at every touch, and the other items have a Save button. The card is kept on the phone first, so no internet is needed. (Proposed, in use, P1)
3. See the mala streak.
4. Fill in or correct missed days, and look at week and month views. (Proposed, in use, P5)
5. (Proposed, in use, P5 and P15) Get an evening reminder if the card is empty. The app offers the reminder on Today the day after the start. (Decided, D2)

Progress shows one week or one month, and arrows go back to any earlier one. The week view is a table of seven days with every item. The month view is a calendar with the number of days the goal was met and the rounds of the month. Touching a day opens it. A blank means "not filled in" and 0 means none. (Proposed, in use)

### Connecting with a mentor or counsellor

1. Find the person by name. Their photo and temple or city help to tell apart people with the same name. (Decided, D1)
2. Send a request. Either side can send it. The other side must accept. (Decided)
3. Once accepted, the mentor or counsellor sees everything, including days before the link. (Decided)

### Changing counsellor

If a devotee already has a counsellor, another counsellor can only be their mentor until the devotee changes this in settings. (Decided)

(Proposed, in use, P3) The old counsellor stays until the new one accepts. Then the swap happens in one step. The devotee's own waiting requests to other counsellors are cancelled. Offers from other mentors and counsellors go on waiting, so nobody learns from them that a hidden person has a counsellor. The old counsellor's link ends and does not turn into a mentor link.

### Mentor or counsellor reviewing

1. Open the list of "my devotees".
2. Look at a devotee's days.
3. (Proposed, in use, P5) Write a comment on a day. (Proposed, in use) The devotee may reply, using "Write a reply". The devotee cannot start a conversation, and can reply only while the link is active. A comment counts as read when it was on the screen, not when the page was opened.

### Searching for a friend

Search works like Instagram: type a name, then see the profile and streak, unless that person has turned visibility off. (Decided) The profile shows a large photo and the temple or city line, if the person added them. A hidden profile shows only the name. (Decided, D1) (Proposed, in use, T23) The list of search results shows the streak too.

### Leaving

A person can sign out in Settings. Sent cards are then taken off the phone. Unsent cards, an unsent goal and unsaved forms stay there, hidden, until the same Google account signs in again; removing the app before that loses them. (Proposed, in use, T19; the approved design says unsent cards are lost, so the owner decides. Details: [Signing out](tech-overview.md#signing-out).)

(Proposed, P4 and P16) Either side can remove a link at any time (in use). A person can delete their account in Settings (in use).

(Proposed, in use, P22 and T22) When the other person declines a request or ends a link, you see one quiet line in People. The person who closed it sees no line.

## Product rules

### Seva

- Seva is a task that was done, not a length of time, so it has no minutes. (Decided, 2026-12-30)
- Seva has a "No seva today" choice. Empty seva still means "not filled in". (Decided, 2026-12-29)
- On an earlier day the app says "No seva that day". (Proposed, in use)
- When seva is ticked for others to see, they also see "no seva". (Proposed, in use)

### Mala streak

- Each person sets their own daily mala goal (some 16, some 4). (Decided)
- A day counts when the person completes their own goal for that day. (Decided)
- The goal can be changed in settings. People sometimes do more than the goal. (Decided)
- The streak is the number of counting days in a row, ending today or yesterday, so an unfinished today does not break it. A day with no card, or below the goal, breaks it. (Proposed, in use, T4)
- (Proposed, in use, P12) A new goal applies from today's card onwards, today included. Earlier days keep the goal they had.
- (Proposed, in use, P19) The goal starts at 16 until the person changes it.
- (Proposed, P5) Extra rounds do not carry over to another day.
- (Proposed, in use, T4) The streak is worked out each time from the cards and never stored. With no streak the app shows nothing, so a missed day is never announced.
- (Proposed, in use) Gold means "goal met" and nothing else. Each state of a day also has its own shape, so colour is not the only sign.
- Filling a missed day repairs the streak, so a broken streak can be fixed later. (Decided, 2026-12-29, P6)
- (Proposed, in use, P6) There is no time limit on filling a missed day. Any earlier day can be opened.

### Days and times

- The day changes at 2 am, so filling the card at 12:40 am still counts for the day before. (Decided, 2026-12-29, P10)
- (Proposed, in use, P10) The 2 am is in the person's own time zone (the app reads the phone's own clock). The date is always shown, and another day can be opened.
- Sleep time on a card is the night before that morning, so the whole card can be filled in one evening. (Decided, 2026-12-29, P11)
- (Proposed, in use, P11) A time of 12:00 noon or later belongs to the evening before the card date. A time before noon belongs to the card date itself. Example: slept 00:30 on 5 January and woke 05:00 on 5 January, so both go on the 5 January card.
- The meaning of sleep time is decided and must not change once real data exists.
- (Proposed, in use, P20) The app refuses a wake time that is not after the bed time, and a night of 16 hours or more, because am and pm are then most likely mixed up.
- (Proposed, in use, P21) A reading or lecture entry needs a time. 0 is allowed.

### Visibility and sharing

- The mala streak is visible to everyone by default. (Decided)
- Each other item has a checkbox for whether friends can see it. (Decided) (Proposed, in use, P2: the checkboxes start unticked)
- There is no checkbox for the streak. A visible profile shows it and a hidden one does not. (Proposed, in use, Q9)
- In the design, the screen for this is called "What others see". It is in Settings and is not part of the start. (Decided, D2)
- A person can turn their visibility off. Then only their mentors and counsellor see their details. (Decided) A hidden profile shows only the name, so no photo and no temple or city. (Decided, D1) (Proposed, in use, P2: the hidden name can still be found in search)
- Anyone with an account can see your ticked items. There are no friend requests, but strangers can see them too. (Decided, 2026-12-29, P7) So in these documents "friend" means **any signed-in person** who is not your active mentor or counsellor, and anyone can make an account.
- (Proposed, in use, P8 and P9) Friends see ticked items for the last 7 days only, plus the streak number. Ticking lecture hearing also shares its notes and link. Wake and sleep are one checkbox.

## Privacy in plain words

- Your sadhana is for you, your mentors and your counsellor. Other people see only what the visibility rules above allow.
- Your photo and your temple or city, if you add them, are shown to anyone with an account while your profile is visible. (Decided, D1)
- Your mentor or counsellor sees **all** your cards, old ones too, once the link is accepted.
- A person who is not signed in sees nothing. (Proposed, T9)
- After signing out, another account in the app does not see your cards, also not the unsent ones that stay on the phone. (Proposed, in use)
- A photo is kept in the database, made small by the app. The app never takes your Google photo by itself. It draws the picture again before sending, so no camera or location details stay in it. (Proposed, in use, T20)
- A comment and its replies are read only by you and that one mentor or counsellor. Nobody can see whether their own comment was read. (Proposed, in use, T21)
- The other person can see that you declined their request or ended a link. (Proposed, in use, T22)
- Your Google email address stays in Supabase's sign-in records (its auth table) and is never shown to other people. (Proposed, T9)
- Removing a link stops access from the next request. What the person already read or photographed cannot be taken back. (Proposed, in use, P4)
- Whoever runs the database (the Supabase project) can technically read all data, and so can anyone who holds the key to the backups. Backups contain the photos. This should be told to users before they join.
- A signed-in person could collect many names, and the photos and temple or city lines of visible profiles, by searching again and again. The server database has no limit on searching.
- (Proposed, P16 in use; T13, the backups, not built yet) Deleting your account removes your profile, photo, temple or city, cards, links and comments. If a mentor or counsellor deletes their account, their whole conversations go, including the devotee's replies. Copies can remain in backups until those backups expire (30 days).

## Who sees what

Columns: **You**; **Helper** = your active mentor or counsellor; **Friend** = any other signed-in person (Decided, 2026-12-29, P7); **Signed out** = no account. A pending request gives no extra access: that person is still a "friend". A removed mentor becomes a "friend" again.

### Visibility on

| Item | You | Helper | Friend | Signed out |
|------|-----|--------|--------|------------|
| Name and role | ✅ | ✅ | ✅ | 🚫 |
| Photo and temple or city (Decided, D1) | ✅ | ✅ | ✅ | 🚫 |
| Mala streak | ✅ | ✅ | ✅ (Proposed, in use, Q9) | 🚫 |
| Ticked items, last 7 days (Proposed, in use, P8) | ✅ | ✅ | ✅ | 🚫 |
| Unticked items | ✅ | ✅ | 🚫 | 🚫 |
| All older days | ✅ | ✅ | 🚫 | 🚫 |

### Visibility off

| Item | You | Helper | Friend | Signed out |
|------|-----|--------|--------|------------|
| Name (Decided, D1) | ✅ | ✅ | ✅ | 🚫 |
| Photo and temple or city (Decided, D1) | ✅ | ✅ | 🚫 | 🚫 |
| Role, streak and every item | ✅ | ✅ | 🚫 | 🚫 |

### Other information

| Information | Who can see it |
|-------------|----------------|
| Comment on a day | Only the card's owner and the writer. Your other mentors cannot read it. (Decided, 2026-12-29, P14) (Proposed, in use, P14: the writer loses access when the link ends) |
| Replies | You and the one mentor or counsellor of that conversation: a reply is written by the owner and is read by the mentor or counsellor of that conversation, because that is what a reply is for. Other mentors cannot read it. (Proposed, in use, T21) |
| What you have read | You only. (Proposed, in use, T21) |
| Your list of links and requests | You. Each mentor or counsellor sees only the link between you and them, also after you decline or end it. (Proposed, in use, T22: for 30 days) |
| Your checkbox settings | You only. |
| Email address | Not shown to other people in the app. |

## Not wanted and later

**Not wanted (Decided):** a japa counter inside the app, and multiple languages. No email sign-in or email code.

**Later:** a home screen widget (Decided to be later). (Proposed, no date) Sending the week by WhatsApp, a PDF report, a mangala arati field, and reading phone waste time automatically.

## Decided on names and the start (2026-12-29)

| ID | Decided |
|----|---------|
| D1 (answers Q3) | Same names: a large photo and one optional line for the temple or city help to tell people apart. A hidden profile still shows only the name. |
| D2 | A shorter start: sign in, then name, role and goal, then the first card. Finding a guide is offered on Today. The reminder is offered on the next day. "What others see" is in Settings, not in the start. The goal step says that anyone with an account can see the streak. |

## Decided from the proposals (2026-12-29)

| ID | Decided part |
|----|--------------|
| P2 | A hidden profile shows only the name (through D1). |
| P6 | Filling a missed day repairs the streak. A broken streak can be fixed later. |
| P7 | Anyone with an account can see your ticked items. No friend requests, but strangers can see them too. |
| P10 | The day changes at 2 am. Filling the card at 12:40 am still counts for the day before. |
| P11 | Sleep time is the night before. The whole card can be filled in one evening. |
| P14 | Only you and the writer see a comment. Your other mentors cannot read it. |

An ID can appear both in the table above and in the one below, when only part of it is decided.

Also decided (2026-12-29), without a P number: seva has a "No seva today" choice, and empty seva still means "not filled in". See [Seva](#seva).

## Proposed

Suggestions that wait for a yes or no. The technical proposals T1 onwards are listed in the [technical overview](tech-overview.md#proposed-and-open).

| ID | Proposal |
|----|----------|
| P1 | Build with Expo, TypeScript and React Native Paper, and keep data on the phone in SQLite (a small database inside the phone). **In use.** |
| P2 | The item checkboxes start unticked (the streak is separate: see Q9). With visibility off, the name can still be found in search. **In use.** |
| P3 | The old counsellor stays until the new one accepts, then the swap happens in one step. The devotee's own waiting requests to other counsellors are cancelled. Offers from other mentors and counsellors go on waiting, so nobody learns from them that a hidden person has a counsellor. The old counsellor's link ends and they do not become a mentor automatically. **In use.** |
| P4 | Either side can remove a link at any time. Access stops at the next request. What was already read or photographed cannot be taken back. **In use.** |
| P5 | Evening reminder on the phone if today's card is empty. Filling in or correcting missed days. Week and month views. A mentor or counsellor writes a comment on a day, and the devotee may reply (the design the owner approved has "Write a reply"). Extra rounds do not carry over. **In use.** |
| P6 | There is no time limit on filling a missed day. **In use:** any earlier day can be opened. |
| P8 | Friends see ticked items for the last 7 days only, plus the streak number. **In use.** |
| P9 | Ticking lecture hearing shares its notes and link too. Wake and sleep is one checkbox. The checkboxes then match the whiteboard: rounds, reading and book, lecture hearing, seva, wake and sleep, phone waste. **In use.** |
| P10 | The 2 am is in the person's own time zone. The date is always shown and can be changed. **In use:** the phone's own clock; the date is always shown and another day can be opened. |
| P11 | The noon rule: a sleep time of 12:00 or later belongs to the evening before; earlier belongs to the card date itself. **In use.** |
| P12 | A new goal applies from today's card onwards, today included. **In use.** |
| P13 | Mentor can only be linked as mentor; counsellor as counsellor or mentor; devotee as neither. Mentors and counsellors can have their own. Role can be changed in settings, but not while links exist that the new role could not have. **In use.** |
| P14 | Who may delete a comment. In use: the owner may delete any comment on their card; a mentor or counsellor only what they wrote, while the link is active. The writer loses access to it when the link ends. |
| P15 | No push notifications (messages sent to the phone from a server) in the first version. Requests and comments show when the app is opened. The evening reminder is made by the phone itself. **In use.** |
| P16 | Delete my account in Settings removes profile, cards, links and comments. No export of own data in the first version. **In use.** |
| P17 | Empty and zero differ: empty means not filled in, 0 means did none. **In use.** |
| P18 | How Google sign-in works in the first version: through the phone's browser, not Android's own account picker. **In use.** |
| P19 | The daily goal starts at 16 until the person changes it. **In use.** |
| P20 | The app refuses a wake time that is not after the bed time, and a night of 16 hours or more, because am and pm are then most likely mixed up. **In use.** |
| P21 | A reading or lecture entry needs a time. 0 is allowed. **In use.** |
| P22 | In use, not confirmed: when a link ends, the other person sees one quiet line in People. It goes together with T22, which also covers declined requests. |
| P23 | Suggested answer, in use, not confirmed: "My devotees" has one fixed order. New comments come first, then the longest time without a card, then the name. |

## Open questions

Q3 is answered: see D1 under [Decided on names and the start](#decided-on-names-and-the-start-2026-12-29). A suggested answer below is not a decision.

| ID | Question |
|----|----------|
| Q1 | Does the counsellor want hours and rounds, or marks? Raw values are stored, so marks can be worked out later without changing old data. **In use:** the app stores raw values. |
| Q2 | App name and Android package name (the app's permanent ID; changing it after release means everyone reinstalls): the app uses "Sadhana" and `com.devarctik.sadhana` as working choices, to be confirmed before the first release. Which Supabase region is unanswered. The GitHub account is settled in practice: the [public repository](https://github.com/dev-arctik/sadhana-tracker) is under `dev-arctik`. |
| Q4 | Anyone can register as counsellor or mentor with no proof. Is the devotee's own "accept" enough? |
| Q5 | After a declined request, may the person ask again? Is a block button needed? Suggested answer, not confirmed: a person may ask again after a "no", and there is no block button in the first version. The server database already allows asking again. |
| Q6 | For seva, is a description with optional minutes right? **Answered for the minutes:** seva has no minutes (Decided, 2026-12-30). The description stays required (**in use**). "No seva today" is decided (see [Seva](#seva)). |
| Q7 | Will minors use the app? If yes, being findable by name by default needs a second look. This matters more now, because a visible profile also shows its photo and temple or city to strangers. |
| Q8 | Who pays for and holds the accounts: Google developer verification ($25, or free for up to 50 devices), Supabase, GitHub, and the signing key backups? |
| Q9 | The streak is visible by default. May a person untick it? Suggested answer, in use, not confirmed: there is no streak checkbox. A visible profile shows the streak and a hidden one does not. The server database follows this. |
