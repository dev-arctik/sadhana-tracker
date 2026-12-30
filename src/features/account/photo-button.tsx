// src/features/account/photo-button.tsx
// The round photo at the start and on the page My profile: touch it to choose one, and take it away again below.
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { AppButton } from '@/ui/app-button';
import { radius, space } from '@/ui/theme';

import { PhotoProblem, pickPhoto, showPhoto } from './photo';

type Props = { photo: string | null; onChange: (photo: string | null) => void; onProblem: (message: string | null) => void };

export function PhotoButton({ photo, onChange, onProblem }: Props) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const label = photo ? 'Change photo' : 'Add a photo';

  async function choose() {
    setBusy(true);
    onProblem(null);
    try {
      const chosen = await pickPhoto();
      if (chosen) onChange(chosen);
    } catch (error) {
      if (!(error instanceof PhotoProblem)) throw error;
      onProblem(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <TouchableRipple borderless accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy }} disabled={busy} onPress={choose} style={styles.button}>
        <View style={styles.inside}>
          <View style={[styles.circle, { backgroundColor: colors.elevation.level3 }]}>
            {photo && !busy && <Image source={showPhoto(photo)} style={styles.photo} />}
            {!photo && !busy && <Icon source="plus" size={32} color={colors.onSurfaceVariant} />}
            {busy && <ActivityIndicator />}
          </View>
          <Text variant="titleMedium" style={{ color: colors.primary }}>{label}</Text>
        </View>
      </TouchableRipple>
      {photo && !busy && <AppButton label="Remove photo" look="quiet" onPress={() => onChange(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  // Apart, so a finger that slips does not remove the photo.
  box: { alignItems: 'center', gap: space.s },
  button: { borderRadius: radius.extraLarge, padding: space.s },
  inside: { alignItems: 'center', gap: space.s },
  circle: { width: 112, height: 112, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: 112, height: 112 },
});
