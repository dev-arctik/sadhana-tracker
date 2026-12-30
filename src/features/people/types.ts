// src/features/people/types.ts
// Links between two people, and what the app knows about somebody else. All of it stays in memory and is never written to the phone.
import type { Role } from '@/features/account/types';
import type { Shared } from '@/features/sharing/types';

export type LinkKind = 'mentor' | 'counsellor';

export type Link = {
  id: string;
  // Which side of the link I am on. The other side is the mentor or counsellor, the "guide".
  iAmDevotee: boolean;
  person: { id: string; name: string; templeOrCity: string | null };
  kind: LinkKind;
  // declined and ended only come when the other person did it, and only for 30 days.
  status: 'pending' | 'active' | 'declined' | 'ended';
  iAsked: boolean;
  createdAt: string;
  closedAt: string | null;
};

// shared is missing for somebody who was only found in the search, and null when they show no days.
// role is null when the profile is hidden from me. Then nothing but the name is known, and nothing may hint at the rest.
export type Person = { id: string; name: string; role: Role | null; templeOrCity: string | null; streak: number | null; shared?: Shared | null };

// A request that I could send.
export type Ask = { kind: LinkKind; iAmDevotee: boolean };
