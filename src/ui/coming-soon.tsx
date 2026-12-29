// src/ui/coming-soon.tsx
// Message shown on a tab whose feature is not built yet. Remove it from a screen when the real content arrives.
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

export function ComingSoon({ icon, title, text }: { icon: string; title: string; text: string }) {
  const { colors } = useTheme();

  return (
    <View style={styles.box}>
      <View style={[styles.circle, { backgroundColor: colors.secondaryContainer }]}>
        <Icon source={icon} size={36} color={colors.onSecondaryContainer} />
      </View>
      <Text variant="titleLarge" style={styles.title}>
        {title}
      </Text>
      <Text variant="bodyLarge" style={[styles.text, { color: colors.onSurfaceVariant }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 48 },
  circle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontWeight: '600', textAlign: 'center' },
  text: { textAlign: 'center', maxWidth: 300 },
});
