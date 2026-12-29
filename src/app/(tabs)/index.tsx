// src/app/(tabs)/index.tsx
// Today tab: will hold the daily sadhana card (phase 2 of the build plan).
import { ComingSoon } from '@/ui/coming-soon';
import { Screen } from '@/ui/screen';

export default function TodayScreen() {
  return (
    <Screen title="Today">
      <ComingSoon icon="white-balance-sunny" title="Your daily card goes here" text="Rounds, reading, hearing, seva, sleep and phone time, all in one place." />
    </Screen>
  );
}
