// src/features/update/update-window.tsx
// The window that says a new version is ready. On Today it comes by itself once for each version, and in Settings its row opens it.
import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native-paper';

import { updates } from '@/features/card/stores';
import { ProblemText } from '@/features/people/problem-text';
import { AppWindow } from '@/ui/app-window';
import { useHasLayer } from '@/ui/overlay';

import { useDownload, useUpdates } from './use-updates';

export function UpdateWindow({ onClose }: { onClose: () => void }) {
  const { latest } = useUpdates();
  const { problem, download } = useDownload();

  if (!latest) return null;

  return (
    <AppWindow
      title={`Version ${latest.versionName} is ready`}
      onClose={onClose}
      actions={[
        { label: 'Later', onPress: onClose },
        { label: 'Get update', onPress: () => void download().then((opened) => opened && onClose()) },
      ]}>
      {latest.notes !== '' && <Text variant="bodyLarge">{latest.notes}</Text>}
      <Text variant="bodyLarge">Your browser downloads the file. Open it there and touch Install.</Text>
      <Text variant="bodyLarge">Android will ask you to confirm the install. Your entries stay safe.</Text>
      <ProblemText text={problem} />
    </AppWindow>
  );
}

// Never over a form, which covers Today, and never over another window.
export function UpdateOnToday() {
  const { latest, verdict, seen } = useUpdates();
  const isFocused = useIsFocused();
  const hasLayer = useHasLayer();
  const isDue = verdict === 'new' && latest!.versionCode > seen;
  const [open, setOpen] = useState(false);
  if (isDue && isFocused && !hasLayer && !open) setOpen(true);

  if (!open) return null;
  return (
    <UpdateWindow
      onClose={() => {
        updates.closeWindow();
        setOpen(false);
      }}
    />
  );
}
