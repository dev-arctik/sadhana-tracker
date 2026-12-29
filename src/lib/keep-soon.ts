// src/lib/keep-soon.ts
// Saves something shortly after the last change, or at once when the app leaves the screen. Give back what it returns from a useEffect.
import { AppState } from 'react-native';

// Written shortly after the last letter instead of at each one, which would make typing slow on an old phone.
const PAUSE = 400;

export function keepSoon(save: () => void): () => void {
  const keep = () => {
    try {
      save();
    } catch (error) {
      // A full phone must not stop the person from typing. The button at the end shows its own message.
      console.error(error);
    }
  };
  const timer = setTimeout(keep, PAUSE);
  // Android may close the app at any moment once it is in the background, so it does not wait there.
  const listener = AppState.addEventListener('change', (state) => {
    if (state !== 'active') keep();
  });
  return () => {
    clearTimeout(timer);
    listener.remove();
  };
}
