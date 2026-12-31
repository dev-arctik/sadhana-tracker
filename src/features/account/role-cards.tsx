// src/features/account/role-cards.tsx
// The three roles to choose from, each with a sentence that says what it means.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { radius, space } from '@/ui/theme';

import type { Role } from './types';

export const ROLES: Record<Role, { name: string; text: string }> = {
  devotee: { name: 'Devotee', text: 'Track your own sadhana and share it with a mentor or counsellor.' },
  mentor: { name: 'Mentor', text: 'Track your own, and see the cards of devotees who accept you.' },
  counsellor: { name: 'Counsellor', text: 'Track your own, and guide devotees who choose you. Each devotee has one counsellor.' },
};

// locked: the chosen role is being saved, so another one cannot be chosen now.
export function RoleCards({ role, locked = false, onChoose }: { role: Role; locked?: boolean; onChoose: (role: Role) => void }) {
  const { colors } = useTheme();

  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {(Object.keys(ROLES) as Role[]).map((one) => {
        const chosen = one === role;
        const { name, text } = ROLES[one];
        const colour = { color: chosen ? colors.onPrimaryContainer : colors.onSurface };
        return (
          <TouchableRipple
            key={one}
            borderless
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen, disabled: locked }}
            disabled={locked}
            accessibilityLabel={`${name}. ${text}`}
            onPress={() => onChoose(one)}
            style={[styles.card, chosen ? { borderColor: colors.primary, backgroundColor: colors.primaryContainer } : { borderColor: colors.outline, backgroundColor: colors.background }]}>
            <View style={styles.inside}>
              <Icon source={chosen ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={chosen ? colors.primary : colors.onSurfaceVariant} />
              <View style={styles.words}>
                <Text variant="titleMedium" style={colour}>{name}</Text>
                <Text variant="bodyLarge" style={colour}>{text}</Text>
              </View>
            </View>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.l },
  card: { borderRadius: radius.large, borderWidth: 2, padding: space.l },
  inside: { flexDirection: 'row', gap: space.l },
  words: { flex: 1 },
});
