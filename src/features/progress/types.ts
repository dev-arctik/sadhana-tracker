// src/features/progress/types.ts
// What the week and month views have in common.
import type { Step } from '@/ui/period-row';

export type PeriodProps = {
  // The last day of the week, or a day in the month, that is shown.
  end: string;
  today: string;
  onMove: (step: Step) => void;
};
