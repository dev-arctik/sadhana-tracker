// src/features/comments/guide-comments.tsx
// The conversation of a guide with a devotee on one day of the devotee, and the field to write in it.
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { sayTrouble } from '@/features/people/words';
import type { Trouble } from '@/features/people/problems';
import { AppButton } from '@/ui/app-button';
import { space } from '@/ui/theme';

import { CommentField } from './comment-field';
import { CommentLines } from './comment-lines';
import { dayKey } from './comments-store';
import type { HoldPage } from './unsent';
import { useComments, useNewHere } from './use-comments';
import { sayOnlyYou } from './words';

type Props = {
  person: { id: string; name: string };
  day: string;
  // Without a filled card there is nothing to comment on.
  isFilled: boolean;
  trouble: Trouble | null;
  onRetry: () => void;
  hold: HoldPage;
};

export function GuideComments({ person, day, isFilled, trouble, onRetry, hold }: Props) {
  const { colors } = useTheme();
  const { account, days } = useComments();
  const comments = days[dayKey(person.id, day)];
  const fresh = useNewHere(comments ?? []);
  const quiet = { color: colors.onSurfaceVariant };

  if (!comments) {
    if (!trouble) return null;
    return (
      <View style={styles.box}>
        <Text variant="bodyLarge" accessibilityLiveRegion="polite" style={quiet}>{trouble === 'offline' ? 'Comments need internet.' : sayTrouble(trouble)}</Text>
        <AppButton label="Try again" onPress={onRetry} style={styles.retry} />
      </View>
    );
  }
  // A devotee can clear a day that has comments. Then they stay, and so does the way to answer.
  if (!isFilled && comments.length === 0) return null;
  return (
    <View style={styles.box}>
      {/* Also before the first comment, so the guide knows who can read it before they write. */}
      <View>
        <Text variant="titleMedium" accessibilityRole="header">Comments</Text>
        <Text variant="bodyMedium" style={quiet}>{sayOnlyYou(person.name, true)}</Text>
      </View>
      <CommentLines comments={comments} name={person.name} fresh={fresh} color={colors.onSurface} />
      <CommentField label="Comment on this day" to={{ owner: person.id, day, guide: account! }} hold={hold} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.m },
  retry: { alignSelf: 'flex-start', marginLeft: -space.m },
});
