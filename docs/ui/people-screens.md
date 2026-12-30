<!-- docs/ui/people-screens.md
Specification of the People screens for Phases 5 and 6: links, my devotees and comments.
It is linked from the build plan (docs/planning/android-mvp.md).
-->

# People screens: links, devotees and comments

**Last modified:** 2026-12-30

Sources: the approved design page (not in this repository), these documents, and the server script and app code at commit `003f6b9`. Parts 1.1 to 1.7, 1.11 and the simple form of 1.8 are built at commit `646e19d`. The full form of 1.8, and 1.9 and 1.10, come in Phase 6.

**How to read this.** "Board X" means the words or layout come from that screen on the approved design page. "Rule" means the docs or the server already say it. **Proposed** means it is a suggestion of the UI/UX review, because neither of them answers it. None of these marks means Decided. Many rules are themselves still Proposed in the [overview](../overview.md) and the [technical overview](../tech-overview.md). Names such as Govinda Das are examples. `{Name}` is the person's name, up to 60 letters, so every text with a name must be able to wrap.

"Guide" means a mentor or a counsellor. "Helper" is the server's word for the same.

## 0. Read first

This specification is to be used for building. It is still **Proposed** for the owner. Two server parts belong to it:

1. **S1**, built on the server (T24): a request to a hidden person always just waits. The "Ask" buttons must not go out before it.
2. **S2**, a new migration file in Phase 6: last card day and streak for the whole list "My devotees". The same file lets the app give a comment its own `id`.

## 1. Screens and states

### 1.1 Where things are

| Tab | Who sees it | Holds |
|---|---|---|
| People | everyone | search, waiting requests, quiet lines, my counsellor, my mentors |
| Devotees | role mentor or counsellor only (board NewDevotees) | my active devotees |
| Settings, "Change my counsellor" | only a person who has a counsellor (Proposed) | the only place where a second counsellor can be asked |

The red dot on People means "a request waits for **your** answer" and nothing else (board NewToday). For a screen reader the tab is "People, a request is waiting" (Proposed). Devotees has no dot: new replies stand first in its list (Proposed).

### 1.2 Today

| State | What shows | From |
|---|---|---|
| No link, no request, offer not closed | Box below the rows: "Do you have a mentor or counsellor?" / "They can follow your days and write to you." Buttons "Not now", "Find them" | board NewFirstCard |
| "Not now" touched, or any link or request exists | The box is gone and does not come back | Rule D2; "any link" is Proposed |
| New comment on an earlier day | Row above the rounds: "New comment from Keshava Das" / "On Monday 28 December". It opens that day | board NewToday |
| New comments on several days | Only one row, for the newest day. When that is read, the next one takes its place | Proposed |
| New comment on today's card | No row. The comment box stands right after the rounds, as on an earlier day | Proposed, because `openDay` leads today back to this tab |
| No internet | No row and no message. The card works as always | Proposed |

The row is only about comments on your **own** card (`owner_id` is you).

### 1.3 People

Order from top to bottom: search field, "Waiting for an answer", quiet lines, "My counsellor", "My mentors". A heading without anybody under it does not show (Proposed).

| State | What shows | From |
|---|---|---|
| First loading | Title, search field, and a turning circle, spoken as "Loading your people" | Proposed |
| Loading again | The old list stays, no circle | Proposed |
| Empty | "Your guides go here" / "Find your mentors and counsellor, and share your sadhana with them." Button "Find a guide" | text is in the app already; button Proposed |
| No internet, nothing loaded yet | "No internet" / "You need internet to see your guides. Your own card still works, and it stays on this phone until it can be sent." Button "Try again" | after board NewOffline |
| No internet, list still in memory | The list stays. Note on top: "No internet. This list may be old." with "Try again" | Proposed |
| Server does not answer | "This does not work right now, and it is not your fault. Please try again in a few minutes." with "Try again" | text is in the app already |
| My guide | Photo or letters, name, "Sees every day", arrow. Opens the guide's page | board NewPeople |
| Several mentors | One row each, by name. There is no limit | Rule; order Proposed |
| A guide with a hidden profile | The same row with letters in place of the photo. The server gives you no photo, not even of your own guide | Rule |

**Rows under "Waiting for an answer".** Requests you must answer come first, then your own, newest first (Proposed).

| Request | Second line | Button | From |
|---|---|---|---|
| They want to guide you | "Wants to be your mentor" / "... your counsellor" | "Answer" | board NewPeople |
| You asked a guide | "You asked them to be your mentor" / "... your counsellor" | "Cancel" | board NewPeople |
| A devotee asks you | "Wants you to be their mentor" / "... their counsellor" | "Answer" | Proposed |
| You offered to guide | "You asked to be their mentor" / "... their counsellor" | "Cancel" | Proposed |

"Cancel" works at once, without a question, because you can ask again (Proposed). The screen reader says "Cancel the request to Nitai Das". A waiting request never says how long it waits, or anything about a hidden profile.

**Quiet lines.** One box each, with "Remove". It stays until "Remove" or until the server stops sending it after 30 days. The phone remembers what was removed. A line also goes when there is a newer request or link with the same person (Proposed). No red dot.

| What happened | Heading | Title | Text | Second button | From |
|---|---|---|---|---|---|
| A mentor declined you | "Your request" | "Nitai Das did not accept" | "They cannot see your full cards. You can ask another mentor." | "Find a mentor" | board NewDeclined; "full" see D3 |
| A counsellor declined, you have none | "Your request" | "Govinda Das did not accept" | "They cannot see your full cards. You can ask another counsellor." | "Find a counsellor" | Proposed |
| A counsellor declined, you have one | "Your request" | "Govinda Das did not accept" | "Keshava Das is still your counsellor." | none | Proposed |
| Your mentor declined to become your counsellor | "Your request" | "Madhavi Devi Dasi did not accept" | "They are still your mentor." | none | Proposed |
| A devotee declined you | "Your request" | "Radhika Devi Dasi did not accept" | "You cannot see their full cards." | none | Proposed |
| Your guide ended the link | "A link has ended" | "Madhavi Devi Dasi ended the link" | "They can no longer see your full cards. You can still read the comments between you." | none | Proposed (P22) |
| Your devotee ended it, or changed counsellor | "A link has ended" | "Radhika Devi Dasi ended the link" | "You can no longer see their full cards or the comments between you." | none | Proposed (P22) |

The person who declined or ended sees no line (rule). After an account is deleted there is no line either (rule).

### 1.4 Search

| State | What shows | From |
|---|---|---|
| Just opened | Keyboard is open, field "Search people by name". Below: "Type at least 2 letters of the name." | field: board; hint Proposed |
| Loading | A thin line under the field. Old results stay until new ones come | Proposed |
| Results | Photo, name, role, temple or city, streak "63 days". No streak: nothing. Below the list: "The days show the mala streak." | board NewSameSearch |
| Hidden person | Lock in place of the photo, name, "Hidden profile" | board NewSameSearch |
| 20 results | "Only the first 20 people are shown. Type more of the name." | Proposed |
| Nobody | "Nobody found for “Govindha”" / "Check the spelling, or type only the first letters. The person must also have the app. Ask them which name they use there." | board NewNoResult |
| No internet | "No internet" / "You need internet to find people. Your own card still works, and it stays on this phone until it can be sent." Button "Try again" | board NewOffline |

Opened from "Change my counsellor", the same screen has one more line under the field: "Keshava Das stays until the new one accepts." (board Settings; place Proposed).

### 1.5 A person's page

Top: photo 160, name, role, temple or city, then the box "Mala streak" when there is one (board NewSameProfile). Leave out "Also shared": that is Phase 7.

**Which buttons.** They depend on their role and on what is already between you. The first button is filled, a second one has an outline. **When more than two requests are possible, one button "Send a request" stands there instead**, see below the table. Above every "Ask to be my ..." stands "You see what they can see before you send." (board NewSameProfile).

| They are | You | Buttons and line | From |
|---|---|---|---|
| Counsellor | have no counsellor | "Ask to be my counsellor", "Ask to be my mentor" | board NewSameProfile |
| Counsellor | have a counsellor | "Ask to be my mentor". Below: "You already have a counsellor. You can change that in Settings." The last word opens Settings | board Profile |
| Counsellor | came from "Change my counsellor" | "Ask to be my counsellor" only | Proposed |
| Mentor | came from Today or People | "Ask to be my mentor" | board Profile |
| Mentor | came from "Change my counsellor" | No button. "Madhavi Devi Dasi is a mentor. Only a counsellor can be your counsellor." | Proposed |
| Devotee | came from "Change my counsellor" | No button. "Radhika Devi Dasi is a devotee. Only a counsellor can be your counsellor." | Proposed |
| Devotee | are a devotee | No button. "Only a mentor or counsellor can guide you in the app." | Proposed |
| Devotee | are a mentor | "Ask to be their mentor" | Proposed |
| Devotee | are a counsellor | "Ask to be their counsellor", "Ask to be their mentor" | Proposed |
| Mentor or counsellor | are a mentor or counsellor too | Both directions are possible. Two requests: two buttons. More: "Send a request" | Rule "either side can ask"; button Proposed |
| Hidden | anyone | As if they were a counsellor, so it depends only on **you** and looks the same for every hidden person. See part 4 | Proposed |

**The button "Send a request"** (Proposed) opens the window "What do you want to ask Govinda Das?" with up to four rows and "Cancel":

| Row | Shows when |
|---|---|
| "To be my counsellor" | they are a counsellor or hidden, and you have no counsellor |
| "To be my mentor" | they are a mentor, a counsellor or hidden |
| "To let me be their counsellor" | you are a counsellor |
| "To let me be their mentor" | you are a mentor or counsellor |

Touching a row opens the normal window of 1.6 with the three points, so nothing is sent yet. There is no "Next" button. The words "You see what they can see before you send." stand above "Send a request" too. If you have a counsellor, the line "You already have a counsellor. You can change that in Settings." stays below the button.

**If something is already between you** (Proposed), the page shows this in place of the buttons above:

| State | Line | Button |
|---|---|---|
| You asked | "You asked them to be your mentor." | "Cancel request" |
| They asked | "Gopal Das wants to be your mentor." | "Answer" |
| Already your guide | opens the guide's page (1.7) | |
| Already your devotee | opens the devotee's page (1.9) | |

Other states: loading shows name and photo from the list at once. Not found (account deleted): "This person is not in the app any more." with "Back to People" (Proposed).

### 1.6 Asking and answering

**Window to ask a guide** (board NewAskWindow). Title "Ask Govinda Das to be your counsellor?" Then "If they accept, they can:" with three points: "See your full card for every day, also **all days before today**" / "See notes, links and times you hide from others" / "Write comments on your days". Then "You can end this any time in People." Buttons "Cancel", "Send request". For a mentor only the word changes.

**Window to offer to guide** (Proposed, same shape). Title "Ask to be the mentor of Radhika Devi Dasi?" Then "If they accept, you can:" with "See their full card for every day, also all days before today" / "See notes, links and times they hide from others" / "Write comments on their days". Then "Both of you can end this any time." Buttons "Cancel", "Send request".

While sending, the button cannot be touched twice and says "Sending" (Proposed). Afterwards People opens and the request stands under "Waiting for an answer" (board). That is the sign that it worked, so no extra message. The screen reader says "Request sent".

**Page "Request", from a guide** (board NewAccept). "Gopal Das wants to be your mentor", "If you accept, they can:" with the same three points, "Accept only a person you know. You can end this any time in People." Buttons "Accept as mentor" or "Accept as counsellor", and "Decline".

**Page "Request", from a devotee** (Proposed, same shape). "Radhika Devi Dasi wants you to be their mentor", "If you accept, you can:" with the points of the offer window, "Both of you can end this any time." Buttons "Accept as devotee", "Decline".

Additions to both pages (Proposed):
- Photo, role and temple or city of the asker, if visible.
- Hidden asker: "Their profile is hidden, so you see only the name. Ask them if this request is really from them."
- Below the buttons: "If you decline, they see that you did not accept."
- "Decline" works at once, without a second question. The page itself is the question.
- If you accept a counsellor while your own request to another counsellor waits: "Your request to Govinda Das to be your counsellor will be cancelled."

After "Accept as mentor" or "Accept as counsellor", People opens (board). After "Accept as devotee", My devotees opens, because an active devotee does not stand in People (Proposed).

### 1.7 A guide's page and ending

Page (board NewLink): photo, name, "Your mentor" or "Your counsellor", streak box if visible, "What your mentor can do" or "What your counsellor can do" with the three points, and "End this link" in red with an outline.

If your mentor has the role counsellor, "Ask to be my counsellor" stands above "End this link" when you have no counsellor, or when you came from "Change my counsellor" (Proposed). With a hidden profile the app does not know the role, so it shows the button in the same two cases. While that request waits, the line "You asked them to be your counsellor." and "Cancel request" stand there.

| Window | Title | Text | Buttons | From |
|---|---|---|---|---|
| You end with a guide | "End the link with Madhavi Devi Dasi?" | "From now on they cannot see your full cards, not even old days. They also cannot read the comments between you. You still can." / "What they have already read cannot be taken back." / "To link again, one of you sends a new request." | "Keep the link", "End the link" (red) | board NewEndWindow; "full" see D3 |
| You end with a devotee | "End the link with Radhika Devi Dasi?" | "From now on you cannot see their full cards, not even old days. You also cannot read the comments between you. They still can." / "They keep all their cards." / "To link again, one of you sends a new request." | the same | board NewEndGuide; "full" see D3 |

Add to both: "They see in People that you ended the link." (Proposed, because T22 shows it to them.)

### 1.8 My devotees

In Phase 5 the tab has a simple form. Each row of the list shows photo, name and "You are their mentor" or "You are their counsellor" (Proposed, in use). A row opens a short page with photo, name, that line, the streak and "End this link", with the window of 1.7. The streak stands on this page and not in the list. Until Phase 6 the list is in order of name, without the sentence about the order. The order of P23, the week with its day boxes, "Last card" and the comments come in Phase 6. Until then "None yet" shows only its title and the button, because there are no days to see yet. (Proposed)

| State | What shows | From |
|---|---|---|
| List | "My devotees", "40 people" ("1 person"), "New comments come first. Then the longest time without a card. Then by name.", colour key "Goal met", "Below goal", "Blank: not filled in", day letters, rows | board NewDevotees |
| Row | Photo, name, "New comment", streak, seven day boxes. No card in these seven days: "Last card 12 December" | board NewDevotees |
| Never a card | "No card yet". It counts as the longest time | Proposed |
| None yet | "No devotees yet" / "When you are linked with a devotee, you see their days here." Button "Find a devotee" opens the search | Proposed |
| First loading | Title and a turning circle, "Loading your devotees" | Proposed |
| No internet | "No internet" / "You need internet to see your devotees. Your own card still works, and it stays on this phone until it can be sent." "Try again". A list still in memory stays, with the note from 1.3 | Proposed |

Never write "missed", "late" or "behind". The date of the last card is enough.

### 1.9 A devotee's page

This full page is Phase 6.

Layout from board DevoteeDay with the menu from board NewEndGuide: name, three dots ("More", then "End this link"), the week with arrows, the table, the chosen day, the comments, the field.

- **Use the week table that is built** in `src/features/progress/week-table.tsx`, for one look and the 200% behaviour. It now reads the own cards from the phone and opens a day when touched. Here it needs the devotee's cards, and a touch **chooses** the day below the table (Proposed). In this table seva shows the number of tasks (Proposed).
- Chosen at first: the day with the newest unread reply. Otherwise the newest filled day of this week, otherwise today (Proposed).
- The day shows everything filled in, also notes, links and times (rule). It has no "Add", "Correct" or arrows, because a guide can only read.
- Day without a card: "Nothing is filled in for this day." No comment field, but the line "You can write a comment when this day is filled in." (Proposed, see D5).
- Week without a card: the empty table, and the same line.
- No internet: "No internet" / "You need internet to see the days of Radhika Devi Dasi." with "Try again".
- The link ended while the page was open: "This link has ended. You can no longer see these cards." with "Back to my devotees" (Proposed).

### 1.10 Comments

**The box** (board NewPastDay): right after the rounds, one box per guide, with photo, name, "Only you and Keshava Das can read this", then the comments with name or "You", the time, and "New". Times follow the 12 or 24 hours of the phone. If the comment was written on another date than today, the date stands before the time, "28 December, 8:20 pm" (Proposed). Order inside a box: oldest first. Boxes with something new first, then by name (Proposed).

| State | Devotee, on their own day | Guide, on the devotee's day |
|---|---|---|
| No comment | nothing shows, no empty box | the field "Comment on this day" and "Send" (board DevoteeDay) |
| Active link | "Reply to Keshava Das" opens the field "Write a reply" with "Send" in that box | the same field, under the conversation |
| Link ended | comments stay. "Only you can read this now. The link has ended." No reply button (Proposed) | the page is gone (rule) |
| Account of the guide deleted | the whole conversation is gone (rule) | |
| Comments cannot be loaded | the card shows as always. "Comments need internet." with "Try again" (Proposed) | the state of 1.9 |

- **Read:** a comment counts as read when its box was on the screen. "New" stays until you leave the page (Proposed).
- **Sending:** the words stay in the field until the server has them. Then the comment appears and the field is empty.
- **Leaving with unsent words:** window "Leave without sending?", buttons "Stay", "Leave". The same shape as "Leave without saving?" in `edit-page.tsx` (Proposed).
- **Too long:** "The comment can have up to 1000 letters. Now it has 1012." Above the button, like the other forms.
- **Empty:** "Send" does nothing but say "Write something first." (Proposed).
- **Delete (P14, to be used; no board shows it):** three dots at a comment, "More", then "Delete comment". You see them on every comment on your own card. A guide sees them only on their own words. Window "Delete this comment?" / "It disappears for both of you. This cannot be undone." Buttons "Keep it", "Delete comment" (Proposed). If the last comment of a guide is deleted, the devotee can no longer reply there (rule), so the reply button goes too.
- There is no editing (rule).

### 1.11 My role (Phase 5)

Opens from Settings, "My role", and from the page "Request" in 4.2. It is an edit page like "Your daily mala goal", with the three cards that are built in `role-cards.tsx`. The present role is chosen.

| Card | Text (in the app already) |
|---|---|
| Devotee | "Track your own sadhana and share it with a mentor or counsellor." |
| Mentor | "Track your own, and see the cards of devotees who accept you." |
| Counsellor | "Track your own, and guide devotees who choose you. Each devotee has one counsellor." |

When another card is chosen, a note below the cards says what changes (Proposed):

| New role | Note |
|---|---|
| Mentor | "You can be a mentor for others. Your devotees are in the tab Devotees." |
| Counsellor | "You can be a counsellor or a mentor for others. Your devotees are in the tab Devotees." |
| Devotee | "You can no longer guide others. The tab Devotees goes away." |

Below it always: "Your cards, your mentors and your counsellor stay as they are." Then, with a visible profile, "Anyone with an account can see your role." With a hidden one, "Your profile is hidden, so other people do not see your role." Button "Save role". No extra question, because the role can be changed back.

- **Refused** (`end_links_first`): "First end the links with your devotees, and cancel your own requests that need this role. Then you can change it." From counsellor to mentor only the counsellor links are in the way, so say: "First end the links where you are the counsellor, and cancel your own requests to be one. Then you can change it." (second text Proposed)
- **Waiting requests from others** do not stop the change (T24). One that no longer fits shows the state in 4.2.
- **No internet:** the message from part 2. The choice stays on the page and the role is not changed.
- **After saving:** back to where it was opened. Coming from "Request", that page now has its accept button. The tab Devotees appears or goes at once.

## 2. Messages when something goes wrong

They stand above the buttons of the open window or page. The window stays open and nothing typed is lost. All are **Proposed** unless marked.

| Server answer | Where | Words |
|---|---|---|
| no internet | any | "There is no internet. Connect your phone and try again." (in the app already) |
| no answer, unknown error | any | "This does not work right now, and it is not your fault. Please try again in a few minutes." (in the app already) |
| `helper_role_not_allowed` | asking a **visible** person who changed their role meanwhile | "Govinda Das cannot be your counsellor. Their role has changed. Nothing was sent." |
| `helper_role_not_allowed` | offering to guide, when your own role changed meanwhile | "Your role has changed, so you cannot be their mentor now. Nothing was sent." (Proposed) |
| `helper_role_not_allowed` | accepting (new, S1) | the page changes to the state in 4.2 |
| `counsellor_place_taken` | a counsellor offers to guide | "Radhika Devi Dasi already has a counsellor. Only they can change that. You can ask to be their mentor." |
| `counsellor_place_taken` | a devotee accepts | the page changes to the state in 4.1, case 4 |
| `duplicate key value` | sending twice, two phones, or both asked at the same moment | "There is already a request or a link between you two. Look in People." Then load People again |
| `link_not_pending`, `link_not_found` | answering or cancelling | "This request is no longer open." Then load People again |
| `link_not_found` | ending | "This link has already ended." Then load People again |
| comment refused by the row rules | sending a comment | "You can no longer write here. Nothing was sent." Then load again |
| `end_links_first` | changing the role | see 1.11 |

Two technical points, because they decide what the person sees. After a lost connection, load `my_links` before saying that a request failed: it may have arrived. For a comment, the app gives it its own `id` (migration of Phase 6) and uses the same one when sending again, so it cannot appear twice.

## 3. Touches for the main jobs

Counted on the design, from Today, without typing. The screens exist now, but the touches are still not measured on a phone.

| Job | Touches | Path |
|---|---|---|
| Find and ask a mentor, from the offer | **4** | Find them, person, Ask to be my mentor, Send request |
| Find and ask a mentor, from People | **5** | People, search field, person, Ask to be my mentor, Send request |
| Accept a request | **3** | People, Answer, Accept as mentor |
| Decline a request | **3** | People, Answer, Decline |
| Change counsellor | **5** | Settings, Change my counsellor, person, Ask to be my counsellor, Send request |
| Look at a devotee's week | **2** | Devotees, person (week before: 3) |
| Write a comment | **4** | Devotees, person, field, Send (another day: 5) |
| Reply, as devotee | **3** | New comment, Reply to Keshava Das, Send |
| Reply, as guide | **4** | Devotees, person, field, Send |
| End a link | **4** | People, person, End this link, End the link |
| Change my role | **4** | Settings, My role, card, Save role |
| Ask with "Send a request" | **1 more** | Send a request, row, Send request |

This needs the keyboard to open by itself in the search and after "Reply to". Otherwise each of these paths is one touch longer.

## 4. The two hard moments

### 4.1 A second counsellor

Decided: another counsellor can only be a mentor until the devotee changes this in Settings. Proposed as P3: the old one stays until the new one accepts, then both change in one step.

```
   A counsellor's page                      Settings, Change my counsellor
   ───────────────────                      ──────────────────────────────
   "Ask to be my mentor"                    search, person,
   "You already have a counsellor.          "Ask to be my counsellor"
    You can change that in Settings." ────►        │
                                                   ▼
                                    waiting: the old one is still counsellor
                                       │                          │
                                    accepts                    declines
                                       ▼                          ▼
                              swap in one step          "... did not accept"
                                                  "Keshava Das is still your counsellor."
```

The picture shows why there is one door only. If the normal page also had "Ask to be my counsellor", a person could change counsellor by accident while looking for a mentor. The old counsellor is never lost by asking, only by a yes.

1. **The window in this case** has one more paragraph after the three points (Proposed): "Keshava Das stays your counsellor until Govinda Das accepts. Then Keshava Das can no longer see your full cards or read the comments between you." The buttons stay "Cancel", "Send request".
2. **While waiting**, People shows "You asked them to be your counsellor" with "Cancel", and Keshava Das still stands under "My counsellor".
3. **After the yes**, "My counsellor" shows Govinda Das. The devotee gets no line, because it was their own choice. Keshava Das sees "Radhika Devi Dasi ended the link". Say it exactly like any other ending, never "chose another counsellor" (Proposed).
4. **A counsellor asks a devotee who already has one.** Normally the server refuses this when it is sent (part 2). If the devotee is hidden, the request waits instead (S1), and the page "Request" of the devotee has no accept button (Proposed). "You already have a counsellor, Keshava Das. If you want to change, decline this request. Then ask Govinda Das yourself in Settings, Change my counsellor." Button "Decline". Declining first is needed, because the server allows only one open request of the same kind between two people.
5. **Several counsellors asked at once** is allowed by the server. The first yes wins and the devotee's own other requests are cancelled. No extra words, the rows simply go (Proposed). An offer from another counsellor stays in the list with "Answer". It leads to the page of case 4, where only "Decline" is possible (Proposed).

### 4.2 A person who cannot accept because of their role

| Case | What the asker sees | What the asked person sees |
|---|---|---|
| Visible devotee | no "Ask" button, and the line in 1.5 | nothing |
| Visible mentor, as counsellor | only "Ask to be my mentor" | nothing |
| Role changed a moment ago | the message in part 2 | nothing |
| **Hidden person** | the same page, window and waiting row as for everyone | the request, see below |

**Hidden person, the asker's side.** The page shows the lock, the name, "Hidden profile" (board NewSameSearch), and this line (Proposed): "You see only the name. Ask the person if this is really them before you send." A devotee sees "Ask to be my counsellor" and "Ask to be my mentor", or only the second one if they have a counsellor. A mentor or counsellor can also offer to guide, so they usually see "Send a request" (1.5). It must **not** say "may not be able to accept", "is not a mentor" or "has not seen it". The request waits like any other, and "Cancel" always works.

**Hidden person, their side**, when the role does not fit (Proposed). The page "Request" shows who asks, and then: "You cannot accept this now, because your role is Devotee. To be a mentor, first change your role." Buttons "Change my role", which opens 1.11, and "Decline". For a mentor who is asked as counsellor: "... because your role is Mentor. To be a counsellor, first change your role." After the change the normal page shows.

**A mentor or counsellor who asks a hidden person** gets the same window and the same waiting row, whatever the role of the hidden person is and whether they have a counsellor or not. If the hidden person already has a counsellor, they see case 4 of 4.1.

## 5. Where the design and the server do not fit

### Server changes

| | Problem | What is done |
|---|---|---|
| **S1** | `request_link` told the asker at once that a hidden person has the wrong role, or already has a counsellor | Built (T24). The request is stored as waiting. `answer_link` checks the role and the counsellor place when it is accepted. Waiting requests from others no longer stop a role change |
| **S2** | The order and "Last card 12 December" need the last card day of every devotee. `streak_for` answers for one person, so 40 devotees mean 40 questions | Agreed: one function for the whole list with person, last card day and streak, in a new migration file in Phase 6 |

### Design

| | Problem | Smallest suggestion |
|---|---|---|
| **D1** | Board NewAsk shows "Ask to be my counsellor" to everyone. The decided rule sends a person who has a counsellor to Settings | Follow the rule and the older board Profile, as in 1.5 |
| **D2** | Either side can ask, but no board shows a guide asking a devotee, or a guide answering one | The mirrored words in 1.3, 1.5 and 1.6 |
| **D3** | "They cannot see your cards" is not fully true. With a visible profile, anyone still sees the ticked items of the last 7 days | Add one word: "your **full** cards" |
| **D4** | A second request of the same kind gives a raw database error | Hide the buttons while a request is open, and use the words in part 2 |
| **D5** | Board DevoteeDay always has the comment field, but the server needs a card for that day | The line in 1.9 |
| **D6** | There are two boards for a devotee's page | Table and comments from DevoteeDay, menu and sizes from NewEndGuide |
| **D7** | "Only you and Keshava Das can read this" becomes untrue when the link ends | "Only you can read this now. The link has ended." |
| **D8** | A counsellor's waiting offer stays when the devotee takes another counsellor | Leave it. Closing it would show that counsellor that a hidden person now has a counsellor. The devotee can decline it, and accepting it is refused while there is a counsellor |
| **D9** | A devotee cannot see the photo of their own guide if that guide is hidden | Leave it. It follows the decided rule, and letters are shown |
| **D10** | `counsellor_place_taken` tells a counsellor that a visible devotee has a counsellor | Accept it. Without this the counsellor cannot understand the "no". For a hidden person S1 closes it |

## 6. Chosen for building (Proposed, to be used)

1. S1 comes before the "Ask" buttons, and it is built on the server.
2. Both sides can ask, also a hidden person. That is why "Send a request" exists.
3. "My role" belongs to Phase 5, see 1.11.
4. D1 to D10 are used as suggested.

## 7. Check before it counts as done

- Every screen in light, dark, 360 wide and 200% text, with a name of 60 letters. The tab bar with five tabs too: it has not been checked at 200%.
- With two phones: a hidden devotee, a hidden mentor and a hidden counsellor are asked, and the asker's phone looks the same three times. Do it once with a devotee and once with a counsellor as the asker.
- With the screen reader: "New", the red dot, "Cancel the request to ...", and "Request sent" are spoken.
- Turn off the internet in each window before touching the last button.
- What only real people can show: whether "Ask to be my mentor" and "Ask to be their mentor" are understood without help.
