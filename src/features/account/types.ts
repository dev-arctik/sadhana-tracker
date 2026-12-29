// src/features/account/types.ts
// The shape of a person's account, the same names as in the server's table "profiles".
export type Role = 'devotee' | 'mentor' | 'counsellor';

export type Profile = { name: string; templeOrCity: string | null; role: Role };

// A goal and the day it starts on.
export type Goal = { startsOn: string; goal: number };

// What a person fills in at the start. It is kept on the phone until the account is made, so closing the app loses nothing.
export type StartAnswers = {
  step: 1 | 2 | 3;
  name: string;
  templeOrCity: string;
  // A small JPEG in base64.
  photo: string | null;
  role: Role;
  goal: number;
};
