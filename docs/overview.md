<!-- docs/overview.md
Product overview of the planned sadhana tracker app: what it is, who uses it, and the product rules.
This is the one place that holds the numbered lists of proposals (P1...) and open questions (Q1...).
-->

# Sadhana Tracker - Project Overview

**Type:** Project Overview
**Created:** 2026-12-29
**Last modified:** 2026-12-29

This describes a **planned** app. No code exists yet. "Sadhana Tracker" is a working name (see Q2).

Three labels are used in all project documents. **Decided** means the owner of the project said so. **Proposed** means it is a suggestion that has not been confirmed. **Open** means nobody has answered yet. Anything tagged "(Proposed)" below can still change.

## What the app is

A free Android app for ISKCON devotees to record their daily sadhana (daily spiritual practice) and share it with their mentors and their counsellor. (Decided)

Related documents: [technical overview](tech-overview.md) and [build plan](planning/android-mvp.md).

The main choices already made:

- Android only, built with React Native (a way to write phone apps in JavaScript or TypeScript), with the Material 3 look (Google's current Android design style). (Decided)
- Supabase (a hosted database and sign-in service) as the backend, because there is no own server. (Decided)
- Google, through Supabase, is the only way to sign in, so a person needs a Google account to use the app. (Decided, 2026-12-29)
- Not on the Play Store. The code is in a public GitHub repository (an online project folder), the app files are downloaded from GitHub Releases, and the app says when an update exists. (Decided)

## Who uses it

People register as **devotee**, **mentor** or **counsellor**. Everyone records their own sadhana, whatever their role. (Decided)

| Role | What they do in the app |
|------|-------------------------|
| Devotee | Records daily sadhana. Can connect with mentors and one counsellor. |
| Mentor | Records own sadhana. Sees the sadhana of devotees once the link is accepted. |
| Counsellor | Records own sadhana. Can be a devotee's one counsellor, or a mentor to them. |

A "link" is the accepted connection between a devotee and a mentor or counsellor. A devotee can have many mentors but only one counsellor. (Decided)

(Proposed, P13) A person registered as mentor can only be linked as a mentor. A counsellor can be linked as counsellor or mentor. A devotee cannot be linked as either. Mentors and counsellors can have their own mentors and counsellor.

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
| Seva | Service done (the draft asks for a description, with minutes optional: see Q6) |

## User journeys

### Getting started

1. Download the app file from GitHub Releases and install it. Android asks the person to allow installs from the browser.
2. Sign in with Google. (Decided) (Proposed, P18: Google's sign-in page opens in the phone's browser, then returns to the app)
3. Enter a name, choose a role and set a daily mala goal.

### Every day

1. Open today's card and fill it in. Items can be left empty. (Proposed, P17: empty means "not filled in", 0 means "did none")
2. Save. The card is kept on the phone first, so no internet is needed. (Proposed, P1)
3. See the mala streak.
4. (Proposed, P5) Get an evening reminder if the card is empty, fill in or correct missed days, and look at week and month views.

### Connecting with a mentor or counsellor

1. Find the person by name.
2. Send a request. Either side can send it. The other side must accept. (Decided)
3. Once accepted, the mentor or counsellor sees everything, including days before the link. (Decided)

### Changing counsellor

If a devotee already has a counsellor, another counsellor can only be their mentor until the devotee changes this in settings. (Decided)

(Proposed, P3) The old counsellor stays until the new one accepts. Then the swap happens in one step. Other waiting counsellor requests are cancelled. The old counsellor's link ends and does not turn into a mentor link.

### Mentor or counsellor reviewing

1. Open the list of "my devotees".
2. Look at a devotee's days.
3. (Proposed, P5) Write a comment on a day.

### Searching for a friend

Search works like Instagram: type a name, then see the profile and streak, unless that person has turned visibility off. (Decided)

### Leaving

(Proposed, P4 and P16) Either side can remove a link at any time. A person can delete their account in Settings.

## Product rules

### Mala streak

- Each person sets their own daily mala goal (some 16, some 4). (Decided)
- A day counts when the person completes their own goal for that day. (Decided)
- The goal can be changed in settings. People sometimes do more than the goal. (Decided)
- The streak is the number of counting days in a row, ending today or yesterday, so an unfinished today does not break it. A day with no card, or below the goal, breaks it. (Proposed, T4)
- (Proposed, P12) A new goal applies from today's card onwards, today included. Earlier days keep the goal they had.
- (Proposed, P5) Extra rounds do not carry over to another day.
- Filling a missed day repairs the streak, so a broken streak can be fixed later. (Decided, 2026-12-29, P6)
- (Proposed, P6) There is no time limit on filling a missed day.

### Days and times

- The day changes at 2 am, so filling the card at 12:40 am still counts for the day before. (Decided, 2026-12-29, P10)
- (Proposed, P10) The 2 am is in the person's own time zone. The date is always shown and can be changed.
- Sleep time on a card is the night before that morning, so the whole card can be filled in one evening. (Decided, 2026-12-29, P11)
- (Proposed, P11) A time of 12:00 noon or later belongs to the evening before the card date. A time before noon belongs to the card date itself. Example: slept 00:30 on 5 January and woke 05:00 on 5 January, so both go on the 5 January card.
- The meaning of sleep time is decided and must not change once real data exists.

### Visibility and sharing

- The mala streak is visible to everyone by default. (Decided)
- Each other item has a checkbox for whether friends can see it. (Decided) (Proposed, P2: the checkboxes start unticked)
- In the design, the screen for this is called "What others see".
- A person can turn their visibility off. Then only their mentors and counsellor see their details. (Decided) (Proposed, P2: the name, and only the name, still appears in search)
- Anyone with an account can see your ticked items. There are no friend requests, but strangers can see them too. (Decided, 2026-12-29, P7) So in these documents "friend" means **any signed-in person** who is not your active mentor or counsellor, and anyone can make an account.
- (Proposed, P8 and P9) Friends see ticked items for the last 7 days only, plus the streak number. Ticking lecture hearing also shares its notes and link. Wake and sleep are one checkbox.

## Privacy in plain words

- Your sadhana is for you, your mentors and your counsellor. Other people see only what the visibility rules above allow.
- Your mentor or counsellor sees **all** your cards, old ones too, once the link is accepted.
- A person who is not signed in sees nothing. (Proposed, T9)
- Your Google email address stays in Supabase's sign-in records (its auth table) and is never shown to other people. (Proposed, T9)
- Removing a link stops access from the next request. What the person already read or photographed cannot be taken back. (Proposed, P4)
- Whoever runs the database (the Supabase project) can technically read all data, and so can anyone who holds the key to the backups. This should be told to users before they join.
- A signed-in person could collect many names by searching again and again. The draft has no limit on searching.
- (Proposed, P16 and T13) Deleting your account removes your profile, cards, links and comments, including comments you wrote for others. Copies can remain in backups until those backups expire (30 days).

## Who sees what

Columns: **You**; **Helper** = your active mentor or counsellor; **Friend** = any other signed-in person (Decided, 2026-12-29, P7); **Signed out** = no account. A pending request gives no extra access: that person is still a "friend". A removed mentor becomes a "friend" again.

### Visibility on

| Item | You | Helper | Friend | Signed out |
|------|-----|--------|--------|------------|
| Name and role | ✅ | ✅ | ✅ | 🚫 |
| Mala streak | ✅ | ✅ | ✅ on by default (see Q9) | 🚫 |
| Ticked items, last 7 days (Proposed, P8) | ✅ | ✅ | ✅ | 🚫 |
| Unticked items | ✅ | ✅ | 🚫 | 🚫 |
| All older days | ✅ | ✅ | 🚫 | 🚫 |

### Visibility off

| Item | You | Helper | Friend | Signed out |
|------|-----|--------|--------|------------|
| Name (Proposed, P2) | ✅ | ✅ | ✅ | 🚫 |
| Role, streak and every item | ✅ | ✅ | 🚫 | 🚫 |

### Other information

| Information | Who can see it |
|-------------|----------------|
| Comment on a day | Only the card's owner and the writer. Your other mentors cannot read it. (Decided, 2026-12-29, P14) (Proposed, P14: the writer loses access when the link ends) |
| Your list of links and requests | You. Each mentor or counsellor sees only the link between you and them. |
| Your checkbox settings | You only. |
| Email address | Not shown to other people in the app. |

## Not wanted and later

**Not wanted (Decided):** a japa counter inside the app, and multiple languages. No email sign-in or email code.

**Later:** a home screen widget (Decided to be later). (Proposed, no date) Sending the week by WhatsApp, a PDF report, a mangala arati field, and reading phone waste time automatically.

## Decided from the proposals (2026-12-29)

| ID | Decided part |
|----|--------------|
| P6 | Filling a missed day repairs the streak. A broken streak can be fixed later. |
| P7 | Anyone with an account can see your ticked items. No friend requests, but strangers can see them too. |
| P10 | The day changes at 2 am. Filling the card at 12:40 am still counts for the day before. |
| P11 | Sleep time is the night before. The whole card can be filled in one evening. |
| P14 | Only you and the writer see a comment. Your other mentors cannot read it. |

An ID can appear both in the table above and in the one below, when only part of it is decided.

## Proposed

Suggestions that wait for a yes or no. The technical proposals T1 onwards are listed in the [technical overview](tech-overview.md#proposed-and-open).

| ID | Proposal |
|----|----------|
| P1 | Build with Expo, TypeScript and React Native Paper, and keep data on the phone in SQLite (a small database inside the phone). |
| P2 | The item checkboxes start unticked (the streak is separate: see Q9). With visibility off, the name (only the name) still appears in search. |
| P3 | The old counsellor stays until the new one accepts, then the swap happens in one step. Other waiting counsellor requests are cancelled. The old counsellor's link ends and they do not become a mentor automatically. |
| P4 | Either side can remove a link at any time. Access stops at the next request. What was already read or photographed cannot be taken back. |
| P5 | Evening reminder on the phone if today's card is empty. Filling in or correcting missed days. Week and month views. Comments by a mentor or counsellor on a day. Extra rounds do not carry over. |
| P6 | There is no time limit on filling a missed day. |
| P8 | Friends see ticked items for the last 7 days only, plus the streak number. |
| P9 | Ticking lecture hearing shares its notes and link too. Wake and sleep is one checkbox. The checkboxes then match the whiteboard: rounds, reading and book, lecture hearing, seva, wake and sleep, phone waste. |
| P10 | The 2 am is in the person's own time zone. The date is always shown and can be changed. |
| P11 | The noon rule: a sleep time of 12:00 or later belongs to the evening before; earlier belongs to the card date itself. |
| P12 | A new goal applies from today's card onwards, today included. |
| P13 | Mentor can only be linked as mentor; counsellor as counsellor or mentor; devotee as neither. Mentors and counsellors can have their own. Role can be changed in settings, but not while links exist that the new role could not have. |
| P14 | Who may delete a comment (the owner or the writer). The writer loses access to it when the link ends. |
| P15 | No push notifications (messages sent to the phone from a server) in the first version. Requests and comments show when the app is opened. The evening reminder is made by the phone itself. |
| P16 | Delete my account in Settings removes profile, cards, links and comments. No export of own data in the first version. |
| P17 | Empty and zero differ: empty means not filled in, 0 means did none. |
| P18 | How Google sign-in works in the first version: through the phone's browser, not Android's own account picker. |

## Open questions

| ID | Question |
|----|----------|
| Q1 | Does the counsellor want hours and rounds, or marks? Raw values are stored, so marks can be worked out later without changing old data. |
| Q2 | App name, Android package name (the app's permanent ID; changing it after release means everyone reinstalls), which GitHub account owns the repository, and which Supabase region. |
| Q3 | How are two people with the same name told apart in search? Many devotees share names. A temple or city line would help, but then what shows when visibility is off? |
| Q4 | Anyone can register as counsellor or mentor with no proof. Is the devotee's own "accept" enough? |
| Q5 | After a declined request, may the person ask again? Is a block button needed? The draft database allows asking again. |
| Q6 | For seva, is a description with optional minutes right? The draft requires the description and makes minutes optional. |
| Q7 | Will minors use the app? If yes, being findable by name by default needs a second look. |
| Q8 | Who pays for and holds the accounts: Google developer verification ($25, or free for up to 50 devices), Supabase, GitHub, and the signing key backups? |
| Q9 | The streak is visible by default. May a person untick it? The draft database has a streak checkbox, ticked at the start. |
