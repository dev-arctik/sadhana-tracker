// src/lib/screens.ts
// The screens that show a person's own cards, or other people. They exist only while somebody's cards are open, so no link can lead there when nobody is signed in.
// A test compares this list with the files, because a screen that is missing here would not be protected.
export const CARD_SCREENS = ['(tabs)', 'goal', 'day/[date]/index', 'day/[date]/hearing', 'day/[date]/phone-waste', 'day/[date]/reading', 'day/[date]/seva', 'day/[date]/times', 'search', 'person/[id]', 'request/[id]', 'guide/[id]', 'devotee/[id]', 'role', 'sharing', 'shared/[id]', 'reminder', 'profile', 'delete-account'];
