// src/features/card/card-rows.tsx
// The five rows below the rounds: reading, lecture hearing, seva, wake and sleep, phone waste. Each opens the screen to fill it in.
import { View } from 'react-native';

import { useIs24Hour } from '@/lib/use-24-hour';
import { ListRow } from '@/ui/list-row';
import { openScreen } from '@/ui/tap-guard';

import { ITEMS } from './items';
import { sayHearing, sayPhoneWaste, sayReading, saySevaRow, sayTimes } from './summary';
import type { Card } from './types';

export function CardRows({ card }: { card: Card }) {
  const is24 = useIs24Hour();
  const rows = [
    { ...ITEMS.reading, pathname: '/day/[date]/reading', text: sayReading(card.reading) },
    { ...ITEMS.hearing, pathname: '/day/[date]/hearing', text: sayHearing(card.hearing) },
    { ...ITEMS.seva, pathname: '/day/[date]/seva', text: saySevaRow(card) },
    { ...ITEMS.times, pathname: '/day/[date]/times', text: sayTimes(card, is24) },
    { ...ITEMS.phoneWaste, pathname: '/day/[date]/phone-waste', text: sayPhoneWaste(card.phoneWasteMinutes) },
  ] as const;

  return (
    <View>
      {rows.map(({ icon, title, pathname, text }) => (
        <ListRow key={title} icon={icon} title={title} text={text ?? 'Not filled yet'} add={text === null} onPress={() => openScreen({ pathname, params: { date: card.date } })} />
      ))}
    </View>
  );
}
