// dev/stand-in-auth.ts
// Plays the sign-in part of Supabase for tests and for a development build. It is not part of the app and nothing in src may use it outside a test.
// It keeps the rules that matter: a code works once, for five minutes, and only with the secret of the phone that started.
import { createHash, randomUUID } from 'node:crypto';

const MINUTE = 60 * 1000;

type Request = { method: string; path: string; query: URLSearchParams; body: Record<string, string>; token: string | null };
export type Answer = { status: number; body?: unknown; redirect?: string };

const refuse = (code: string, message: string, status = 400): Answer => ({ status, body: { code: status, error_code: code, msg: message } });

export function createStandInAuth(now: () => number = Date.now, sessionLength = 3600) {
  const codes = new Map<string, { challenge: string; user: string; made: number }>();
  const refreshTokens = new Map<string, string>();
  const accessTokens = new Map<string, string>();

  function session(user: string): Answer {
    const access_token = `access-${randomUUID()}`;
    const refresh_token = randomUUID();
    accessTokens.set(access_token, user);
    refreshTokens.set(refresh_token, user);
    const expires_at = Math.floor(now() / 1000) + sessionLength;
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
    signIn: session,

    whoIs: (token: string | null) => (token && accessTokens.get(token)) || null,

    // Makes every session of this person worthless, as when their account is removed.
    revoke(user: string) {
      for (const tokens of [refreshTokens, accessTokens]) for (const [token, owner] of tokens) if (owner === user) tokens.delete(token);
    },

    // Null when the address is not about signing in.
    handle({ method, path, query, body, token }: Request): Answer | null {
      if (path === '/auth/v1/health') return { status: 200, body: { name: 'stand-in' } };
      if (path === '/auth/v1/logout') {
        const user = accessTokens.get(token ?? '');
        if (user) this.revoke(user);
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
      const user = refreshTokens.get(body.refresh_token);
      refreshTokens.delete(body.refresh_token);
      return user ? session(user) : refuse('refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
    },
  };
}
