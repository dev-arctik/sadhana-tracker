// src/ui/more-menu.tsx
// Three dots that open a short list of things to do, for what is needed seldom and should not stand on the page.
import { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';

import { Overlay } from './overlay';
import { iconButton, radius, space, TOUCH } from './theme';

type Props = {
  // Read aloud, because the dots can be on a page more than once.
  spokenLabel?: string;
  items: { label: string; danger?: boolean; onPress: () => void }[];
  // The colour of the dots, for a coloured box.
  color?: string;
};

export function MoreMenu({ spokenLabel = 'More', items, color }: Props) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const dots = useRef<ViewInstance>(null);
  const [place, setPlace] = useState<{ top: number; bottom: number; right: number } | null>(null);
  const close = () => setPlace(null);

  const open = () => dots.current?.measureInWindow((x, y, wide, high) => setPlace({ top: y, bottom: y + high, right: x + wide }));
  // It covers the dots and goes down from there, or up in the lower half of the screen.
  const side = place && (place.top < height / 2 ? { top: place.top } : { bottom: height - place.bottom });

  return (
    <>
      <View ref={dots} collapsable={false}>
        <IconButton icon="dots-vertical" size={24} iconColor={color ?? colors.onSurfaceVariant} accessibilityLabel={spokenLabel} onPress={open} style={iconButton} />
      </View>
      {place && (
        <Overlay onClose={close}>
          <View accessibilityRole="menu" style={[styles.menu, side, { right: Math.max(space.s, width - place.right), maxWidth: width - 2 * space.l, backgroundColor: colors.elevation.level3 }]}>
            {items.map(({ label, danger, onPress }) => (
              <TouchableRipple
                key={label}
                accessibilityRole="menuitem"
                onPress={() => {
                  close();
                  onPress();
                }}
                style={styles.item}>
                <Text variant="bodyLarge" style={danger && { color: colors.error }}>{label}</Text>
              </TouchableRipple>
            ))}
          </View>
        </Overlay>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  menu: { position: 'absolute', borderRadius: radius.medium, overflow: 'hidden', paddingVertical: space.s, elevation: 3 },
  item: { minHeight: TOUCH, paddingHorizontal: space.l, paddingVertical: space.s, justifyContent: 'center' },
});
