// src/app/+native-intent.tsx
// Looks at every address the app is opened with before a screen is chosen. The one that ends a sign-in is not a screen, the account takes care of it.
import { readReturn } from '@/features/account/account-server';

export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  if (!readReturn(path)) return path;
  // An empty path means: stay on the open screen, so nothing that is being typed is lost.
  return initial ? '/' : '';
}
