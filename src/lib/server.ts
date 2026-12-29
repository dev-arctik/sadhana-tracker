// src/lib/server.ts
// The connection to Supabase, or null when the app was built without its two settings. Then the app works on the phone alone, without sign-in.
// The session is kept in the phone's secure storage and nowhere else.
import './sign-in-crypto';

import * as SecureStore from 'expo-secure-store';

import { connect, type SessionStorage } from './connect';

// Android can lose the key that this storage is locked with, for example after a repair. Then the person signs in again instead of being stuck.
function orForget(key: string, read: () => string | null): string | null {
  try {
    return read();
  } catch (error) {
    console.error(error);
    SecureStore.deleteItemAsync(key).catch(console.error);
    return null;
  }
}

const secureStorage: SessionStorage = {
  getItem: (key: string) => orForget(key, () => SecureStore.getItem(key)),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

// Long enough to send a photo over a slow connection. Without a limit a person could look at a waiting screen for minutes.
const PATIENCE = 30000;

const fetchWithLimit: typeof fetch = async (input, init) => {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE);
  try {
    return await fetch(input, { ...init, signal: stop.signal });
  } finally {
    clearTimeout(timer);
  }
};

// Expo writes these values into the app while building it, and only when they are written out in full like this.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Only a development build may talk to a server without encryption, such as the stand-in on the developer's own computer.
const isAllowed = (address: string) => address.startsWith('https://') || __DEV__;

export const server = url && key && isAllowed(url) ? connect({ url, key, storage: secureStorage, fetch: fetchWithLimit }) : null;
