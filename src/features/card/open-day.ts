// src/features/card/open-day.ts
// Opens the card of one day from a tab. Today has its own tab, every other day opens on top of the tab it was opened from.
import { openScreen } from '@/ui/tap-guard';

export const openDay = (day: string, today: string) => openScreen(day === today ? '/' : { pathname: '/day/[date]', params: { date: day } });
