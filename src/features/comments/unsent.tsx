// src/features/comments/unsent.tsx
// Asks before words that were written but not sent are lost, when the page closes or another day is chosen on it.
import { usePreventRemove } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { Text } from 'react-native-paper';

import { AppWindow } from '@/ui/app-window';

// A field calls it while it holds unsent words, and calls what it gets back when that is over.
export type HoldPage = () => () => void;

export function useUnsent(): { hold: HoldPage; guard: (go: () => void) => void; question: ReactNode } {
  const [fields, setFields] = useState(0);
  const [leave, setLeave] = useState<{ go: () => void; closes: boolean } | null>(null);

  const [isLeaving, setIsLeaving] = useState(false);
  const allowLeaving = usePreventRemove(fields > 0 && !isLeaving, ({ repeat }) => setLeave({ go: repeat, closes: true }));

  const hold = useCallback(() => {
    setFields((count) => count + 1);
    return () => setFields((count) => count - 1);
  }, []);

  const question = leave && (
    <AppWindow
      title="Leave without sending?"
      onClose={() => setLeave(null)}
      actions={[
        { label: 'Stay', onPress: () => setLeave(null) },
        {
          label: 'Leave',
          onPress() {
            setLeave(null);
            // Only for the page itself. Another day on the same page can have unsent words again.
            if (leave.closes) {
              setIsLeaving(true);
              allowLeaving();
            }
            leave.go();
          },
        },
      ]}>
      <Text variant="bodyLarge">What you wrote here will be lost.</Text>
    </AppWindow>
  );

  return { hold, guard: (go) => (fields > 0 ? setLeave({ go, closes: false }) : go()), question };
}
