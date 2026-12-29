// src/app/(tabs)/people.tsx
// People tab: will show mentors, counsellor, requests and search (phases 5 and 7 of the build plan).
import { ComingSoon } from '@/ui/coming-soon';
import { Screen } from '@/ui/screen';

export default function PeopleScreen() {
  return (
    <Screen title="People">
      <ComingSoon icon="account-group" title="Your guides go here" text="Find your mentors and counsellor, and share your sadhana with them." />
    </Screen>
  );
}
