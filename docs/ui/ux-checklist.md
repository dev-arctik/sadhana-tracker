<!-- docs/ui/ux-checklist.md
The checklist used to review every phase that has screens, before it counts as done.
It is linked from the build plan (docs/planning/android-mvp.md).
-->

# UX checklist, used for every phase

**Last modified:** 2026-12-29

This comes from the UI/UX review of 2026-12-29 (UI and UX mean the look of the screens and how easy they are to use). The tap counts are measurements to compare with, not product rules.

From the first review, plus the size check that followed it. S = standard (a published rule), J = the reviewer's judgement.

## Every screen
- Touch: 48dp targets, 8dp apart (S: Android accessibility).
- Contrast: text 4.5:1, needed shapes 3:1, never colour alone (S: WCAG 1.4.1, 1.4.3, 1.4.11). Light and dark.
- Large text: nothing lost at 200% on a 360-wide phone (S: WCAG 1.4.4).
- Screen reader: clear names, right order, changes spoken, page behind a window hidden (S: WCAG 4.1.2, 2.4.3, 4.1.3).
- Forms: say what is needed. An error says in words what is wrong and how to fix it, and every wrong field is marked with colour and an icon (S: WCAG 3.3.1 to 3.3.3, 1.4.1). On a page the message stands above the button and the screen reader also says it at the field; in a window it stands under the field (J).
- Buttons: name the result, no "OK" (S: M3 dialogs).
- Leaving: Back works and edits are kept (S: Android core quality).
- Empty screens: say what goes here and give a button (S: NN/g).
- No internet: say what still works, and offer "Try again".

## Sizes (Material 3)
- Side margin 16. Corners 0, 4, 8, 12, 16, 20, 28, 32, 48 or full. Never 24.
- Spacing in steps of 8, small steps of 4.
- Text: 57, 45, 36, 32, 28, 24, 22, 16, 14, 12, 11. Not 13, 15, 18 or 30.
- Windows: corner 28, padding 24, title to text 16, text to buttons 24, buttons 8 apart.
- Cards: padding 16. Buttons: fully round, side padding 24, touch 48.

## Hierarchy
- The most important thing is the biggest and comes first. One filled button per screen.
- Every big number has a heading that says what it asks.
- Things that belong together 8 to 16 apart, separate groups 24 or more.

## Words and feelings
- Gold means "goal met" and nothing else.
- Never announce a broken streak, never blame. No streak: show nothing.
- Say who sees what at the moment of choosing.
- One question before anything that cannot be undone, and it says what stops.

## Each review
- Count taps for the main jobs and compare: rounds 2, whole day about 24, lecture 5, no seva 3, wake and sleep about 7, yesterday 3 plus 1 per round.
- Look at: light, dark, 200% text, 360x640, the accessibility tree.
- Mark each finding as standard, measured or judgement. Say what was not checked.
