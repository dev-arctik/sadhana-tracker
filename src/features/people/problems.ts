// src/features/people/problems.ts
// Turns every failure of a question about other people into a reason that the screens have words for.

// offline: no answer. down: the server has a problem of its own. notAllowed: the row rules say no. The others are refusals of the server's functions.
export type Reason = 'offline' | 'down' | 'roleNotAllowed' | 'counsellorPlaceTaken' | 'alreadyThere' | 'notOpen' | 'endLinksFirst' | 'notAllowed';

// What can go wrong when something is only read.
export type Trouble = Extract<Reason, 'offline' | 'down'>;

export class PeopleProblem extends Error {
  constructor(readonly reason: Reason) {
    super(reason);
  }
}

const REFUSALS: Record<string, Reason> = {
  helper_role_not_allowed: 'roleNotAllowed',
  counsellor_place_taken: 'counsellorPlaceTaken',
  link_not_pending: 'notOpen',
  link_not_found: 'notOpen',
  end_links_first: 'endLinksFirst',
};

// Postgres's own codes: the same thing exists already, and a row rule or a missing card refuses the new row.
const CODES: Record<string, Reason> = { '23505': 'alreadyThere', '42501': 'notAllowed', '23503': 'notAllowed' };

type Result<Answer> = { status: number; data: Answer; error: { code?: string; message: string } | null };

function sort({ status, error }: Pick<Result<unknown>, 'status' | 'error'>): PeopleProblem {
  // Supabase answers a lost connection with status 0.
  if (status === 0) return new PeopleProblem('offline');
  const reason = REFUSALS[error?.message ?? ''] ?? CODES[error?.code ?? ''];
  if (reason) return new PeopleProblem(reason);
  console.error(error);
  return new PeopleProblem('down');
}

// The answer of the server, or its problem as an error.
export function answerOf<Answer>(result: Result<Answer>): NonNullable<Answer> {
  if (result.error) throw sort(result);
  return result.data as NonNullable<Answer>;
}

export function reasonOf(error: unknown): Reason {
  if (error instanceof PeopleProblem) return error.reason;
  console.error(error);
  return 'down';
}

export const troubleOf = (error: unknown): Trouble => (reasonOf(error) === 'offline' ? 'offline' : 'down');
