<!-- docs/ui/sharing-and-settings.md
Specification of the screens for Phases 7 and 8: what others see, a friend's page, reminder, update notice and the complete Settings.
It is linked from the build plan (docs/planning/android-mvp.md).
-->

# Sharing, reminder, updates and Settings

**Last modified:** 2026-12-31

Sources: the approved design page (not in this repository), these documents, and the server script and app code at commit `003f6b9`. Parts 1 to 7 are built at commit `f6294a6`.

"Board X" is a screen on the approved design page. "Rule" is in the docs or the server. **Proposed** is a suggestion of the UI/UX review. None of these marks means Decided. Many rules are themselves still Proposed in the [overview](../overview.md) and the [technical overview](../tech-overview.md). The messages for "no internet" and "server does not answer" are those of part 2 in [people-screens.md](people-screens.md), and they stand above the button here too.

## 1. What others see (Phase 7)

Opens from Settings. Words from board NewSharing:

| Part | Words |
|---|---|
| Switch | "Show my profile" / "When this is off, other people see only your name." |
| Sentence, profile on, nothing ticked | "Anyone with an account can see your name, photo, temple or city, role and mala streak." (Proposed, in use) |
| Sentence, with ticks | The same sentence, then a second one: "They also see your reading and seva with what you did of the last 7 days." The old sentence said "and nothing else", but the name, photo, temple or city and role are visible too (Proposed, in use) |
| Sentence, profile off | "Other people see only your name." |
| Always | "Your mentors and counsellor always see everything, old days too." |
| Row with a lock, cannot be touched | "Mala streak" / "Always shown while your profile is on" |
| Boxes, under "Also show" / "Last 7 days only" | "Rounds of each day", "Reading, with the book", "Lecture hearing, with notes and link", "Seva, with what you did", "Wake and sleep times", "Phone waste" |

"Seva, with what you did" is **changed** from the board's "Seva". The server also gives the description to strangers, and people may write names or places there. In the sentence it is "seva with what you did".

With the switch off, the streak row and the boxes are not shown (board). The ticks are kept and count again when the switch goes on (rule); the sentence then says at once what is visible.

**Saving: each touch, without a Save button** (board). This is a privacy screen, so it may never show something that is not true (Proposed):

1. The touched box or switch shows the new state and cannot be touched again for the moment.
2. The sentence changes only after the server has said yes. The screen reader speaks it.
3. If it fails, the box goes back, and the message says "This was not changed." and then the usual words.

Loading shows a turning circle, never boxes with guessed ticks. No internet: "You need internet to change what others see." with "Try again" (Proposed).

### What each person sees

| | Stranger, visible profile | Stranger, hidden profile | Active mentor or counsellor |
|---|---|---|---|
| Name | ✅ | ✅ | ✅ |
| Photo, temple or city, role | ✅ | 🚫 | ✅ |
| Mala streak | ✅ | 🚫 | ✅ |
| Ticked items, last 7 days | ✅ | 🚫 | ✅ all items, all days |
| Items without a tick, older days | 🚫 | 🚫 | ✅ |
| Daily goal | 🚫 | 🚫 | ✅ |
| Comments | 🚫 | 🚫 | only their own conversation |

A person with a waiting request counts as a stranger. "Last 7 days" means today and the six days before it. The sentence on the screen is the picture for the person. No "see it as others do" page was added, because the sentence already says it in one line.

## 2. A friend's page (Phase 7)

**Search needs nothing new.** The search of Phase 5 ([people-screens.md](people-screens.md), 1.4) is already the full one: streak, role, temple or city, hidden people. Phase 7 only adds the section below to a person's page. The page of your own mentor or counsellor shows "Also shared" too (Proposed, in use).

**"Also shared"** / "Last 7 days only" stands under the streak box (board NewAsk). One row for each ticked item, with its symbol and an arrow:

| Item | Second line, from the last 7 days |
|---|---|
| Rounds | "112 rounds" |
| Reading | "4 h 40 min" |
| Lecture hearing | "2 h 15 min" |
| Seva | "4 tasks" (one: "1 task"), the number of tasks in the last 7 days. The page behind the row lists the tasks by day. "None" when only "No seva" was said (Proposed, in use) |
| Wake and sleep | the newest day: "Up at 4:10 am, slept 9:45 pm" |
| Phone waste | "1 h 20 min" |
| Ticked, but never filled in these days | "Not filled in", without an arrow |

A row opens a page with the title "Reading" and the name below it. It lists the filled days, newest first: "Monday 28 December" / "45 min, Bhagavad-gītā As It Is". Notes and link stand there in full. Use the same words as on the card (`summary.ts`), also "None" for "No seva" (Proposed).

- The board shows "40 min a day". The total is used instead, because an average does not say whether empty days count (Proposed).
- The page behind the row is new. The checkbox promises "with the book" and "with notes and link", but the board has no place for them (Proposed).
- When the page behind a row could not be fetched again without internet, it says "No internet. These days may be old."; when the server does not answer, the usual message (Proposed, in use).
- When the part is unknown or no longer shared, the page says "There is nothing to see here now." (Proposed, in use)
- Rounds never show gold or "Goal met": the server does not tell a stranger the goal.
- Nothing ticked: no section. Something ticked but no card in 7 days: "Nothing in the last 7 days." The server then does not say which items are ticked.
- Changed while the page is open: the next loading shows the new state, without a message.

## 3. Evening reminder (Phase 8)

The offer on Today is decided. The reminder itself is still Proposed (in use, P5 and P15).

### The offer

Box on Today (board NewSecondDay): "Want an evening reminder?" / "Only on days when the card is still empty." Buttons "Not now", "Choose a time".

- It shows from the day after the start, at the first opening. "Not now" closes it for good; Settings still has it.
- Only one offer at a time (board). If "Do you have a mentor or counsellor?" is still open, the reminder shows first and the other one comes back afterwards (Proposed).
- The reminder belongs to the phone and the account. On a new phone the offer comes again, one day after signing in there (Proposed).

### The page (board NewReminder)

"Evening reminder", "It comes only when the card is still empty.", "Remind me at" 9:00 pm (touching it opens the time window that is built), "This is what you will see" with the example, "Android will ask if the app may send notifications.", buttons "Turn on reminder", "Not now".

The reminder itself (board NewNotice): "Your card for Tuesday" / "Fill it in when you have a minute. Tomorrow is fine too." Never the streak, never blame.

| State | What shows | From |
|---|---|---|
| Android 12 or older, or already allowed | Without the line "Android will ask ..." | Proposed |
| Android asks, person allows | Back to where it was opened. On Today a note for this visit: "Your reminder is on, 9:00 pm." | Proposed |
| Person does not allow | The page stays: "Your phone does not allow notifications for this app, so the reminder cannot come." Buttons "Open phone settings", "Not now" | Proposed |
| Android does not ask any more | The same state at once | Proposed |
| Person comes back from the phone settings and has allowed it | The reminder turns on by itself, because they had asked for it | Proposed |
| On, opened from Settings | Buttons "Save time" and, in red, "Turn off reminder" | Proposed |
| Permission taken away later | Settings row "Evening reminder" / "Off, notifications are not allowed on this phone". It opens the state "does not allow" | Proposed |

After a "no" the app never asks again by itself.

### Rules for building

- "Empty" means that nothing at all is filled in for that day. One round is enough to stop the reminder (Proposed).
- The name of the day is the **sadhana day**. A reminder at 1:00 am on Wednesday says "Your card for Tuesday", because the day changes at 2 am.
- Touching the reminder opens the day it names, also when it is touched the next morning (Proposed).
- Below the time (Proposed, in use): "It can come up to one hour later." Android plans it in a window of one hour, because the app has no permission for exact alarms (T12).
- Signing out and deleting the account remove all planned reminders.
- Known limits, no words needed: a card filled on another phone does not stop the reminder until this phone has fetched it. After 7 days without opening the app the reminders stop (T12).

## 4. Update notice (Phase 8)

### A new version

Window on Today when the app opens (board Update): "Version 1.1 is ready", then the notes from `latest.json`, then "Android will ask you to confirm the install. Your entries stay safe." Buttons "Later", "Get update".

- Add before the last sentence (Proposed): "Your browser downloads the file. Open it there and touch Install." Many people have never installed an app outside the Play Store.
- It comes **once** for each version. After "Later" only the row in Settings says it (Proposed).
- Only on Today, never over an open form, another window or during the start (Proposed).
- "Get update" opens the browser. If no browser opens: "No web browser was found on this phone. Turn on a browser, such as Chrome, and try again." (in the app already)
- The notes are written for users: at most two short sentences, no technical words (Proposed).
- Never tell anyone to uninstall the app first. Cards that are not sent would be lost.

### A version that must be installed

When `minVersionCode` and `versionCode` are both higher than the installed version, a full page shows in place of the tabs (Proposed, in use, no board):

"Please update to continue" / "This version can no longer send or fetch cards. Your cards on this phone are safe." / "Your browser downloads the file. Open it there and touch Install. Android will ask you to confirm." Buttons "Get update" (filled) and "Fill in my card first".

"Fill in my card first" opens Today. The card works and stays on the phone, but nothing is sent or fetched. People, Devotees, "What others see", search, "My role" and "My profile" show this page. It comes again when the app is started again. The reason: a person without internet or with little data must still be able to write down the day.

### No internet

The check fails without a word (rule). If the phone already knows that this version is too old, the page stays, and "Get update" gives the usual message. The version row in Settings then says "Could not check for a new version" (Proposed).

## 5. Settings, the complete page

Order from board NewSignOut, with the group "My account" that is already in the app. Rows that need internet still open without it and show the message there.

| Group | Row | Second line | Opens | Internet |
|---|---|---|---|---|
| My sadhana | Daily mala goal | "16 rounds" | built | no |
| | Evening reminder | "9:00 pm, only if the card is empty" or "Off" | part 3 | no |
| Sharing | What others see | "Only your name", "Profile and mala streak", "Profile, mala streak and reading", from three ticked parts on "Profile, mala streak and 3 more" | part 1 | yes |
| | Change my counsellor (only with a counsellor) | "Keshava Das stays until the new one accepts"; while a request waits "You asked Govinda Das" | People 1.4 | yes |
| My account | the person's name | "Devotee, Pune" | My profile | yes |
| | My role | "Devotee" | People 1.11 | yes |
| App | Version 1.0 | "You have the latest version", "Version 1.1 is ready", or "Could not check for a new version" | "Version 1.1 is ready": the window of part 4. Otherwise nothing | no |
| (last, red) | Sign out | | part 6 | see there |
| | Delete my account | | part 7 | yes |

The build number of today's row helps only testers. Leave it out of the version for users (Proposed).

### My profile (Phase 8, Proposed, made from board NewSameName)

Title "My profile". Photo with "Add a photo", or "Change photo" and "Remove photo". Fields "Name" and "Temple or city (optional)" with the same hints, limits and messages as in the start. Below, the same sentence as at the start: "Anyone with an account can see your photo and your temple or city. If you hide your profile, they see only your name." While the profile is hidden: "Your profile is hidden. Only your mentors and counsellor see your photo and your temple or city." (Proposed, in use) Button "Save profile".

- Leaving with changes: the window "Leave without saving?" that is built.
- On every page with a Save button that waits for the server, Back does nothing until the answer comes. After 10 seconds without an answer, Back asks "Leave without saving?", because the calls to the server have no time limit (Proposed, in use).
- The photo goes to the server separately. If only one part works: "Your name is saved, but your photo is not. Please try again." or the other way round.

## 6. Dangerous moment 1: signing out

Signing out removes the **sent** cards from the phone (T19). Before the window opens, the app tries to send what is waiting.

**Two ways are written here.** Build "Unsent cards stay". It cannot lose anything. "Unsent cards are lost" is the approved board and is kept as the alternative. The first one is built and in use, and the owner decides.

```
   Sign out ──► everything sent? ── yes ──► A  "Sign out?"
                     │ no
                     ▼
               internet? ── yes ──► "Sending 3 cards" ── works ──► A
                     │ no                   │ fails
                     ▼                      ▼
               B "not sent yet"       C "could not be sent"
```

The app sends first and asks second, so most people only ever see window A. The path is the same for both ways. Only the words of B and C, their buttons, and what happens to the unsent cards differ.

**Window A, for both ways** (Proposed, because today's text becomes wrong with sync):

"Sign out?" / "All your cards are saved in your account. If you sign out now, they are removed from this phone." / "To open them again, sign in with the same Google account." Buttons "Stay signed in", "Sign out".

### Build this: unsent cards stay (Proposed)

Buttons in B and C: "Stay signed in", "Sign out". B means no internet, C any other trouble. Title: "1 card is not sent yet" or "3 cards are not sent yet".

| Paragraph | When | Words |
|---|---|---|
| 1, what waits | one card | "Your card for 29 December is only on this phone." |
| | two or three cards | "Your cards for 27, 28 and 29 December are only on this phone." |
| | more than three | "12 cards between 3 and 29 December are only on this phone." |
| | one to three cards and a goal | "Your card for 29 December and your new goal of 15 rounds are only on this phone." |
| | more than three and a goal | "12 cards between 3 and 29 December, and your new goal of 15 rounds, are only on this phone." |
| 1, then the reason | B | "There is no internet to send it." / several: "There is no internet to send them." |
| | C | "It could not be sent right now." / several: "They could not be sent right now." |
| | one card, for a later day | "That day has not come yet, so the card cannot be sent." |
| | several cards, all for later days | "Those days have not come yet, so the cards cannot be sent." |
| | card and goal, both for later days | "They are for days that have not come yet, so they cannot be sent." |
| 2 | one | "If you sign out now, it stays on this phone. It is sent when you sign in here again with the same Google account." |
| | several | "If you sign out now, they stay on this phone. They are sent when you sign in here again with the same Google account." |
| | one, for a later day | "If you sign out now, it stays on this phone. It is sent when that day has come and you are signed in here again with the same Google account." |
| | several, all for later days | "If you sign out now, they stay on this phone. They are sent when those days have come and you are signed in here again with the same Google account." |
| 3 | one card | "Do not remove the app before that, or this card is lost." |
| | several cards | "Do not remove the app before that, or these cards are lost." |
| | one card and a goal | "Do not remove the app before that, or this card and your new goal are lost." |
| | several cards and a goal | "Do not remove the app before that, or these cards and your new goal are lost." |

Only a goal waits, same buttons, one paragraph:

- "Your new goal is not sent yet" / "If you sign out now, your goal of 12 rounds stays on this phone. It is sent when you sign in here again with the same Google account."
- For a later day: "Your new goal is not sent yet" / "It is for a day that has not come yet, so it cannot be sent. If you sign out now, your goal of 8 rounds stays on this phone. It is sent when that day has come and you are signed in here again with the same Google account."

The other points:

- "Sign out" is not red here, because nothing is lost.
- The sent cards go from the phone. The unsent cards, an unsent goal and forms that were never saved stay, tied to this account.
- Another person who signs in on this phone never sees them, and they are never sent to another account.
- At the next sign-in of this account they are sent like any waiting card. No extra message.

### The alternative: unsent cards are lost (board NewSignOut)

| | Title | Text | Buttons |
|---|---|---|---|
| B | "3 cards are not sent yet" | "Your cards for 27, 28 and 29 December are only on this phone. There is no internet to send them." / "If you sign out now, these 3 cards are lost." | "Sign out and lose them" (red), "Stay signed in" (filled) |
| C (Proposed) | "3 cards are not sent yet" | "Your cards for 27, 28 and 29 December are only on this phone. They could not be sent right now." / the same last sentence | the same |

- One card: "If you sign out now, this card is lost." / "Sign out and lose it".
- Only a new goal is waiting: "Your new goal is not sent yet" / "If you sign out now, your goal of 12 rounds is lost." / "Sign out and lose it" (Proposed).
- Forms that were never saved go too, without a word (Proposed).

### For both ways

- More than three cards: "12 cards between 3 and 29 December are only on this phone."
- While sending, the title is "Sending 1 card", "Sending 3 cards", or "Sending your new goal" when only a goal waits. The button is "Stay signed in", so nobody has to wait. It ends after 10 seconds at most, and then B or C shows if something is still not sent (Proposed). A card or goal for a later day is not tried, so if nothing else waits, there is no "Sending" (Proposed).
- The app signs out only after the person has touched a button in A, B or C. It never signs out by itself after sending.
- After signing out the sign-in page opens. Requests, people and comments in memory are gone too.

### Needed together with sync, in Phase 4

As soon as signing out removes cards, the text in the app from before sync is wrong. So these belong to Phase 4 and could not wait for Phase 8. All three are built:

1. The row in Settings: "Sign out" without the second line "Your cards stay on this phone".
2. Window A with its new text.
3. Sending before asking, and windows B and C.

## 7. Dangerous moment 2: deleting the account

Page "Delete my account" (board NewDelete): "This removes, for ever:" with four points, the box about safety copies, the tick "I know this cannot be undone", then "Delete my account" (an outlined red button that works only after the tick) and "Keep my account", the filled one (Proposed, in use).

| Point | Words |
|---|---|
| 1 | "All your daily cards and your mala streak" |
| 2 | "Your links with your mentors and counsellor". For a mentor or counsellor: "Your links with your mentors, your counsellor and your devotees" (Proposed) |
| 3 | "All comments, also the ones you wrote to others". For a mentor or counsellor add: "and the replies of your devotees" (Proposed, because the server deletes them too) |
| 4 | "Your name, your photo, and your temple or city" |
| Box | "The person who looks after the app keeps safety copies. Your data is gone from those after 30 days." |

**Only true after Phase 9.** The box is a promise about the backups (T13). No real user may get the app before the backups exist and really disappear after 30 days.

The page is the one question, so no second window comes. The tick is not kept when the page is left.

| Moment | What happens | From |
|---|---|---|
| No internet | "There is no internet. Connect your phone and try again. Nothing was deleted." | Proposed |
| Working | The button says "Deleting". Back and "Keep my account" do nothing now | Proposed |
| Server says no | "This does not work right now, and it is not your fault. Please try again in a few minutes. Nothing was deleted." | Proposed |
| Connection lost, answer unknown | "The connection was lost, so we do not know yet if your account is deleted. Connect your phone, and the app will check." Button "Check again" | Proposed |
| Done | Sign-in page with the note "Your account is deleted. Your cards are removed from this phone too." | Proposed |

- **Order:** first the server, then the phone. The phone removes cards, goals, forms, photo and reminders of this account only after the server has said yes, also cards that were never sent. Cards of another account on this phone stay.
- **Unknown is not deleted.** The app must ask the server again before it removes anything or says "nothing was deleted".
- **Another phone** with the same account: at its next contact it shows the sign-in page with "This account does not exist any more." It removes the cards only when the server clearly says that the account is gone, never because of a failed connection (Proposed).
- Mentors, counsellors and devotees get no line (rule). The person is simply gone from their lists.

## 8. Touches

Counted on the design, from Today, without typing. Not measured on a phone.

| Job | Touches | Path |
|---|---|---|
| Hide my profile | **3** | Settings, What others see, switch |
| Tick one item | **3** | Settings, What others see, box |
| See what a friend read | **4** | People, search field, person, Reading |
| Turn on the reminder at 9 pm | **2** | Choose a time, Turn on reminder (and Android's own question) |
| Get an update | **1** | Get update (and the steps in the browser) |
| Sign out | **3** | Settings, Sign out, Sign out |
| Delete my account | **4** | Settings, Delete my account, tick, Delete my account |

## 9. Where the design does not fit, in short

| | Problem | What was done |
|---|---|---|
| E1 | The box "Seva" does not say that the description is shared | "Seva, with what you did" |
| E2 | The boxes promise book, notes and link, but the friend's page has no place for them | One page behind each row |
| E3 | "40 min a day" is not clear when days are empty | Totals of 7 days |
| E4 | The update window does not say what to do after the download | One sentence more |
| E5 | No board for: must update, "no" to notifications, editing the profile | Parts 3, 4, 5 |
| E6 | The sign-out text from before sync, "Your cards stay on this phone", became wrong with sync | Window A |

## 10. Chosen for building (Proposed, in use)

1. A version that must be installed: the card can still be filled in. Sending, fetching and the pages listed in part 4 stop.
2. Signing out with unsent cards: **open, the owner decides.** "Unsent cards stay" is built and in use.
3. Safety copies come in Phase 9, and no real user gets the app before that. The words stay.

Everything marked Proposed still waits for the owner.

## 11. Check before it counts as done

- Light, dark, 360 wide, 200% text, screen reader: the switch and each box say their state, and the sentence is spoken after a change.
- Two phones: tick and untick each item, hide and show, and compare with the table in part 1. Take the internet away between touch and answer.
- Reminder on Android 12 and on 13 or newer: allow, refuse, refuse twice, take the permission away, a time after midnight, a filled and an empty card.
- Update with a real older version: new, must update, no internet. Check that the cards are still there after installing.
- Sign out with 0, 1, 3 and 12 unsent cards, with and without internet. Then sign in with another account (it must not see them), and again with the first one (they must be sent, each once). Delete an account and take the internet away in the middle.
- Only real people can show whether someone manages the installation from the browser without help. This one should be tested first.

## 12. When another phone changed the same thing (Proposed)

When: the person touches Save in a form, and the same thing was changed on another phone after they began. "My role" uses this window too.

Window: "Which one do you want to keep?" / "This was also changed on another phone after you began. Only one of the two can stay." Buttons "Keep the other", "Keep mine".

- "Keep mine" saves what is in the form.
- "Keep the other" throws away what was changed in the form and closes it.
- Back or a touch outside returns to the form, and nothing is lost.
- A form that nobody touched shows the new content without a question.
