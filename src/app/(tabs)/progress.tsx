// src/app/(tabs)/progress.tsx
// Progress tab: will show the mala streak and the week and month views (phase 3 of the build plan).
import { ComingSoon } from '@/ui/coming-soon';
import { Screen } from '@/ui/screen';

export default function ProgressScreen() {
  return (
    <Screen title="Progress">
      <ComingSoon icon="chart-bar" title="Your streak goes here" text="See how your week and month are going once you start filling your card." />
    </Screen>
  );
}
