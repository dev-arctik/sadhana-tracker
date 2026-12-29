// src/features/card/types.ts
// The shape of one day's card. Everywhere, null means "not filled in" and 0 means "did none" (P17).
export type Reading = { minutes: number; book: string | null };
export type Hearing = { minutes: number; notes: string | null; link: string | null };
export type Seva = { description: string; minutes: number | null };

export type CardValues = {
  rounds: number | null;
  wakeTime: string | null;
  sleepTime: string | null;
  phoneWasteMinutes: number | null;
  reading: Reading[];
  hearing: Hearing[];
  seva: Seva[];
};

export type Card = CardValues & { date: string; malaGoal: number };

// While a person is still filling in an entry, the time may be missing.
export type Draft<Entry> = Omit<Entry, 'minutes'> & { minutes: number | null };
