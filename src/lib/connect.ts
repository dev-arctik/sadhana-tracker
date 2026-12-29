// src/lib/connect.ts
// Makes the Supabase client with the settings this app needs. The tests use it too, so they check the same settings as the phone has.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type SessionStorage = { getItem: (key: string) => string | null; setItem: (key: string, value: string) => Promise<void>; removeItem: (key: string) => Promise<void> };

export type Server = { client: SupabaseClient; url: string; key: string; storage: SessionStorage; storageKey: string; fetch: typeof fetch };

const STORAGE_KEY = 'session';

export function connect({ url, key, storage, fetch }: Pick<Server, 'url' | 'key' | 'storage' | 'fetch'>): Server {
  // The library renews a session by the phone's clock. When that is behind, it goes on sending a session that has run out, and the server refuses every request.
  // So a refused request renews the session and is sent once more. The server has done nothing with it yet, so it cannot count twice.
  const fetchAgain: typeof fetch = async (input, init) => {
    const answer = await fetch(input, init);
    if (answer.status !== 401 || !String(input).startsWith(`${url}/rest/`)) return answer;
    const headers = new Headers(init?.headers);
    const { data: now } = await client.auth.getSession();
    // Somebody else may have signed in by now. This request must never go out in their name.
    if (!now.session || headers.get('Authorization') !== `Bearer ${now.session.access_token}`) return answer;
    const { data: next } = await client.auth.refreshSession();
    if (next.session?.user.id !== now.session.user.id) return answer;
    headers.set('Authorization', `Bearer ${next.session.access_token}`);
    return fetch(input, { ...init, headers });
  };

  const client: SupabaseClient = createClient(url, key, {
    auth: { flowType: 'pkce', storage, storageKey: STORAGE_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    global: { fetch: fetchAgain },
    // The library would try again by itself for several seconds. The person sees a message and a button instead.
    db: { retry: false },
  });
  return { client, url, key, storage, storageKey: STORAGE_KEY, fetch };
}
