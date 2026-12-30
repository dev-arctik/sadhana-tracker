// src/features/devotees/use-devotees.ts
// What the screens read about my devotees. Without a server there are none.
import { useSyncExternalStore } from 'react';

import { others } from '@/features/account/account';

import { NO_DEVOTEES } from './devotees-store';

const never = () => () => {};

export const useDevotees = () => useSyncExternalStore(others?.devotees.subscribe ?? never, others?.devotees.getState ?? (() => NO_DEVOTEES));
