// src/features/card/time-field.tsx
// One clock time on a page: its label, and a large box that opens the time window.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { useIs24Hour } from '@/lib/use-24-hour';
import { FieldLabel } from '@/ui/field-label';
import { iconButton, radius, space } from '@/ui/theme';

import { TimeWindow } from './time-window';
import { sayTime } from './times';

// startAt is only what the window opens with when nothing is filled in yet. It is never saved by itself. Without onClear the time can be changed but not taken away.
type Props = { label: string; problem?: string | null; value: string | null; startAt: string; onChange: (time: string) => void; onClear?: () => void };

export function TimeField({ label, problem = null, value, startAt, onChange, onClear }: Props) {
  const { colors } = useTheme();
  const is24 = useIs24Hour();
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.field}>
      <FieldLabel label={label} wrong={problem !== null} />
      <View style={[styles.box, { backgroundColor: colors.elevation.level3 }]}>
        <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={[label, value ? sayTime(value, is24) : 'Not filled yet', problem].filter(Boolean).join('. ')} onPress={() => setOpen(true)} style={styles.touch}>
          <Text variant={value ? 'displayMedium' : 'headlineSmall'} style={!value && { color: colors.primary }}>{value ? sayTime(value, is24) : 'Add a time'}</Text>
        </TouchableRipple>
        {value && onClear && <IconButton icon="close" size={24} iconColor={colors.onSurfaceVariant} accessibilityLabel={`Clear: ${label}`} onPress={onClear} style={styles.clear} />}
      </View>
      {open && <TimeWindow is24={is24} title={label} time={value ?? startAt} onSave={onChange} onClose={() => setOpen(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s },
  box: { minHeight: 88, borderRadius: radius.largeIncreased, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  touch: { flex: 1, minHeight: 88, justifyContent: 'center', paddingHorizontal: space.xl },
  clear: { ...iconButton, marginRight: space.m },
});
