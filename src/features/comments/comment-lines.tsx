// src/features/comments/comment-lines.tsx
// The comments of one conversation, the oldest first: who wrote it, when, "New", the words, and the way to delete it.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { others } from '@/features/account/account';
import { ProblemText } from '@/features/people/problem-text';
import type { Reason } from '@/features/people/problems';
import { useAction } from '@/features/people/use-action';
import { useIs24Hour } from '@/lib/use-24-hour';
import { AppWindow } from '@/ui/app-window';
import { MoreMenu } from '@/ui/more-menu';
import { space, TOUCH } from '@/ui/theme';
import { useSeen } from '@/ui/watched-scroll';

import type { Comment } from './types';
import { useComments } from './use-comments';
import { saySendProblem, sayWhen } from './words';

type LineProps = { comment: Comment; writer: string; isNew: boolean; color: string; onDelete?: () => void };

function Line({ comment, writer, isNew, color, onDelete }: LineProps) {
  const when = sayWhen(comment.at, new Date(), useIs24Hour());
  const { news } = useComments();
  const isUnread = news?.some(({ id }) => id === comment.id) ?? false;
  const seen = useSeen(isUnread ? () => others!.comments.markRead([comment.id]) : null);

  return (
    <View {...seen} collapsable={false} style={styles.line}>
      <View accessible accessibilityLabel={`${isNew ? 'New. ' : ''}${writer}, ${when}. ${comment.text}`} style={styles.words}>
        <View style={styles.top}>
          <Text variant="titleSmall" style={{ color }}>{writer}</Text>
          <Text variant="bodyMedium" style={{ color }}>{when}</Text>
          {isNew && <Text variant="titleSmall" style={{ color }}>New</Text>}
        </View>
        <Text variant="bodyLarge" style={{ color }}>{comment.text}</Text>
      </View>
      {onDelete && <MoreMenu spokenLabel={`More, for the comment of ${writer}, ${when}`} color={color} items={[{ label: 'Delete comment', danger: true, onPress: onDelete }]} />}
    </View>
  );
}

function DeleteWindow({ comment, onClose }: { comment: Comment; onClose: () => void }) {
  const { busy, reason, run } = useAction();
  const close = () => !busy && onClose();
  const say = (why: Reason) => saySendProblem(why === 'notAllowed' ? 'down' : why);

  return (
    <AppWindow
      title="Delete this comment?"
      onClose={close}
      actions={[
        { label: 'Keep it', onPress: close },
        { label: busy ? 'Deleting' : 'Delete comment', danger: true, busy, onPress: () => void run(() => others!.comments.remove(comment), onClose) },
      ]}>
      <Text variant="bodyLarge">It disappears for both of you. This cannot be undone.</Text>
      <ProblemText text={reason && say(reason)} />
    </AppWindow>
  );
}

type Props = {
  comments: Comment[];
  // Who the other person is. My own words say "You".
  name: string;
  fresh: ReadonlySet<string>;
  color: string;
};

// The devotee may delete every comment on the own card, and a guide only their own words.
export function CommentLines({ comments, name, fresh, color }: Props) {
  const { account } = useComments();
  // Held here and not by the line, which disappears before the window has closed.
  const [deleting, setDeleting] = useState<Comment | null>(null);

  return (
    <>
      {comments.map((comment) => (
        <Line
          key={comment.id}
          comment={comment}
          writer={comment.author === account ? 'You' : name}
          isNew={fresh.has(comment.id)}
          color={color}
          onDelete={comment.owner === account || comment.author === account ? () => setDeleting(comment) : undefined}
        />
      ))}
      {deleting && <DeleteWindow comment={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space.s, minHeight: TOUCH },
  words: { flex: 1 },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.s },
});
