// src/app/sharing.tsx
// "What others see": whether the profile is shown at all, and which parts of the last 7 days. Every touch is saved at once.
// The page never shows something that the server has not said: without a fresh answer there are no boxes at all.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { people } from '@/features/account/account';
import { ITEM_NAMES } from '@/features/card/items';
import { TroubleState } from '@/features/people/link-page';
import { ProblemText } from '@/features/people/problem-text';
import { useAction } from '@/features/people/use-action';
import { usePeople } from '@/features/people/use-people';
import type { SharingChange } from '@/features/sharing/server-names';
import { BOXES, sayNotChanged, saySharing } from '@/features/sharing/words';
import { needsServer } from '@/features/update/must-update';
import { CheckRow } from '@/ui/choice-list';
import { Loading } from '@/ui/loading';
import { Page } from '@/ui/page';
import { SwitchRow } from '@/ui/switch-row';
import { ListRow } from '@/ui/list-row';
import { SIDE, space } from '@/ui/theme';

const TITLE = 'What others see';

function SharingScreen() {
  const { colors } = useTheme();
  const { me, trouble, busy: loading } = usePeople();
  const [isFresh, setFresh] = useState(false);
  const { busy, reason, run } = useAction();
  // What was touched and is on its way. It shows its new state already, but the sentence waits for the server.
  const [touched, setTouched] = useState<SharingChange | null>(null);

  useFocusEffect(useCallback(() => void people?.load().then(() => setFresh(true)), []));

  // Also after a touch whose answer was lost: nobody knows then what others see, until the server has been asked again.
  if (trouble) {
    return (
      <Page title={TITLE}>
        <TroubleState trouble={trouble} text="You need internet to change what others see." busy={loading} onRetry={() => void people?.load()} />
      </Page>
    );
  }
  if (!me || !isFresh) return <Page title={TITLE}><Loading label="Loading what others see" /></Page>;

  function change(part: SharingChange) {
    if (busy) return;
    setTouched(part);
    void run(() => people?.share(part).finally(() => setTouched(null)));
  }

  const { isVisible, ticks } = me.sharing;
  const shown = busy ? touched : null;
  const isOn = shown?.isVisible ?? isVisible;

  return (
    <Page title={TITLE}>
      <SwitchRow label="Show my profile" text="When this is off, other people see only your name." on={isOn} disabled={busy} onPress={() => change({ isVisible: !isVisible })} />
      <View style={[styles.box, { backgroundColor: colors.secondaryContainer }]}>
        <Text variant="bodyLarge" accessibilityLiveRegion="polite" style={{ color: colors.onSecondaryContainer }}>{saySharing(me.sharing)}</Text>
      </View>
      <ProblemText text={reason && sayNotChanged(reason === 'offline' ? 'offline' : 'down')} />
      {isOn && (
        <>
          <View style={styles.wide}>
            <ListRow icon="lock-outline" title="Mala streak" text="Always shown while your profile is on" />
          </View>
          <View style={styles.boxes}>
            <View>
              <Text variant="titleMedium" accessibilityRole="header">Also show</Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>Last 7 days only</Text>
            </View>
            <View>
              {ITEM_NAMES.map((item) => (
                <CheckRow key={item} label={BOXES[item]} chosen={shown?.ticks?.[item] ?? ticks[item]} disabled={busy} onPress={() => change({ ticks: { [item]: !ticks[item] } })} />
              ))}
            </View>
          </View>
        </>
      )}
      <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>Your mentors and counsellor always see everything, old days too.</Text>
    </Page>
  );
}

export default needsServer(SharingScreen);

const styles = StyleSheet.create({
  box: { borderRadius: space.l, padding: space.l },
  boxes: { gap: space.s },
  // The row has side space of its own, so the page's side space is taken back.
  wide: { marginHorizontal: -SIDE },
});
