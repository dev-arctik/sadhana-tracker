// src/features/update/use-updates.ts
// What the screens read about new versions, and the way to the download.
import { openURL } from 'expo-linking';
import { useState, useSyncExternalStore } from 'react';

import { MESSAGES } from '@/features/account/account-server';
import { updates } from '@/features/card/stores';

export const useUpdates = () => useSyncExternalStore(updates.subscribe, updates.getState);

// The phone's browser downloads the file. Returns the problem when there is no browser.
export function useDownload() {
  const { latest } = useUpdates();
  const [problem, setProblem] = useState<string | null>(null);

  async function download(): Promise<boolean> {
    setProblem(null);
    try {
      await openURL(latest!.apkUrl);
      return true;
    } catch (error) {
      console.error(error);
      setProblem(MESSAGES.noBrowser);
      return false;
    }
  }

  return { problem, download };
}
