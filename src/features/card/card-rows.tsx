// src/features/card/card-rows.tsx
// The five rows below the rounds: reading, lecture hearing, seva, wake and sleep, phone waste. Each opens the screen to fill it in.
import { View } from 'react-native';

import { ListRow } from '@/ui/list-row';
import { openScreen } from '@/ui/tap-guard';

import { sayHearing, sayPhoneWaste, sayReading, saySevaRow, sayTimes } from './summary';
import type { Card } from './types';

export function CardRows({ card }: { card: Card }) {
  const rows = [
    { icon: 'book-open-page-variant-outline', title: 'Reading', pathname: '/day/[date]/reading', text: sayReading(card.reading) },
    { icon: 'headphones', title: 'Lecture hearing', pathname: '/day/[date]/hearing', text: sayHearing(card.hearing) },
    { icon: 'heart-outline', title: 'Seva', pathname: '/day/[date]/seva', text: saySevaRow(card) },
    { icon: 'weather-night', title: 'Wake and sleep', pathname: '/day/[date]/times', text: sayTimes(card) },
    { icon: 'cellphone', title: 'Phone waste', pathname: '/day/[date]/phone-waste', text: sayPhoneWaste(card.phoneWasteMinutes) },
  ] as const;

  return (
    <View>
      {rows.map(({ icon, title, pathname, text }) => (
        <ListRow key={title} icon={icon} title={title} text={text ?? 'Not filled yet'} add={text === null} onPress={() => openScreen({ pathname, params: { date: card.date } })} />
      ))}
    </View>
  );
}
