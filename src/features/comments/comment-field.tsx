// src/features/comments/comment-field.tsx
// The field to write a comment or a reply, with its Send button. The words stay in it until the server has them.
import { randomUUID } from 'expo-crypto';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { others } from '@/features/account/account';
import { ProblemText } from '@/features/people/problem-text';
import { AppButton } from '@/ui/app-button';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';
import { useKeepInView } from '@/ui/watched-scroll';

import type { Comment } from './types';
import type { HoldPage } from './unsent';
import { checkComment, MOST_LETTERS, saySendProblem } from './words';

type Props = {
  label: string;
  to: Pick<Comment, 'owner' | 'day' | 'guide'>;
  autoFocus?: boolean;
  hold?: HoldPage;
  onSent?: () => void;
};

export function CommentField({ label, to, autoFocus, hold, onSent }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The last try. The same words keep their id, so the server can tell that it has them already.
  const [tried, setTried] = useState<{ id: string; text: string } | null>(null);
  const [writing, setWriting] = useState(false);
  const box = useKeepInView(writing);
  const isUnsent = text.trim() !== '';

  useEffect(() => (isUnsent ? hold?.() : undefined), [isUnsent, hold]);

  async function send() {
    const words = text.trim();
    const wrong = checkComment(words);
    setProblem(wrong);
    if (wrong) return;
    const id = tried?.text === words ? tried.id : randomUUID();
    setTried({ id, text: words });
    setBusy(true);
    const reason = await others!.comments.send({ ...to, id, text: words });
    setBusy(false);
    if (reason) return setProblem(saySendProblem(reason));
    // What was typed in the meantime is not sent yet.
    setText((now) => (now.trim() === words ? '' : now));
    setTried(null);
    onSent?.();
  }

  return (
    <View ref={box} collapsable={false} style={styles.box}>
      <TextField
        label={label}
        value={text}
        max={MOST_LETTERS}
        multiline
        low
        autoFocus={autoFocus}
        autoCapitalize="sentences"
        problem={problem}
        onFocus={() => setWriting(true)}
        onBlur={() => setWriting(false)}
        onChangeText={(next) => {
          setText(next);
          setProblem(null);
        }}
      />
      <ProblemText text={problem} />
      <AppButton look="filled" label={busy ? 'Sending' : 'Send'} busy={busy} onPress={() => void send()} style={styles.send} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.s },
  send: { alignSelf: 'flex-end' },
});
