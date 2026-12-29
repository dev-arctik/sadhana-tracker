// src/features/people/person-photo.tsx
// The round photo of a person. Without one the first letters of the name stand there, and for a hidden profile in the search a lock.
// Someone with a hidden profile looks the same as someone without a photo everywhere else, so nothing is said about it.
import { Image, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { showPhoto } from '@/features/account/photo';
import { radius } from '@/ui/theme';

import { usePeople } from './use-people';

const firstLetters = (name: string) => {
  const words = name.split(' ').filter(Boolean);
  return [words[0], words.length > 1 ? words.at(-1)! : ''].map((word) => [...word][0] ?? '').join('').toUpperCase();
};

type Props = { person: { id: string; name: string }; size?: number; locked?: boolean };

export function PersonPhoto({ person, size = 48, locked }: Props) {
  const { colors } = useTheme();
  const photo = usePeople().photos[person.id];
  const box = { width: size, height: size };

  return (
    <View importantForAccessibility="no-hide-descendants" style={[styles.circle, box, { backgroundColor: colors.secondaryContainer }]}>
      {locked && <Icon source="lock-outline" size={size / 2} color={colors.onSecondaryContainer} />}
      {!locked && photo && <Image source={showPhoto(photo)} style={box} />}
      {/* The circle keeps its size, so its letters do too. The name stands beside it in the size of the phone. */}
      {!locked && !photo && <Text allowFontScaling={false} style={{ color: colors.onSecondaryContainer, fontSize: size * 0.4, lineHeight: size * 0.6, fontWeight: '600' }}>{firstLetters(person.name)}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
