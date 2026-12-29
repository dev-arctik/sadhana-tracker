// src/lib/use-24-hour.ts
// Tells a screen whether the phone writes times as 21:45 or as 9:45 pm.
import { getCalendars } from 'expo-localization';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

const read = () => getCalendars()[0].uses24hourClock ?? false;

let is24 = read();

// Android does not tell the app when this setting changes. It can only be changed outside the app, so it is read again when the person comes back.
function subscribe(listener: () => void) {
  const subscription = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    is24 = read();
    listener();
  });
  return () => subscription.remove();
}

export const useIs24Hour = () => useSyncExternalStore(subscribe, () => is24);
