// dev/stand-in-auth.ts
// Plays the sign-in part of Supabase for tests and for a development build. It is not part of the app and nothing in src may use it outside a test.
// It keeps the rules that matter: a code works once, for five minutes, and only with the secret of the phone that started.
import { createHash, randomUUID } from 'node:crypto';

const MINUTE = 60 * 1000;
const ACCESS = 'access-';

type Request = { method: string; path: string; query: URLSearchParams; body: Record<string, string>; token: string | null };
export type Answer = { status: number; body?: unknown; redirect?: string };

const refuse = (code: string, message: string, status = 400): Answer => ({ status, body: { code: status, error_code: code, msg: message } });

export function createStandInAuth(now: () => number = Date.now, sessionLength = 3600) {
  const codes = new Map<string, { challenge: string; user: string; made: number }>();
  // Each phone has its own session, so signing out on one leaves the others alone.
  type Session = { user: string; id: string; until: number };
  const refreshTokens = new Map<string, Session>();
  const accessTokens = new Map<string, Session>();
  // People whose account was deleted. Their short-lived token still works for a while, as on the real server.
  const gone = new Set<string>();

  function end(belongs: (session: Session) => boolean) {
    for (const tokens of [refreshTokens, accessTokens]) for (const [token, session] of tokens) if (belongs(session)) tokens.delete(token);
  }

  function session(user: string, id: string = randomUUID()): Answer {
    const access_token = `${ACCESS}${randomUUID()}`;
    const refresh_token = randomUUID();
    const expires_at = Math.floor(now() / 1000) + sessionLength;
    const known = { user, id, until: expires_at * 1000 };
    accessTokens.set(access_token, known);
    refreshTokens.set(refresh_token, known);
    return { status: 200, body: { access_token, refresh_token, token_type: 'bearer', expires_in: sessionLength, expires_at, user: { id: user, aud: 'authenticated', email: `${user.slice(0, 8)}@example.com`, app_metadata: {}, user_metadata: {}, created_at: '2026-12-29T00:00:00Z' } } };
  }

  return {
    // Google's page: the person agrees, and the browser goes back to the app with a code.
    agree(query: URLSearchParams, user: string): string {
      if (query.get('code_challenge_method')?.toLowerCase() !== 's256') throw new Error('The app did not protect its sign-in.');
      const code = randomUUID();
      codes.set(code, { challenge: query.get('code_challenge')!, user, made: now() });
      return `${query.get('redirect_to')}?code=${code}`;
    },

    // Signed in without Google's page, for tests that are about something else.
    signIn: (user: string) => session(user),

    // Null for a request without a session, or with one that has run out.
    whoIs(token: string | null): string | null {
      const known = accessTokens.get(token ?? '');
      return known && known.until > now() ? known.user : null;
    },

    // The app sends its public key when nobody is signed in. Anything else in its place is a session, and the real server refuses one that it does not take.
    isRefused(token: string | null): boolean {
      return token?.startsWith(ACCESS) === true && this.whoIs(token) === null;
    },

    // Makes every session of this person worthless, as when their account is removed.
    revoke: (user: string) => end((session) => session.user === user),

    remove: (user: string) => void gone.add(user),

    // Null when the address is not about signing in.
    handle({ method, path, query, body, token }: Request): Answer | null {
      if (path === '/auth/v1/health') return { status: 200, body: { name: 'stand-in' } };
      if (path === '/auth/v1/user') {
        const user = this.whoIs(token);
        if (!user) return refuse('bad_jwt', 'invalid JWT', 403);
        return gone.has(user) ? refuse('user_not_found', 'User from sub claim in JWT does not exist', 403) : { status: 200, body: { id: user, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-12-29T00:00:00Z' } };
      }
      if (path === '/auth/v1/logout') {
        const known = accessTokens.get(token ?? '');
        const isLocal = query.get('scope') === 'local';
        if (known) end(({ user, id }) => user === known.user && (!isLocal || id === known.id));
        return { status: 204 };
      }
      if (path !== '/auth/v1/token' || method !== 'POST') return null;
      if (query.get('grant_type') === 'pkce') {
        const known = codes.get(body.auth_code);
        codes.delete(body.auth_code);
        if (!known) return refuse('flow_state_not_found', 'invalid flow state, no valid flow state found', 404);
        if (now() - known.made > 5 * MINUTE) return refuse('flow_state_expired', 'invalid flow state, flow state has expired', 403);
        if (createHash('sha256').update(body.code_verifier).digest('base64url') !== known.challenge) return refuse('bad_code_verifier', 'code challenge does not match previously saved code verifier');
        return session(known.user);
      }
      const known = refreshTokens.get(body.refresh_token);
      refreshTokens.delete(body.refresh_token);
      return known ? session(known.user, known.id) : refuse('refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
    },
  };
}
