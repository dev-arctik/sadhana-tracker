// src/lib/connect.ts
// Makes the Supabase client with the settings this app needs. The tests use it too, so they check the same settings as the phone has.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type SessionStorage = { getItem: (key: string) => string | null; setItem: (key: string, value: string) => Promise<void>; removeItem: (key: string) => Promise<void> };

export type Server = { client: SupabaseClient; url: string; key: string; storage: SessionStorage; storageKey: string; fetch: typeof fetch };

const STORAGE_KEY = 'session';

export function connect({ url, key, storage, fetch }: Pick<Server, 'url' | 'key' | 'storage' | 'fetch'>): Server {
  const client = createClient(url, key, {
    auth: { flowType: 'pkce', storage, storageKey: STORAGE_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    global: { fetch },
    // The library would try again by itself for several seconds. The person sees a message and a button instead.
    db: { retry: false },
  });
  return { client, url, key, storage, storageKey: STORAGE_KEY, fetch };
}
