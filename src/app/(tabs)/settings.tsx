// src/app/(tabs)/settings.tsx
// Settings tab: the daily goal and the reminder, what others see, the account, the version, and at the end the two ways to leave.
import { nativeApplicationVersion } from 'expo-application';
import { useState } from 'react';

import { people } from '@/features/account/account';
import { AccountRows, LeavingRows } from '@/features/account/account-rows';
import { sayRoundCount } from '@/features/card/summary';
import { useGoal } from '@/features/card/use-card';
import { usePeople, useSortedLinks } from '@/features/people/use-people';
import { useReminder } from '@/features/reminder/use-reminder';
import { sayReminderRow } from '@/features/reminder/words';
import { saySharingShort } from '@/features/sharing/words';
import { UpdateWindow } from '@/features/update/update-window';
import { sayVersionRow } from '@/features/update/updates';
import { useUpdates } from '@/features/update/use-updates';
import { useIs24Hour } from '@/lib/use-24-hour';
import { useToday } from '@/lib/use-today';
import { ListRow } from '@/ui/list-row';
import { RowGroup } from '@/ui/row-group';
import { Screen } from '@/ui/screen';
import { openScreen } from '@/ui/tap-guard';

export default function SettingsScreen() {
  const goal = useGoal(useToday());
  const is24 = useIs24Hour();
  const { counsellor, waiting } = useSortedLinks();
  const { me } = usePeople();
  const reminder = useReminder();
  const version = useUpdates();
  const [updating, setUpdating] = useState(false);
  const wish = waiting.find(({ iAmDevotee, kind }) => iAmDevotee && kind === 'counsellor');

  return (
    <Screen title="Settings" fullWidth>
      <RowGroup first title="My sadhana">
        <ListRow title="Daily mala goal" text={sayRoundCount(goal)} onPress={() => openScreen('/goal')} />
        {reminder && <ListRow title="Evening reminder" text={sayReminderRow(reminder, is24)} onPress={() => openScreen('/reminder')} />}
      </RowGroup>
      {people && (
        <RowGroup title="Sharing">
          <ListRow title="What others see" text={me ? saySharingShort(me.sharing) : undefined} onPress={() => openScreen('/sharing')} />
          {counsellor && <ListRow title="Change my counsellor" text={wish ? `You asked ${wish.person.name}` : `${counsellor.person.name} stays until the new one accepts`} onPress={() => openScreen('/search?change=1')} />}
        </RowGroup>
      )}
      <AccountRows />
      <RowGroup title="App">
        <ListRow title={`Version ${nativeApplicationVersion}`} text={sayVersionRow(version)} onPress={version.verdict === 'none' ? undefined : () => setUpdating(true)} />
      </RowGroup>
      <LeavingRows />
      {updating && <UpdateWindow onClose={() => setUpdating(false)} />}
    </Screen>
  );
}
