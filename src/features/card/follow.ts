// src/features/card/follow.ts
// Keeps an open form and its card together when sync changes the card behind it.
// Without this a form that opened empty would remove, at Save, what another phone filled in meanwhile.

// startedFrom is the content of the card that the form was filled with, as text.
export type Form<Value> = { value: Value; startedFrom: string };

// What the form should be now. start is the value for the card as it is at this moment, and contentOf gives the part of a value that would be saved.
// changed: the person has changed something that is not saved. replaces: saving it would also replace what came from another phone.
export function follow<Value>(form: Form<Value>, start: Value, contentOf: (value: Value) => string): { form: Form<Value>; changed: boolean; replaces: boolean } {
  const [mine, stored] = [contentOf(form.value), contentOf(start)];
  if (mine !== stored && mine !== form.startedFrom) return { form, changed: true, replaces: form.startedFrom !== stored };
  if (form.startedFrom === stored) return { form, changed: false, replaces: false };
  // Nothing of the person can get lost: the form was not touched, or it already says the same as the card.
  return { form: { value: mine === stored ? form.value : start, startedFrom: stored }, changed: false, replaces: false };
}
