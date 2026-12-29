// src/lib/tidy.ts
// Tidies what a person typed, and tells how much of it can be seen. The server does the same with private.one_line and private.visible, so both sides always agree.
import { letters } from './letters';

// Signs that nobody can see, or that turn the direction of the text around.
const INVISIBLE = /[\u0001-\u0008\u000e-\u001f\u007f-\u0084\u0086-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0e\ufeff\uffa0]/g;
// These stay in the text, because Indian scripts and emoji need them, but alone they show nothing.
const JOINERS = /[\u200c\u200d\ufe0f]/g;

// One line without extra spaces and invisible signs.
export const tidy = (text: string) => text.replace(INVISIBLE, '').replace(/[\s\u0085]+/g, ' ').trim();

export const visibleLetters = (text: string) => letters(tidy(text).replace(JOINERS, ''));
