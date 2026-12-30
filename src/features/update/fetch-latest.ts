// src/features/update/fetch-latest.ts
// Asks for latest.json at the address that was built into the app. Null without such an address, and then the app never speaks of versions.

// Expo writes this value into the app while building it, and only when it is written out in full like this.
const address = process.env.EXPO_PUBLIC_UPDATE_URL;

const PATIENCE = 15000;

async function ask(url: string): Promise<unknown> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE);
  try {
    // Without this the phone could answer with the file that it kept from the last time.
    const answer = await fetch(url, { signal: stop.signal, cache: 'no-store' });
    if (!answer.ok) throw new Error(`latest.json: ${answer.status}`);
    return await answer.json();
  } finally {
    clearTimeout(timer);
  }
}

// Only a development build may ask without encryption, such as at the developer's own computer.
export const fetchLatest = address && (address.startsWith('https://') || __DEV__) ? () => ask(address) : null;
