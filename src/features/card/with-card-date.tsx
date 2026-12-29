// src/features/card/with-card-date.tsx
// Gives a screen under /day/[date] its day. A date that does not exist or lies in the future goes back to the Today tab.
import { Redirect, useLocalSearchParams } from 'expo-router';
import type { ComponentType } from 'react';

import { isRealDay } from '@/lib/dates';
import { useToday } from '@/lib/use-today';

export type CardDay = { date: string; today: string };

export function withCardDate(Content: ComponentType<CardDay>) {
  return function CardDateScreen() {
    const { date } = useLocalSearchParams<{ date: string }>();
    const today = useToday();
    if (!isRealDay(date) || date > today) return <Redirect href="/" />;
    return <Content key={date} date={date} today={today} />;
  };
}
